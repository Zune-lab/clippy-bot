/* Việc với lịch: thêm, tìm, giờ trống, báo cáo */
import { day0, fmt, hm, uid } from '../core/util';
import { chat, pet, save, store } from '../core/state';
import { late } from '../core/late';
import { pushCal } from '../calendar/panel';
/* ---- agent core ---- */
export const near = (ts, id) =>
  store.evs
    .filter((e) => e.id !== id && Math.abs(e.ts - ts) < 36e5)
    .map((e) => e.title + ' (' + fmt(e.ts) + ')');
export const brief = (e) => ({ id: e.id, title: e.title, when: fmt(e.ts), repeat: e.repeat || 'none' });
export function addEv(o) {
  const e: any = { id: uid(), title: o.title, ts: o.ts, remind: o.remind == null ? 10 : o.remind };
  if (o.repeat) e.repeat = o.repeat;
  if (o.dur >= 1) e.dur = Math.min(1440, Math.round(o.dur));
  store.evs.push(e);
  store.evs.sort((a, b) => a.ts - b.ts);
  save();
  chat.fresh = e;
  pushCal();
  return e;
}
export function freeSlots(off) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + off);
  const s = d.getTime();
  let from = s + 8 * 36e5;
  const to = s + 22 * 36e5;
  if (off === 0) from = Math.max(from, Math.ceil(Date.now() / 18e5) * 18e5);
  const bz = store.evs
      .filter((e) => e.ts >= s && e.ts < s + 864e5)
      .map((e) => [e.ts, e.ts + (e.dur || 60) * 6e4])
      .sort((a, b) => a[0] - b[0]),
    out = [];
  let c = from;
  for (const [a, b] of bz) {
    if (a - c >= 36e5) out.push([c, a]);
    c = Math.max(c, b);
  }
  if (to - c >= 36e5) out.push([c, to]);
  return out;
}
export const slotTxt = (a) =>
  a
    .slice(0, 3)
    .map(([p, q]) => hm(p) + '–' + hm(q))
    .join(', ');
export const findEv = (k) => {
  const stop = ['việc', 'lịch', 'cuộc', 'buổi', 'cái', 'của', 'mình'],
    w = k
      .toLowerCase()
      .replace(/[“”"]/g, '')
      .split(/\s+/)
      .filter((v) => v.length > 1 && !stop.includes(v));
  return w.length ? store.evs.filter((e) => w.every((v) => e.title.toLowerCase().includes(v))) : [];
};
export function report(e, r) {
  const c = near(e.ts, e.id);
  pet.cheerUntil = Date.now() + 1600;
  late.say(
    'Xong. ' +
      (r && !r.hasTime ? 'Bạn chưa nói giờ nên mình để ' + hm(e.ts) + '. ' : '') +
      (c.length
        ? 'Lưu ý: trùng giờ với ' + c.join(', ') + '.'
        : e.remind
          ? 'Mình sẽ nhắc bạn trước ' + e.remind + ' phút.'
          : 'Đến ' + hm(e.ts) + ' mình nhắc nhé.'),
  );
}
export function listFrom(q) {
  const b0 = day0(Date.now()),
    wk = /tuần/.test(q),
    tm = /mai/.test(q),
    td = /hôm nay|nay/.test(q);
  let lo = b0,
    hi = b0 + 7 * 864e5,
    lab = 'trong 7 ngày tới';
  if (tm) {
    lo = b0 + 864e5;
    hi = lo + 864e5;
    lab = 'ngày mai';
  } else if (td && !wk) {
    hi = b0 + 864e5;
    lab = 'hôm nay';
  }
  return { items: store.evs.filter((e) => e.ts >= lo && e.ts < hi), lab };
}
