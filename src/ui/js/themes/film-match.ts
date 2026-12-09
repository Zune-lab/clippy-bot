/* Tìm phim có màu gần nhất với một màu bất kỳ */
import { rgbOf } from './films';
import { LOOKS } from './looks';
const lab = (hx) => {
  const [r, g, b] = rgbOf(hx).map((v) => {
    v /= 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116),
    X = f((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047),
    Y = f(r * 0.2126 + g * 0.7152 + b * 0.0722),
    Z = f((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883);
  return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
};
export const nearestFilm = (hx, pool?) => {
  const a = lab(hx);
  let best = null,
    bd = 1e9;
  FILMDB.forEach((f) => {
    if (pool && !(LOOKS[f[0]] || LOOKS_AI[f[0] + '|' + f[1]])) return;
    const b = f.L || (f.L = lab(f[2])),
      d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    if (d < bd) {
      bd = d;
      best = f;
    }
  });
  return best || !pool ? { film: best, d: bd } : nearestFilm(hx);
};
