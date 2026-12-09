/* Bảng màu cơ bản và các chủ đề gốc (PRESETS) */
import { ls } from '../core/util';
/* ---- bảng màu chủ đề (cảnh nền đã bỏ, chỉ còn dùng để lấy màu) ---- */
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const rng = (s) => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
/* ---- themes: Dune by hand, others derived from one hue; avatar outfit and UI follow ---- */
export const themeState = { theme: ls.get('clippy-theme', { id: 'goc' }), wallImg: null };
if (themeState.theme.id === 'goc') themeState.theme.id = 'goc';
export const hsl = (h, s, l) => {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(100, s)) / 100;
  l = Math.max(0, Math.min(100, l)) / 100;
  const a = s * Math.min(l, 1 - l),
    f = (n) => {
      const k = (n + h / 30) % 12;
      return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    };
  return (
    '#' +
    [f(0), f(8), f(4)]
      .map((v) =>
        Math.round(v * 255)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
};
export const rgba = (hx, a) =>
  'rgba(' + [1, 3, 5].map((i) => parseInt(hx.slice(i, i + 2), 16)).join(',') + ',' + a + ')';
export const rgb2hs = (r, g, b) => {
  r /= 255;
  g /= 255;
  b /= 255;
  const mx = Math.max(r, g, b),
    mn = Math.min(r, g, b),
    l = (mx + mn) / 2,
    d = mx - mn;
  let h = 0,
    s = 0;
  if (d) {
    s = d / (1 - Math.abs(2 * l - 1));
    h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, s, l];
};
export const PRESETS = [
  { id: 'goc', name: 'Gốc', chip: 'linear-gradient(135deg,#fbf3e2,#7a3b16)' },
  { id: 'cosmic', name: 'Tím vũ trụ', hue: 268, sf: 0.75 },
  { id: 'ocean', name: 'Biển đêm', hue: 205, sf: 0.8 },
  { id: 'sakura', name: 'Anh đào', hue: 335, sf: 0.7 },
  { id: 'forest', name: 'Rừng sâu', hue: 148, sf: 0.65 },
  { id: 'ember', name: 'Than hồng', hue: 8, sf: 0.85 },
];
