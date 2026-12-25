/* "Bỏ qua" / "xong rồi": đánh dấu is_done cho việc trong kế hoạch ngày (hết nhắc, vẫn còn trong lịch).
   "Bỏ đánh dấu" thì mở lại. Nhiều việc thì hỏi chọn một hay tất cả, luôn hỏi lại trước khi ghi. */
import { gag } from '../pet/gag';
import { late } from '../core/late';
import { addAsk, addChoice, addStep } from './panel';
import { sguRead } from './sgu';
import { fold, iso, parseWhen } from './vi';
import { hhmm } from './plan-find';

const UNDO = /(?<![a-z])(?:bo danh dau|danh dau chua xong|mo lai viec)(?![a-z])/;
const DONE =
  /^(?:(?:toi|minh|cho|giup|hay|da|xin) )*(?:bo qua|skip|xong|lam xong|hoan thanh|danh dau(?: la)?(?: da)? (?:xong|hoan thanh)|(?:dung|tat|bo|khoi|ngung) nhac)(?![a-z])|(?<![a-z])(?:xong roi|lam xong roi|hoan thanh roi)$/;
const ALL = /(?<![a-z])(?:tat ca|toan bo|het|cac viec|nhung viec|moi viec)(?![a-z])/;
const STOP = new Set(
  'toi minh cho giup hay da xin bo qua skip xong lam hoan thanh danh dau la chua mo lai dung tat khoi ngung nhac viec lich ke hoach buoi trong ngay hom nay roi di nhe nha a cua cai tat ca toan het cac nhung moi nua luc sang trua chieu toi'.split(
    ' ',
  ),
);
const clean = (q: string) =>
  fold(q)
    .replace(/[?!.,]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export function isDonePlan(q: string) {
  const f = clean(q);
  // câu hỏi ("xong việc chưa", "việc nào xong rồi") không được ghi gì
  if (/(?<![a-z])(?:gi|nao|khong)(?![a-z])|chua$|hen gio|pomodoro|da hoc|lenh/.test(f)) return false;
  if (UNDO.test(f)) return true;
  // "bỏ qua" trống trơn là trả lời một câu hỏi, không phải lệnh
  return DONE.test(f) && f.split(' ').length > 2;
}

export async function donePlan(raw: string) {
  const undo = UNDO.test(clean(raw));
  let n = ' ' + clean(raw) + ' ';
  const w = parseWhen((re) => {
    const m = n.match(re);
    if (m) n = n.replace(m[0], ' ');
    return m;
  });
  if (w.bad) return late.say('Ngày bạn nói không có trên lịch, bạn xem lại nhé.');
  const day = iso(w.d);
  if (day < iso(new Date())) return late.say('Ngày đó đã qua rồi nên mình không đánh dấu được.');
  const words = n.split(' ').filter((x) => x && !STOP.has(x));

  const st = addStep('Đọc việc ' + w.lab);
  const r = await sguRead('query', { table: 'daily_plans', filters: { plan_date: day }, order: 'start_min' });
  if (!Array.isArray(r)) {
    st.fail(r?.error || 'không đọc được');
    return late.say('Mình chưa đọc được kế hoạch ngày: ' + (r?.error || 'thử lại sau nhé.'));
  }
  const open = r.filter((p: any) => !!p.is_done === undo).sort((a: any, b: any) => a.start_min - b.start_min);
  const named = open.filter((p: any) => {
    const t = fold(String(p.title));
    return words.every((x) => new RegExp('(?<![a-z0-9])' + x.replace(/\W/g, '')).test(t));
  });
  st.done(named.length + ' việc');
  if (!named.length)
    return late.say(
      !open.length
        ? 'Không còn việc nào ' + (undo ? 'đã đánh dấu' : 'cần bỏ qua') + ' ' + w.lab + '.'
        : 'Mình không thấy việc nào tên “' + words.join(' ') + '” ' + w.lab + '.',
    );

  const label = (p: any) => hhmm(p.start_min) + ' – ' + hhmm(p.end_min) + '  ' + p.title;
  let picked = named;
  if (named.length > 1 && !ALL.test(clean(raw))) {
    const shown = named.slice(0, 8);
    const all = 'Tất cả (' + named.length + ')';
    const names = shown.map((p: any, i: number) => i + 1 + '. ' + label(p));
    const a = await addChoice(
      (undo ? 'Mở lại' : 'Bỏ qua') + ' việc nào? Bấm một việc, hoặc gõ số (ví dụ 1 3).',
      [...names, all, 'Thôi'],
    );
    if (a == null || a === 'Thôi') return gag('nope');
    const t = clean(String(a));
    if (a === all || ALL.test(t)) picked = named;
    else if (names.includes(String(a))) picked = [shown[names.indexOf(String(a))]];
    else if (/^\d+(?:(?: va | )\d+)*$/.test(t))
      picked = [...new Set(t.match(/\d+/g))].map((x) => shown[+x - 1]).filter(Boolean);
    else picked = shown.filter((p: any) => fold(String(p.title)).includes(t));
    if (!picked.length) return late.say('Mình không rõ bạn chọn việc nào nên chưa đổi gì.');
  }

  const verb = undo ? 'Mở lại' : 'Đánh dấu xong';
  const list = picked.map(label).join('\n');
  if (!(await addAsk(verb + ' ' + picked.length + ' việc ' + w.lab + '?\n' + list, verb, 'Thôi')))
    return gag('nope');
  const s2 = addStep('Ghi vào SGU Workspace');
  const failed: string[] = [];
  for (const p of picked) {
    const res = await sguRead('update_plan', { id: p.id, is_done: !undo });
    if (res?.error) failed.push(p.title + ': ' + res.error);
  }
  window.dispatchEvent(new Event('clippy-plans-changed'));
  if (failed.length) {
    s2.fail(failed.length + ' việc lỗi');
    return late.say('Mình chưa đổi được:\n' + failed.join('\n'));
  }
  s2.done(picked.length + ' việc');
  return late.say(
    undo
      ? 'Đã mở lại ' + picked.length + ' việc.'
      : 'Đã đánh dấu xong ' + picked.length + ' việc, mình không nhắc nữa.',
  );
}

/* cho chế độ AI: đánh dấu xong / mở lại theo mã việc, vẫn hỏi lại người dùng trước khi ghi */
export async function setDone(date: string, ids: string[], done: boolean) {
  const r = await sguRead('query', { table: 'daily_plans', filters: { plan_date: date } });
  if (!Array.isArray(r)) return { error: r?.error || 'không đọc được kế hoạch ngày' };
  const picked = r.filter((p: any) => ids.includes(p.id));
  if (!picked.length) return { error: 'không có việc nào khớp mã trong ngày đó' };
  const verb = done ? 'Đánh dấu xong' : 'Mở lại';
  const list = picked.map((p: any) => hhmm(p.start_min) + '  ' + p.title).join('\n');
  if (!(await addAsk(verb + ' ' + picked.length + ' việc?\n' + list, verb, 'Thôi')))
    return { ok: false, reason: 'người dùng không đồng ý' };
  const failed: string[] = [];
  for (const p of picked) {
    const res = await sguRead('update_plan', { id: p.id, is_done: done });
    if (res?.error) failed.push(p.title + ': ' + res.error);
  }
  window.dispatchEvent(new Event('clippy-plans-changed'));
  return { ok: !failed.length, changed: picked.length - failed.length, failed };
}
