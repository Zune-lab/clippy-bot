/* Khung lịch: vẽ danh sách việc, mở/đóng */
import { $, DOW, day0, el, hm, p2, sh, tone } from '../core/util';
import { cal, chat, pet, save, store } from '../core/state';
import { late } from '../core/late';
/* ---- calendar panel ---- */
const X =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" shape-rendering="crispEdges"><path d="M5 5l14 14M19 5L5 19"/></svg>';
export function render() {
  const now = new Date(),
    b0 = new Date(now);
  b0.setHours(0, 0, 0, 0);
  const cols = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(b0);
    d.setDate(b0.getDate() + i);
    cols.push({ d, items: [] });
  }
  cols.push({ later: 1, items: [] });
  store.evs.forEach((e) => {
    const diff = Math.floor((day0(e.ts) - b0.getTime()) / 864e5);
    if (diff >= 0) cols[diff < 7 ? diff : 7].items.push(e);
  });
  const week = cols.slice(0, 7).reduce((n, c) => n + c.items.length, 0);
  $('sub').textContent =
    DOW[now.getDay()] +
    ' ' +
    p2(now.getDate()) +
    '/' +
    p2(now.getMonth() + 1) +
    '. ' +
    (week ? 'Bảy ngày tới có ' + week + ' việc.' : 'Bảy ngày tới chưa có việc nào.');
  const g = $('wk');
  g.innerHTML = '';
  cols.forEach((c, i) => {
    const sec = el('section', i === 0 ? 'today' : ''),
      dh = el('div', 'dh');
    if (c.later) dh.append(el('b', '', 'Sau đó'));
    else
      dh.append(
        el('b', '', i === 0 ? 'Hôm nay' : DOW[c.d.getDay()]),
        el('span', '', p2(c.d.getDate()) + '/' + p2(c.d.getMonth() + 1)),
      );
    sec.append(dh);
    if (!c.items.length) sec.append(el('div', 'none', 'Trống'));
    c.items.forEach((e) => {
      const n = el('div', 'ev t' + tone(e.ts) + (e === chat.fresh ? ' new' : '')),
        xb = el('button');
      xb.type = 'button';
      xb.innerHTML = X;
      xb.setAttribute('aria-label', 'Xóa ' + e.title);
      xb.onclick = () => {
        store.evs.splice(store.evs.indexOf(e), 1);
        save();
        render();
        late.say('Đã xóa “' + e.title + '”.');
      };
      n.append(el('div', 'tm', c.later ? sh(e.ts) : hm(e.ts)), el('div', 'ti', e.title));
      if (e.repeat) n.append(el('div', 'rp', e.repeat === 'daily' ? 'Lặp lại mỗi ngày' : 'Lặp lại mỗi tuần'));
      n.append(xb);
      sec.append(n);
    });
    g.append(sec);
  });
  if (chat.fresh) pet.cheerUntil = Date.now() + 1500;
  chat.fresh = null;
}
// Áp thay đổi kéo từ SGU Workspace
window.addEventListener('clippy-remote', (ev) => {
  for (const o of JSON.parse((ev as CustomEvent).detail)) {
    const i = store.evs.findIndex((e) => e.id === (o.id ?? o.ev.id));
    if (o.op === 'remove') {
      if (i >= 0) store.evs.splice(i, 1);
    } else if (i < 0) store.evs.push({ remind: 10, ...o.ev });
    else Object.assign(store.evs[i], o.ev, store.evs[i].ts === o.ev.ts ? {} : { done: 0 });
  }
  store.evs.sort((p, q) => p.ts - q.ts);
  save();
  if (!cal.hidden) render();
});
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
function openCal() {
  if (cal.hidden) showEl(cal);
  $('tray').setAttribute('aria-expanded', 'true');
  render();
}
export function closeCal() {
  hideEl(cal);
  $('tray').setAttribute('aria-expanded', 'false');
}
export const pushCal = () => {
  if (cal.hidden && innerWidth >= 980) openCal();
  else render();
};
$('tray').onclick = () => (cal.hidden ? openCal() : closeCal());
$('cx').onclick = closeCal;
