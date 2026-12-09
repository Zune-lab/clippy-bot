/* Áp chủ đề: sinh bảng màu nhân vật, đổi màu giao diện, vẽ avatar */
import { $, ls } from '../core/util';
import { CH, MC, MC0, MEC, costume, me } from '../character/sprites';
import { base, cur, hooks, paintEyes, resetPose } from '../character/render';
import { hsl, rgba, themeState } from './palette';
import { FM, mixHex, rgbOf, shade } from './films';
import { LOOKS } from './looks';
import { nearestFilm } from './film-match';
const lookPal = (L: any) => {
  const o: Record<string, string> = {};
  if (L.skin) {
    o.s = L.skin;
    o.d = shade(L.skin, -12);
    o.b = shade(L.skin, 8);
  }
  if (L.hair === 'none' && L.skin) {
    o.H = L.skin;
    o.h = shade(L.skin, 8);
  } else if (L.hair) {
    o.H = L.hair;
    o.h = shade(L.hair, 14);
  }
  if (L.top) {
    o.n = L.top;
    o.N = shade(L.top, 12);
    o.D = shade(L.top, -18);
  }
  if (L.bottom) {
    o.p = L.bottom;
    o.P = shade(L.bottom, 14);
    o.u = o.p;
    o.U = o.P;
  }
  if (L.shoes) {
    o.w = L.shoes;
    o.x = shade(L.shoes, -20);
  }
  if (L.eyes) o.e = L.eyes;
  if (L.accColor) {
    o.A = L.accColor;
    o.a = shade(L.accColor, -18);
    o.J = shade(L.accColor, 25);
    o.r = o.A;
    o.R = o.a;
    o.q = o.J;
  }
  return o;
};
function applyFilmLook(f) {
  const Lc = LOOKS[f[0]],
    La = LOOKS_AI[f[0] + '|' + f[1]];
  if (Lc) {
    costume.hood = !!Lc.hood;
    costume.acc = costume.hood ? 'hood' : null;
    const { hood, note, ...c } = Lc;
    Object.assign(MC, c);
  } else if (La) {
    costume.acc = La.accessory && La.accessory !== 'none' ? La.accessory : null;
    costume.hood = costume.acc === 'hood';
    Object.assign(MC, lookPal(La));
    if (costume.acc === 'sunglasses') MC.l = '#0b0b10';
  }
}
const lumOf = (hx) => {
  const [r, g, b] = rgbOf(hx);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};
/* từ vài màu gốc của chủ đề, sinh ra bảng màu đầy đủ của nhân vật (áo choàng sáng/tối, đồ lót, bốt, tóc, mắt, da nếu có) */
function filmChar(F) {
  const c = F.c,
    o: Record<string, string> = {
      n: c.robe,
      r: c.robe,
      N: shade(c.robe, 12),
      q: shade(c.robe, 22),
      D: shade(c.robe, -20),
      R: shade(c.robe, -20),
      c: c.suit,
      p: c.suit,
      u: c.suit,
      P: shade(c.suit, 14),
      U: shade(c.suit, 14),
      w: c.boots,
      x: shade(c.boots, -20),
      H: c.hair,
      h: shade(c.hair, 12),
      e: c.eye,
    };
  if (c.skin) {
    o.s = c.skin;
    o.d = shade(c.skin, -12);
  }
  return o;
}
const DUNE = {
  sky: ['#04040d', '#080818', '#10102e', '#1d1642', '#3a1f4e', '#6e2f55', '#b4455a', '#e2774a', '#f4ad66'],
  dust: ['#6a4a9a', '#8a5aa8', '#c27ab0', '#e8b0c8'],
  dunes: [
    ['#5a2c4c', '#2e1a3e', '#8a4a62'],
    ['#b25a45', '#5e2b3a', '#e08a5a'],
    ['#d98a52', '#8a4638', '#f5b873'],
  ],
  ground: ['#f6c07c', '#dd9558', '#f2b878', '#c97a48'],
  spark: ['#ffd27a', '#ff9f4a'],
  rocks: ['#a76a58', '#6a3640', '#4a2530'],
  worm: true,
};
function themeData() {
  if (themeState.theme.id === 'goc') return DUNE;
  const h = themeState.theme.hue,
    f = themeState.theme.sf,
    H = (o, sa, l) => hsl(h + o, sa * f, l);
  return {
    sky: [
      H(0, 60, 3),
      H(0, 55, 6),
      H(0, 50, 11),
      H(4, 45, 19),
      H(8, 48, 29),
      H(12, 55, 41),
      H(16, 65, 53),
      H(20, 75, 62),
      H(24, 80, 70),
    ],
    dust: [H(-20, 45, 45), H(0, 45, 52), H(25, 50, 62), H(40, 55, 78)],
    dunes: [
      [H(10, 32, 28), H(10, 38, 15), H(10, 38, 40)],
      [H(14, 42, 43), H(12, 44, 25), H(16, 52, 58)],
      [H(16, 50, 56), H(14, 46, 35), H(20, 62, 70)],
    ],
    ground: [H(20, 62, 70), H(16, 52, 59), H(20, 55, 66), H(12, 48, 48)],
    spark: [H(24, 90, 72), H(16, 95, 62)],
    rocks: [H(10, 25, 44), H(10, 30, 26), H(10, 32, 17)],
    worm: false,
  };
}
function outfit() {
  /* robe, stillsuit and boots colours derived from the theme hue */
  const h = themeState.theme.hue,
    f = themeState.theme.sf,
    H = (o, sa, l) => hsl(h + o, sa * f, l);
  return {
    n: H(6, 40, 50),
    r: H(6, 40, 50),
    N: H(6, 46, 64),
    q: H(6, 50, 72),
    D: H(4, 40, 33),
    R: H(4, 40, 33),
    c: H(0, 16, 16),
    p: H(0, 16, 16),
    u: H(0, 16, 16),
    P: H(0, 12, 32),
    U: H(0, 12, 32),
    w: H(14, 34, 44),
    x: H(12, 36, 26),
    e: hsl(h + 190, Math.min(100, 70 * f + 12), 52),
  };
}
const UIV = [
  '--card',
  '--ink',
  '--mute',
  '--acc',
  '--acc2',
  '--soft',
  '--line',
  '--bar',
  '--thumb',
  '--thumbh',
];
function applyUI() {
  const r = document.documentElement.style;
  ['--n0', '--n1', '--n2', 'color-scheme'].forEach((k) => r.removeProperty(k));
  if (themeState.theme.id === 'goc') {
    UIV.forEach((k) => r.removeProperty(k));
    return;
  }
  const F = FM[themeState.theme.id];
  if (F) {
    const u = F.ui,
      v = {
        '--card': u.card,
        '--ink': u.ink,
        '--mute': mixHex(u.ink, u.card, 0.42),
        '--acc': u.acc,
        '--acc2': u.acc2,
        '--soft': u.soft,
        '--bar': u.bar,
        '--n0': u.n[0],
        '--n1': u.n[1],
        '--n2': u.n[2],
        '--line': rgba(u.ink, 0.18),
        '--thumb': rgba(u.ink, 0.28),
        '--thumbh': rgba(u.ink, 0.5),
        'color-scheme': lumOf(u.card) < 0.45 ? 'dark' : 'light',
      };
    for (const k in v) r.setProperty(k, v[k]);
    return;
  }
  const h = themeState.theme.hue,
    f = themeState.theme.sf,
    dk = matchMedia('(prefers-color-scheme:dark)').matches,
    H = (o, sa, l) => hsl(h + o, sa * f, l);
  const v = dk
    ? {
        '--card': H(10, 25, 17),
        '--ink': H(20, 40, 92),
        '--mute': H(20, 22, 72),
        '--acc': H(30, 70, 72),
        '--acc2': H(10, 30, 13),
        '--soft': H(10, 22, 24),
        '--bar': H(10, 30, 5),
      }
    : {
        '--card': H(20, 45, 95),
        '--ink': H(10, 40, 13),
        '--mute': H(10, 22, 38),
        '--acc': H(20, 55, 28),
        '--acc2': H(20, 60, 91),
        '--soft': H(20, 40, 88),
        '--bar': H(10, 30, 8),
      };
  v['--line'] = rgba(v['--ink'], 0.18);
  v['--thumb'] = rgba(v['--ink'], 0.28);
  v['--thumbh'] = rgba(v['--ink'], 0.5);
  for (const k in v) r.setProperty(k, v[k]);
}
export function drawAva() {
  const q = $('cav').getContext('2d');
  q.clearRect(0, 0, 24, 24);
  const C = CH[cur];
  if (C.custom) {
    const a = C.ava || [0, 0, Math.min(C.w, 24), Math.min(C.h, 24)],
      ox = (24 - a[2]) >> 1,
      oy = (24 - a[3]) >> 1;
    const pf = window.CLIPPY && window.CLIPPY.ava && window.CLIPPY.ava[C.id],
      fr = pf ? pf(C) : null; // khung đứng yên vẽ bằng code (đã có mắt), cùng nét với lúc chạy
    if (fr) {
      q.drawImage(fr, a[0], a[1], a[2], a[3], ox, oy, a[2], a[3]);
      return;
    }
    q.drawImage(base, a[0], a[1], a[2], a[3], ox, oy, a[2], a[3]);
    if (C.eyes) {
      q.save();
      q.translate(ox - a[0], oy - a[1]);
      paintEyes(q, C, 0, 0, 0);
      q.restore();
    }
  } else if (CH[cur].gen) q.drawImage(me('i0', 0, 0, 0), 4, 2, 24, 24, 0, 0, 24, 24);
  else q.drawImage(base, 0, 0, 16, 16, 4, 4, 16, 16);
}
export function applyTheme(keep?) {
  applyUI();
  Object.assign(MC, MC0);
  costume.hood = false;
  costume.acc = null;
  if (themeState.theme.id !== 'goc' && themeState.theme.follow === true) {
    Object.assign(MC, FM[themeState.theme.id] ? filmChar(FM[themeState.theme.id]) : outfit());
    if (themeState.theme.id === 'color' && themeState.theme.hex) {
      const r = nearestFilm(themeState.theme.hex, 1);
      if (r.film) applyFilmLook(r.film);
    }
  }
  for (const k in MEC) delete MEC[k];
  drawScene();
  resetPose();
  if (base !== undefined) hooks.paint();
  drawAva();
  if (!keep) ls.set('clippy-theme', themeState.theme);
  const sw = $('sw');
  if (sw)
    [...sw.children].forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === themeState.theme.id));
}
function drawScene() {} /* app không còn nền web: giữ tên hàm để chủ đề vẫn gọi được */
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => applyTheme(1));
