/* Hàm tiện ích chung: $, định dạng giờ, ls (localStorage an toàn) */
const $ = <T extends HTMLElement = any>(id: string): T => document.getElementById(id) as T;
const DOW = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
const p2 = (n) => String(n).padStart(2, '0');
const uid = () => Math.random().toString(36).slice(2, 8);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function el<K extends keyof HTMLElementTagNameMap>(t: K, c?: string, x?: any): HTMLElementTagNameMap[K];
function el(t: string, c?: string, x?: any): HTMLElement;
function el(t: string, c?: string, x?: any) {
  const n = document.createElement(t);
  if (c) n.className = c;
  if (x != null) n.textContent = x;
  return n;
}
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const hm = (ts) => {
  const d = new Date(ts);
  return p2(d.getHours()) + ':' + p2(d.getMinutes());
};
const sh = (ts) => {
  const d = new Date(ts);
  return p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + ' lúc ' + hm(ts);
};
const fmt = (ts) => DOW[new Date(ts).getDay()] + ', ' + sh(ts);
const day0 = (ts) => new Date(ts).setHours(0, 0, 0, 0);
const tone = (ts) => {
  const d = Math.floor((day0(ts) - day0(Date.now())) / 864e5);
  return d <= 0 ? 0 : d <= 3 ? 1 : 2;
};
const ls = {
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
