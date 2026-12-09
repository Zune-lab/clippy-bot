/* Hiểu câu dạy: “học lệnh X để Y”, “khi mình nói X thì Y” */
import { sleep } from '../../core/util';
import { late } from '../../core/late';
import { parse } from '../../calendar/parser';
import { addStep } from '../panel';
import { learnAdd } from './match';
/* ---- hiểu câu DẠY: "học lệnh ctrl+c để copy", "khi mình nói chào thì trả lời xin chào sếp", "họp nhóm = mai 8h họp nhóm" ---- */
const TQ = '["“”\'‘’`«»]?';
const TEND = (s) =>
  s
    .trim()
    .replace(/^["“”'‘’`«»]+|["“”'‘’`«»]+$/g, '')
    .replace(/[.!…]+$/, '')
    .trim();
export function parseTeach(s) {
  const t = s.trim().replace(/\s+/g, ' ');
  let m,
    a,
    b,
    def = true;
  if (
    (m = t.match(
      new RegExp(
        '^(?:(?:hãy|làm ơn|nhớ|bạn|mày|em|ơi|mochi|bot)\\s+)*(?:học|dạy bạn|dạy mày|dạy em|dạy)\\s+(?:(?:lệnh|câu|cụm từ|từ|cách|phím tắt|phím)\\s+)?' +
          TQ +
          '(.+?)' +
          TQ +
          '\\s+(?:để|là|nghĩa là|tức là|có nghĩa là|thì|bằng|nghĩa|=|->|→)\\s+(.+)$',
        'iu',
      ),
    ))
  )
    [a, b] = [m[1], m[2]];
  else if (
    (m = t.match(
      new RegExp(
        '^(?:khi|nếu|mỗi khi|hễ|lúc)\\s+(?:mình|tao|tôi|tớ|tui)?\\s*(?:nói|gõ|bảo|nhắn|hỏi|viết)\\s+' +
          TQ +
          '(.+?)' +
          TQ +
          '\\s*(?:thì|,|->|→)\\s*(?:(?:hãy|bạn|mày|em|bot)\\s+)*(.+)$',
        'iu',
      ),
    ))
  ) {
    [a, b] = [m[1], m[2]];
    def = false;
  } else if (
    (m = t.match(
      new RegExp(
        '^' +
          TQ +
          '([^?]{1,40}?)' +
          TQ +
          '(?:\\s+(?:nghĩa là|tức là|có nghĩa là)\\s+|\\s*(?:=|->|→)\\s*)(.+)$',
        'iu',
      ),
    )) &&
    m[1].trim().split(' ').length <= 6
  )
    [a, b] = [m[1], m[2]];
  else return null;
  a = TEND(a);
  b = TEND(b);
  return a && b && a.length <= 60 ? { a, b, def } : null;
}
const cmdLike = (b) => {
  const q = b.toLowerCase().trim();
  return (
    late.isOff(q) ||
    !!parse(b) ||
    /^(?:xem\s+)?(?:lịch|việc)(?:\s|$)|có gì|có việc|việc gì|còn gì|sắp tới|rảnh|trống giờ|gợi ý|^(?:xóa|xoá)\s+(?:hết|tất cả)|^(?:dời|đổi|chuyển|hoãn|lùi)\s|^(?:xóa|xoá|hủy|huỷ|bỏ)\s|học được gì|mấy giờ|bây giờ là|ngày mấy|thứ mấy/u.test(
      q,
    )
  );
};
const prettyKey = (a) =>
  /^(?:ctrl|alt|shift|win|cmd|esc|tab|f\d{1,2})\b/i.test(a)
    ? a.replace(/\s*\+\s*/g, '+').replace(/\b([a-z])/gi, (c) => c.toUpperCase())
    : a;
export async function teachNow(T) {
  const st = addStep('Học câu mới');
  await sleep(220);
  const a = T.a,
    b = T.b,
    mr = b.match(/^(?:trả lời|nói|đáp)\s*(?:là|rằng|:)?\s+(.+)$/iu);
  if (!mr && cmdLike(b)) {
    learnAdd(a, { alias: b });
    st.done('“' + a + '” nghĩa là “' + b + '”');
    return late.say('Ok, từ giờ bạn nói “' + a + '” là mình hiểu như “' + b + '”. Thử nói đi.');
  }
  const rp = (mr ? TEND(mr[1]) : T.def ? prettyKey(a) + ' là ' + b + '.' : b).slice(0, 200);
  learnAdd(a, { reply: rp, alts: T.def && !mr ? [b] : [] });
  st.done('Đã học “' + a + '”');
  late.say(
    T.def && !mr
      ? 'Mình nhớ rồi: ' + rp + ' Hỏi “' + a + '” hay “' + b + '” mình đều nhớ.'
      : 'Nhớ rồi. Bạn nói “' + a + '” thì mình trả lời: ' + rp,
  );
}
