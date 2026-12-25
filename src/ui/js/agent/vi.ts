/* Đọc tiếng Việt gõ tự do: có dấu, không dấu, viết tắt (t5, cn). Dùng chung cho hỏi lịch và thêm lịch. */

import { DOW } from '../core/util';

/* bỏ dấu cho dấu tách rời còn sót lại */
export const norm = (s: string) => s.normalize('NFC').replace(/[\u0300-\u036f]/g, '');

/* chữ thường, bỏ dấu, GIỮ NGUYÊN độ dài để cắt cùng vị trí trên bản gốc.
   "tôi" và "một" được giữ khác "tối" và "mốt" (nếu người dùng gõ có dấu) để không đọc nhầm. */
export function fold(s: string) {
  const o = norm(s);
  let n = o
    .split('')
    .map((c) => (c === 'đ' || c === 'Đ' ? 'd' : c.normalize('NFD')[0].toLowerCase()))
    .join('');
  for (const m of o.toLowerCase().matchAll(/(?<![\p{L}])(tôi|một)(?![\p{L}])/gu))
    n = n.slice(0, m.index) + m[1].replace(/[oô]/, 'X') + n.slice((m.index || 0) + m[1].length);
  return n;
}

export const dm = (d: string) => d.slice(8, 10) + '/' + d.slice(5, 7);
export const wd = (d: string) => DOW[new Date(d + 'T12:00').getDay()];
export const iso = (d: Date) =>
  d.getFullYear() +
  '-' +
  String(d.getMonth() + 1).padStart(2, '0') +
  '-' +
  String(d.getDate()).padStart(2, '0');

const WORD_DOW: Record<string, number> = { hai: 1, ba: 2, tu: 3, nam: 4, sau: 5, bay: 6 };
/* thứ trong câu -> số theo quy ước app lịch: T2 = 1 … T7 = 6, CN = 7 */
export const dowOf = (w: string) => (/^(cn|chu nhat)$/.test(w) ? 7 : WORD_DOW[w] || +w.replace('t', '') - 1);

export type When = {
  d: Date;
  lab: string;
  weekday: boolean; // có nói thứ
  week: boolean; // hỏi cả tuần ("tuần này", "tuần sau")
  bad: boolean; // ngày không có thật (31/02)
};

/* take(re) tìm (và có thể cắt) một đoạn trong câu đã fold, câu phải có khoảng trắng hai đầu.
   Hiểu: hôm nay/nay, hôm qua, mai, ngày kia/mốt, 22/12, 22-12-2026, thứ 5/thứ năm/t5/cn,
   cuối tuần, tuần này/sau + thứ. atMin: giờ bắt đầu (phút) để "thứ 5 7h" nói sau 7h thứ 5 là tuần tới. */
export function parseWhen(
  take: (re: RegExp) => RegExpMatchArray | null,
  now = new Date(),
  atMin?: number,
): When {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const nextWeek = !!take(/(?<=\s)tuan (?:sau|toi)(?=\s)/);
  const thisWeek = !nextWeek && !!take(/(?<=\s)tuan nay(?=\s)/);
  const monday = (k: number) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7) + k);
  const w: When = { d, lab: 'hôm nay', weekday: false, week: false, bad: false };
  let m: RegExpMatchArray | null;
  if ((m = take(/(?<=\s)(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?(?=\s)/))) {
    const [day, mo] = [+m[1], +m[2]];
    let y = d.getFullYear();
    if (m[3]) y = m[3].length === 2 ? 2000 + +m[3] : +m[3];
    const x = new Date(y, mo - 1, day);
    w.bad = x.getDate() !== day || x.getMonth() !== mo - 1;
    // không nói năm: ngày vừa mới qua (trong 60 ngày) là ngày đã qua thật, không tự đẩy sang năm sau
    if (!m[3] && !w.bad && iso(x) < iso(d) && (d.getTime() - x.getTime()) / 864e5 > 60) x.setFullYear(y + 1);
    w.d = x;
    w.lab = 'ngày ' + String(day).padStart(2, '0') + '/' + String(mo).padStart(2, '0');
  } else if (take(/(?<=\s)hom qua(?=\s)/)) {
    d.setDate(d.getDate() - 1);
    w.lab = 'hôm qua';
  } else if (take(/(?<=\s)hom kia(?=\s)/)) {
    d.setDate(d.getDate() - 2); // "hôm kia" là 2 ngày trước, khác "ngày kia"
    w.lab = 'hôm kia';
  } else if (take(/(?<=\s)(?:ngay\s+(?:kia|mot)|kia)(?=\s)/)) {
    d.setDate(d.getDate() + 2);
    w.lab = 'ngày kia';
  } else if (take(/(?<=\s)(?:ngay\s+)?mai(?=\s)/)) {
    d.setDate(d.getDate() + 1);
    w.lab = 'ngày mai';
  } else if (
    (m = take(/(?<=\s)(?:thu\s*([2-7])|thu\s+(hai|ba|tu|nam|sau|bay)|t([2-7])|chu nhat|cn)(?=\s)/))
  ) {
    const dow = m[1] || m[3] ? +(m[1] || m[3]) - 1 : m[2] ? WORD_DOW[m[2]] : 7;
    w.weekday = true;
    if (nextWeek || thisWeek) w.d = monday((nextWeek ? 7 : 0) + dow - 1);
    else {
      let delta = ((dow % 7) - d.getDay() + 7) % 7;
      if (delta === 0 && atMin != null && atMin <= now.getHours() * 60 + now.getMinutes()) delta = 7;
      d.setDate(d.getDate() + delta);
    }
    w.lab = (dow === 7 ? 'chủ nhật' : 'thứ ' + (dow + 1)) + (nextWeek ? ' tuần sau' : '');
  } else if (take(/(?<=\s)cuoi tuan(?=\s)/)) {
    d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7));
    w.lab = 'cuối tuần';
  } else if (take(/(?<=\s)mot(?=\s)/)) {
    d.setDate(d.getDate() + 2); // "mốt" gõ riêng; để sau "mai" và thứ để không nhầm với "một" gõ không dấu
    w.lab = 'ngày kia';
  } else if (nextWeek) {
    w.d = monday(7);
    w.lab = 'thứ 2 tuần sau';
    w.week = true;
  } else if (thisWeek) {
    w.lab = 'tuần này';
    w.week = true;
  } else take(/(?<=\s)hom nay(?=\s)|(?<=\s)nay(?=\s)/);
  return w;
}
