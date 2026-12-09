/* Dựng khung hình, vẽ nhân vật và mắt, kích thước, đổi nhân vật (setPet) */
import { $, el, ls } from '../core/util';
import { A, FL, clip, pet } from '../core/state';
import { late } from '../core/late';
import { CH, me } from './sprites';
export let cur = ls.get('clippy-pet3', 'me');
if (!CH[cur]) cur = 'me';
export let base = null;
function build(k) {
  const C = CH[k],
    c = el('canvas'),
    pal = Object.assign({ o: '#3b2a6e', w: '#fff' }, C.pal);
  c.width = C.w || 16;
  c.height = C.h || 16;
  const q = c.getContext('2d');
  C.rows.forEach((r, Y) =>
    [...r].forEach((ch, X) => {
      if (pal[ch]) {
        q.fillStyle = pal[ch];
        q.fillRect(X, Y, 1, 1);
      }
    }),
  );
  return c;
}
function pose() {
  const n = Date.now(),
    sl = A.classList;
  if (n - pet.typed < 1500)
    return 't' + (pet.tk & 3) + (pet.hs < 0 ? 'l' : 'r'); /* số = nhịp gật đầu, chữ = tay đang gõ */
  if (sl.contains('think')) return 'h';
  if (n < pet.cheerUntil) return 'c' + (pet.ph & 1);
  if (n < pet.waveUntil) return 'v' + (pet.ph & 1);
  if (sl.contains('walk')) return 's' + (pet.wf & 3);
  return 'i' + ((pet.ph >> 1) & 3);
}
let pk = '',
  CTX = null;
export const resetPose = () => {
  pk = '';
};
/* poseKey: cho plugin trong characters/ đọc và ghi khóa tư thế qua window.CLIPPY.pk */
export const poseKey = {
  get: () => pk,
  set: (k) => {
    pk = k;
  },
};
function paint() {
  const C = CH[cur],
    sl = A.classList.contains('sleep');
  const k = C.gen
    ? cur + (sl ? 'i1' : pose()) + (pet.blink || sl ? 1 : 0) + pet.eyeX + pet.eyeY
    : cur + pet.blink + pet.eyeX + pet.eyeY;
  if (k === pk) return;
  pk = k; /* tư thế y hệt lần trước thì khỏi vẽ lại */
  const q = CTX || (CTX = clip.getContext('2d'));
  q.clearRect(0, 0, clip.width, clip.height);
  if (C.gen) {
    q.drawImage(me(sl ? 'i1' : pose(), pet.blink || sl ? 1 : 0, pet.eyeX, pet.eyeY), 0, 0);
    return;
  }
  q.drawImage(base, 0, 0);
  if (C.eyes) return paintEyes(q, C, pet.blink, pet.eyeX, pet.eyeY);
  q.fillStyle = '#1b1230';
  (C.sx || []).forEach((s) => {
    if (pet.blink) q.fillRect(s + 1, C.sy + 1, 2, 1);
    else q.fillRect(s + 1 + pet.eyeX, C.sy + Math.max(0, Math.min(1, pet.eyeY)), 2, 2);
  });
}
/* hooks.paint: nơi gọi vẽ nhân vật; plugin trong characters/ thay hàm này (qua window.CLIPPY.hooks) để vẽ dáng đi riêng */
export const hooks = { paint };
export function paintEyes(q, C, bl, ex, ey) {
  const E = C.eyes,
    cl = (v, a, b) => Math.max(a, Math.min(b, v));
  E.x.forEach((X) => {
    if (bl) {
      q.fillStyle = E.lid || '#3b2a1a';
      q.fillRect(X, E.y + (E.h >> 1), E.w, 1);
      return;
    }
    q.fillStyle = E.iris;
    q.fillRect(X, E.y, E.w, E.h);
    q.fillStyle = E.pupil;
    q.fillRect(
      X + cl(((E.w - E.pw) >> 1) + ex, 0, E.w - E.pw),
      E.y + cl(((E.h - E.ph) >> 1) + ey, 0, E.h - E.ph),
      E.pw,
      E.ph,
    );
    if (E.hi) {
      q.fillStyle = E.hi;
      q.fillRect(X, E.y, 1, 1);
    }
  });
}
/* app size presets: s = small, m = as drawn, l = bigger (integer scales keep pixels crisp) */
function SZ(b) {
  if (window.__dock) return Math.max(1, Math.round(b / 3));
  const m = window.__sz || 'm';
  return m === 's' ? Math.max(2, Math.round((b * 2) / 3)) : m === 'l' ? b + 1 : b;
}
/* đang dock: thu nhỏ vừa chiều cao thanh tác vụ (window.__gbase = cao thanh tác vụ - 1) và đứng giữa thanh, không thò ra ngoài hay chìm xuống mép dưới */
function petScale(k) {
  const C = CH[k];
  let s = SZ(C.s || 5);
  if (window.__dock && window.__gbase > 0) while (s > 1 && (C.h || 16) * s > window.__gbase - 3) s--;
  return s;
}
export function dockGround() {
  if (!(window.__gbase > 0)) return 2;
  return Math.max(2, Math.floor((window.__gbase + 1 - (CH[cur].h || 16) * petScale(cur)) / 2));
}
export function setPet(k, hi?) {
  cur = k;
  ls.set('clippy-pet3', k);
  const C = CH[k],
    s = petScale(k),
    w = C.w || 16,
    h = C.h || 16;
  clip.width = w;
  clip.height = h;
  clip.style.width = w * s + 'px';
  clip.style.height = h * s + 'px';
  FL.style.width = w * s + 'px';
  FL.style.height = h * s + 'px';
  A.style.width = w * s + 'px';
  if (C.gen) A.dataset.fr = 1;
  else {
    delete A.dataset.fr;
    base = build(k);
  }
  pk = '';
  hooks.paint();
  A.setAttribute('aria-label', C.name + ', bấm để giao việc');
  if ($('cn')) $('cn').textContent = C.name;
  if (hi) late.say(C.hello || 'Đổi sang ' + C.name + ' nhé.', C.hello ? 5000 : 3000);
}
