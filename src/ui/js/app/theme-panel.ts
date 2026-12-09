/* Khung chọn chủ đề */
import { $, el, ls } from '../core/util';
import { PRESETS, rgb2hs, themeState } from '../themes/palette';
import { FILMS, rgbOf } from '../themes/films';
import { LOOKS } from '../themes/looks';
import { nearestFilm } from '../themes/film-match';
import { applyTheme } from '../themes/engine';
import { hideEl, showEl } from '../calendar/panel';
import { closeCmd } from '../agent/panel';
/* ---- theme panel ---- */
(() => {
  const sw = $('sw'),
    th = $('thm');
  const GRID = [{ id: 'goc', name: 'Gốc', chip: PRESETS[0].chip }].concat(
    FILMS.map((f) => ({
      id: f.id,
      name: f.name,
      chip: 'linear-gradient(135deg,' + f.ui.bar + ' 0 45%,' + f.c.robe + ' 45% 100%)',
    })),
  );
  GRID.forEach((P) => {
    const b = el('button');
    b.type = 'button';
    b.dataset.id = P.id;
    const i = el('i');
    i.style.background = P.chip;
    b.append(i, P.name);
    b.onclick = () => {
      autoOff();
      themeState.theme =
        P.id === 'goc'
          ? { id: 'goc', follow: themeState.theme.follow }
          : { id: P.id, follow: themeState.theme.follow };
      applyTheme();
    };
    sw.append(b);
  });
  const showFilm = (v) => {
    const r = nearestFilm(v, 1),
      q = r.d < 10 ? 'rất gần' : r.d < 25 ? 'gần' : 'còn xa',
      L = LOOKS[r.film[0]];
    $('tfilm').textContent =
      'Diện mạo theo phim: ' +
      r.film[0] +
      ' (' +
      r.film[1] +
      ') · ΔE ' +
      r.d.toFixed(1) +
      ' (' +
      q +
      ')' +
      (L ? ' · ' + L.note : '');
  };
  $('tcol').oninput = () => showFilm($('tcol').value);
  if (themeState.theme.id === 'color' && themeState.theme.hex) {
    $('tcol').value = themeState.theme.hex;
  }
  showFilm($('tcol').value);
  const fol = () => $('tfol').checked;
  $('tfol').checked = themeState.theme.follow === true;
  $('tfol').onchange = () => {
    themeState.theme.follow = fol();
    applyTheme();
  };
  const AUTO = 'clippy-wallauto';
  let lastWall = null,
    lastHex = '';
  $('twauto').checked = ls.get(AUTO, true);
  const autoOff = () => {
    $('twauto').checked = false;
    ls.set(AUTO, false);
  };
  const domHex = (im) => {
    const c = el('canvas');
    c.width = c.height = 40;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(im, 0, 0, 40, 40);
    const d = x.getImageData(0, 0, 40, 40).data;
    let r = 0,
      g = 0,
      b = 0,
      w = 0;
    for (let i = 0; i < d.length; i += 4) {
      const [, sa, l] = rgb2hs(d[i], d[i + 1], d[i + 2]),
        k = 0.05 + sa * (1 - Math.abs(2 * l - 1));
      r += d[i] * k;
      g += d[i + 1] * k;
      b += d[i + 2] * k;
      w += k;
    }
    return (
      '#' +
      [r, g, b]
        .map((v) =>
          Math.round(v / w)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')
    );
  };
  const useWall = (url) => {
    const im = new Image();
    im.onload = () => {
      const hx = domHex(im);
      if (hx === lastHex && themeState.theme.id === 'color') return;
      lastHex = hx;
      const [h, sa] = rgb2hs(...rgbOf(hx));
      themeState.theme = {
        id: 'color',
        hue: h,
        sf: Math.max(0.25, Math.min(1, sa * 1.1)),
        follow: fol(),
        hex: hx,
      };
      $('tcol').value = hx;
      applyTheme();
      showFilm(hx);
    };
    im.src = url;
  };
  $('twauto').onchange = () => {
    ls.set(AUTO, $('twauto').checked);
    if ($('twauto').checked && lastWall) {
      lastHex = '';
      useWall(lastWall);
    }
  };
  addEventListener('clippy-wall', (e) => {
    const u = String((e as CustomEvent).detail);
    if (u === lastWall) return;
    lastWall = u;
    if ($('twauto').checked) useWall(u);
  });
  $('tcolgo').onclick = () => {
    autoOff();
    const v = $('tcol').value,
      [h, sa] = rgb2hs(
        ...([1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)) as [number, number, number]),
      );
    themeState.theme = {
      id: 'color',
      hue: h,
      sf: Math.max(0.25, Math.min(1, sa * 1.1)),
      follow: fol(),
      hex: v,
    };
    applyTheme();
    showFilm(v);
  };
  $('treset').onclick = () => {
    autoOff();
    themeState.theme = { id: 'goc', follow: fol() };
    applyTheme();
  };
  const domColor = (im) => {
    const c = el('canvas');
    c.width = c.height = 40;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(im, 0, 0, 40, 40);
    const d = x.getImageData(0, 0, 40, 40).data;
    let sx = 0,
      sy = 0,
      ws = 0,
      ss = 0;
    for (let i = 0; i < d.length; i += 4) {
      const [h, sa, l] = rgb2hs(d[i], d[i + 1], d[i + 2]),
        w = sa * (1 - Math.abs(2 * l - 1));
      sx += Math.cos((h * Math.PI) / 180) * w;
      sy += Math.sin((h * Math.PI) / 180) * w;
      ss += sa * w;
      ws += w;
    }
    if (ws < 1) return { hue: 30, sf: 0.25 };
    return {
      hue: ((Math.atan2(sy, sx) * 180) / Math.PI + 360) % 360,
      sf: Math.max(0.3, Math.min(1, (ss / ws) * 1.25)),
    };
  };
  $('twall').onchange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const fr = new FileReader();
    fr.onload = () => {
      const im = new Image();
      im.onload = () => {
        const k = Math.min(1, 640 / im.naturalWidth),
          c = el('canvas');
        c.width = Math.round(im.naturalWidth * k);
        c.height = Math.round(im.naturalHeight * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        const url = c.toDataURL('image/jpeg', 0.82);
        themeState.wallImg = new Image();
        themeState.wallImg.onload = () => {
          const dc = domColor(themeState.wallImg);
          themeState.theme = { id: 'image', hue: dc.hue, sf: dc.sf, follow: fol() };
          applyTheme();
        };
        themeState.wallImg.src = url;
      };
      im.src = fr.result as string;
    };
    fr.readAsDataURL(f);
  };
  $('thbtn').onclick = () => {
    if (th.hidden) {
      closeCmd();
      hideEl($('aif'));
      showEl(th);
      $('thbtn').setAttribute('aria-expanded', 'true');
    } else {
      hideEl(th);
      $('thbtn').setAttribute('aria-expanded', 'false');
    }
  };
  try {
    localStorage.removeItem('clippy-wall');
  } catch (_) {}
  const oa = $('aibtn').onclick;
  $('aibtn').onclick = (e) => {
    hideEl(th);
    $('thbtn').setAttribute('aria-expanded', 'false');
    oa(e);
  };
  addEventListener('load', () => applyTheme(1));
})();
