/* Hiểu ngày giờ tiếng Việt */
import { cap, day0 } from '../core/util';
/* ---- Vietnamese date/time parser ---- */
const WD = { hai: 2, ba: 3, tư: 4, năm: 5, sáu: 6, bảy: 7 };
const PART = { sáng: 8, trưa: 12, chiều: 15, tối: 20 };
function titleOf(t) {
  t = t
    .replace(
      /(?<=\s)(?:nhắc|mình|tui|tôi|hẹn|lịch|đặt|tạo|giúp|cho|lúc|vào|nhé|nha|nhen|đi|nữa|mỗi|hàng|hằng)(?=\s)/gu,
      ' ',
    )
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^thêm(?:\s+|$)/u, ''); // "thêm ... chạy xe": bỏ chữ lệnh ở đầu, giữ "dạy thêm"
  return t ? cap(t) : 'Sự kiện';
}
export function parse(s) {
  let t = ' ' + s.normalize('NFC').toLowerCase() + ' ',
    m,
    now = new Date(),
    d = new Date(now),
    day = false,
    h = null,
    mi = 0;
  const cut = (re) => {
    const r = t.match(re);
    if (r) t = t.replace(r[0], ' ');
    return r;
  };
  const add = (n) => {
    d.setDate(d.getDate() + n);
    day = true;
  };
  /* "30 phút nữa", "2 tiếng nữa", "1 tiếng rưỡi nữa", "nửa tiếng nữa" */
  let rel = 0;
  if (cut(/(?<=\s)nửa\s*(?:tiếng|giờ)\s*(?:nữa|sau)(?=[\s,.!])/u)) rel = 30;
  else if ((m = cut(/(\d+)\s*(?:tiếng|giờ)\s*(rưỡi\s*)?(?:(\d+)\s*(?:phút|p)\s*)?(?:nữa|sau)(?=[\s,.!])/u)))
    rel = 60 * m[1] + (m[2] ? 30 : 0) + (+m[3] || 0);
  else if ((m = cut(/(\d+)\s*(?:phút|p)\s*(?:nữa|sau)(?=[\s,.!])/u))) rel = +m[1];
  if (rel) {
    d = new Date(now.getTime() + rel * 6e4);
    return { title: titleOf(t), ts: d.getTime(), hasDay: true, hasTime: true, relative: true };
  }
  if ((m = cut(/(\d+)\s*tuần\s*(?:nữa|tới|sau)/u))) add(7 * m[1]);
  else if ((m = cut(/(\d+)\s*ngày\s*(?:nữa|tới|sau)/u))) add(+m[1]);
  else if (cut(/ngày\s*(?:mốt|kia)|\smốt\s/u)) add(2);
  else if (cut(/ngày\s*mai|\smai\s/u)) add(1);
  else if (cut(/tuần\s*(?:sau|tới)/u)) add(7);
  else if (cut(/hôm\s*nay|\snay\s/u)) day = true;
  else if ((m = cut(/thứ\s*([2-7]|hai|ba|tư|năm|sáu|bảy)(?!\p{L})|chủ\s*nhật/u))) {
    const w = m[1] ? (+m[1] || WD[m[1]]) - 1 : 0;
    add((w - d.getDay() + 7) % 7 || 7);
  } else if (cut(/cuối\s*tuần(?:\s*(?:này|sau|tới))?/u)) add((6 - d.getDay() + 7) % 7 || 7);
  else if ((m = cut(/(?:ngày\s*)?(\d{1,2})\s*tháng\s*(\d{1,2})/u))) {
    d.setMonth(m[2] - 1, +m[1]);
    if (day0(d) < day0(now)) d.setFullYear(d.getFullYear() + 1);
    day = true;
  } else if ((m = cut(/(?<=\s)(?:ngày|mùng|mồng)\s*(\d{1,2})(?![\d/])/u))) {
    d.setDate(+m[1]);
    if (day0(d) < day0(now)) d.setMonth(d.getMonth() + 1, +m[1]);
    day = true;
  } else if ((m = cut(/(\d{1,2})\/(\d{1,2})/))) {
    d.setMonth(m[2] - 1, +m[1]);
    if (d < now) d.setFullYear(d.getFullYear() + 1);
    day = true;
  }
  const pm = /chiều|tối/u.test(t),
    part = (t.match(/sáng|trưa|chiều|tối/u) || [])[0];
  t = t.replace(/sáng|chiều|tối|trưa/gu, ' ');
  if ((m = cut(/(\d{1,2})\s*(?:giờ|h(?!\p{L})|:)\s*(?:kém\s*(\d{1,2})|(\d{1,2})?\s*(rưỡi)?)/u))) {
    h = +m[1];
    mi = m[4] ? 30 : +(m[3] || 0);
    if (pm && h < 12) h += 12;
    if (m[2]) {
      h = (h + 23) % 24;
      mi = 60 - m[2];
    }
  }
  if (!day && h === null) return null;
  const hasTime = h !== null;
  if (h === null) {
    h = PART[part] || 9;
    mi = 0;
  }
  d.setHours(h, mi, 0, 0);
  if (!day && d < now) d.setDate(d.getDate() + 1);
  return { title: titleOf(t), ts: d.getTime(), hasDay: day, hasTime };
}
export const repOf = (q) =>
  /(mỗi|hàng|hằng)\s*ngày/u.test(q)
    ? 'daily'
    : /(mỗi|hàng|hằng)\s*(tuần|thứ|chủ)/u.test(q)
      ? 'weekly'
      : undefined;
