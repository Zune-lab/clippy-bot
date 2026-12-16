/* Thêm việc vào kế hoạch ngày của SGU Workspace (bảng daily_plans). Luôn hỏi lại trước khi ghi. */
import { p2 } from '../core/util';
import { late } from '../core/late';
import { addAsk, addChoice, addStep } from './panel';
import { sguRead } from './sgu';

const hhmm = (m: number) => p2(Math.floor(m / 60)) + ':' + p2(m % 60);
const iso = (d: Date) => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());

export const isAddPlan = (q: string) => /^(thêm|tạo|đặt)\s/iu.test(q) && !/hẹn giờ|ghi chú|lệnh/iu.test(q);

/* "thêm mai 7h thi lái xe" -> { date, start_min, title } */
export function parsePlan(s: string, now = new Date()) {
  let t = ' ' + s.normalize('NFC').replace(/^(thêm|tạo|đặt)(\s+(lịch|việc|kế hoạch))?/iu, '') + ' ';
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const take = (re: RegExp) => {
    const m = t.match(re);
    if (m) t = t.replace(m[0], ' ');
    return m;
  };
  // thời lượng: "trong 2 tiếng", "90 phút"; hoặc giờ kết thúc: "7h-9h", "7h đến 9h30"
  const dur = durationOf(take(/(?<=\s)(?:trong\s+)?\d+([.,]\d+)?\s*(tiếng|phút)(\s*rưỡi)?(?=\s)/iu)?.[0]);
  const range = take(
    /(?<=\s)(?:từ\s+)?(\d{1,2})\s*(?:giờ|h|g|:)\s*(\d{2})?\s*(?:-|–|đến|tới)\s*(\d{1,2})\s*(?:giờ|h|g|:)\s*(\d{2})?(\s*(?:sáng|chiều|tối))?(?=\s)/iu,
  );
  if (range) t += ' ' + range[1] + 'h' + (range[2] || '') + (range[5] || '') + ' '; // để đoạn dưới đọc giờ bắt đầu
  const tm = take(/(?<=\s)(\d{1,2})\s*(?:giờ|h|g|:)\s*(\d{2})?(\s*(?:sáng|chiều|tối))?(?=\s)/iu);
  let m;
  if ((m = take(/(?<=\s)(\d{1,2})\/(\d{1,2})(?=\s)/u))) {
    d.setMonth(+m[2] - 1, +m[1]);
    if (iso(d) < iso(now)) d.setFullYear(d.getFullYear() + 1);
  } else if (take(/(?<=\s)(ngày kia|mốt)(?=\s)/iu)) d.setDate(d.getDate() + 2);
  else if (take(/(?<=\s)(ngày )?mai(?=\s)/iu)) d.setDate(d.getDate() + 1);
  else if ((m = take(/(?<=\s)(?:thứ\s*([2-7])|chủ nhật)(?=\s)/iu)))
    d.setDate(d.getDate() + (((((m[1] ? +m[1] - 1 : 0) - d.getDay()) % 7) + 7) % 7));
  else take(/(?<=\s)hôm nay(?=\s)/iu);
  take(/(?<=\s)(vào|lúc)(?=\s)/iu);
  let h = tm ? +tm[1] : -1;
  if (tm && /chiều|tối/iu.test(tm[3] || '') && h < 12) h += 12;
  const start_min = h >= 0 && h < 24 ? h * 60 + +(tm![2] || 0) : null;
  let end_min: number | undefined;
  if (range && start_min != null) {
    end_min = +range[3] * 60 + +(range[4] || 0);
    if (end_min <= start_min && end_min + 720 <= 1440) end_min += 720; // "7h tối đến 9h"
    if (end_min <= start_min || end_min > 1440) end_min = undefined;
  } else if (dur && start_min != null) end_min = Math.min(start_min + dur, 1440);
  return { date: iso(d), start_min, end_min, title: t.replace(/\s+/g, ' ').trim().slice(0, 120) };
}

/* "2 tiếng", "1,5 tiếng", "1 tiếng rưỡi", "45 phút" -> số phút; không đọc được thì 0 */
export function durationOf(s = '') {
  const m = s.match(/(\d+(?:[.,]\d+)?)\s*(tiếng|giờ|phút|h|p)?(\s*rưỡi)?/iu);
  if (!m) return 0;
  const n = +m[1].replace(',', '.');
  return Math.round(/^(phút|p)$/iu.test(m[2] || '') ? n : (n + (m[3] ? 0.5 : 0)) * 60);
}

export async function addPlan(p: { date: string; start_min: number; end_min?: number; title: string }) {
  let end = p.end_min;
  if (!end) {
    const a = await addChoice('“' + p.title + '” kéo dài bao lâu?', [
      '30 phút',
      '1 tiếng',
      '2 tiếng',
      'Thôi',
    ]);
    const min = durationOf(a == null ? '' : String(a));
    if (!min) {
      late.say('Ok, mình không thêm.');
      return { ok: false, reason: 'chưa có thời lượng' };
    }
    end = Math.min(p.start_min + min, 1440);
  }
  const label = p.date.slice(8) + '/' + p.date.slice(5, 7) + ', ' + hhmm(p.start_min) + ' – ' + hhmm(end);
  if (!(await addAsk('Thêm vào SGU Workspace?\n' + p.title + '\n' + label, 'Thêm', 'Thôi'))) {
    late.say('Ok, mình không thêm.');
    return { ok: false, reason: 'người dùng không đồng ý' };
  }
  const st = addStep('Ghi vào SGU Workspace');
  const r = await sguRead('add_plan', { ...p, end_min: end });
  if (r.error) {
    st.fail(r.error);
    late.say('Mình chưa thêm được: ' + r.error);
    return r;
  }
  st.done('Đã thêm');
  late.say('Đã thêm “' + p.title + '” lúc ' + label + '.');
  return { ok: true };
}
