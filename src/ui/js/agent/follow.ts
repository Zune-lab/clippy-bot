/* Hỏi nối: "mai học gì" rồi "còn thứ 5?" thì hiểu là hỏi tiếp cùng chuyện cho ngày khác. Nhớ 5 phút */
import { plain } from '../core/text';
const DAY =
  '(?:hom nay|ngay mai|mai|ngay kia|chu nhat|cn|(?:thu (?:[2-7]|hai|ba|tu|nam|sau|bay))(?: tuan (?:sau|toi|nay))?|tuan (?:sau|toi|nay))';
const NEXT = new RegExp('^(?:(?:con|the|vay) )*(?:thi )?(' + DAY + ')(?: (?:thi sao|thi the nao|sao|nua))?$');
const TTL = 5 * 60_000;
let topic = '',
  at = 0;

// gọi mỗi lần trả lời lịch; lịch thi, bài tập không theo ngày nên xóa ngữ cảnh
export function remember(next: 'hoc gi' | 'minh ranh luc nao' | '', now = Date.now()) {
  topic = next;
  at = now;
}
export function followUp(raw: string, now = Date.now()): string | null {
  if (!topic || now - at > TTL) return null;
  const m = plain(raw).match(NEXT);
  return m ? topic + ' ' + m[1] : null;
}
