/* Hàm tiện ích chung: $, định dạng giờ, ls (localStorage an toàn) */
export const $ = <T extends HTMLElement = any>(id: string): T => document.getElementById(id) as T;
export const DOW = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
export const p2 = (n) => String(n).padStart(2, '0');
export const uid = () => Math.random().toString(36).slice(2, 8);
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export function el<K extends keyof HTMLElementTagNameMap>(
  t: K,
  c?: string,
  x?: any,
): HTMLElementTagNameMap[K];
export function el(t: string, c?: string, x?: any): HTMLElement;
export function el(t: string, c?: string, x?: any) {
  const n = document.createElement(t);
  if (c) n.className = c;
  if (x != null) n.textContent = x;
  return n;
}
export const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
export const hm = (ts) => {
  const d = new Date(ts);
  return p2(d.getHours()) + ':' + p2(d.getMinutes());
};
export const sh = (ts) => {
  const d = new Date(ts);
  return p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + ' lúc ' + hm(ts);
};
export const fmt = (ts) => DOW[new Date(ts).getDay()] + ', ' + sh(ts);
export const day0 = (ts) => new Date(ts).setHours(0, 0, 0, 0);
export const tone = (ts) => {
  const d = Math.floor((day0(ts) - day0(Date.now())) / 864e5);
  return d <= 0 ? 0 : d <= 3 ? 1 : 2;
};
export const ls = {
  get(k, d) {
    try {
      const v = localStorage.getItem(k);
      return v == null ? d : JSON.parse(v);
    } catch (e) {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
  },
};
/* Mở/đóng một khung (chat, cài đặt AI, chủ đề) kèm hoạt ảnh pop/out */
export const showEl = (e) => {
  clearTimeout(e._t);
  e.hidden = false;
  e.classList.remove('out', 'pop');
  void e.offsetWidth;
  e.classList.add('pop');
};
export const hideEl = (e) => {
  if (e.hidden) return;
  e.classList.remove('pop');
  e.classList.add('out');
  clearTimeout(e._t);
  e._t = setTimeout(() => {
    e.hidden = true;
    e.classList.remove('out');
  }, 160);
};
