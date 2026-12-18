/* Thêm việc vào kế hoạch ngày của SGU Workspace (bảng daily_plans). Luôn hỏi lại trước khi ghi. */
import { p2 } from '../core/util';
import { late } from '../core/late';
import { addAsk, addChoice, addStep } from './panel';
import { sguRead } from './sgu';
import { isSchedule } from './schedule';

const hhmm = (m: number) => p2(Math.floor(m / 60)) + ':' + p2(m % 60);
const iso = (d: Date) => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());

/* đúng 3 mức của SGU Workspace; màu lấy từ bảng màu của app lịch */
const PRIORITY = { high: 'Quan trọng', normal: 'Bình thường', low: 'Không quan trọng lắm' };
const COLORS: [RegExp, string, string][] = [
  [/xanh lá|lục/u, '🟢 Xanh lá', '#8FE3A8'],
  [/ngọc/u, '🩵 Xanh ngọc', '#3FC1A9'],
  [/xanh/u, '🔵 Xanh dương', '#6C9BFF'],
  [/hồng/u, '🩷 Hồng', '#FF7A93'],
  [/cam/u, '🟠 Cam', '#FFAE63'],
  [/tím/u, '🟣 Tím', '#B18AF5'],
  [/vàng/u, '🟡 Vàng', '#F5CC5C'],
  [/đỏ/u, '🔴 Đỏ', '#E86C6C'],
];
const colorOf = (s = '') => COLORS.find(([re]) => re.test(s.normalize('NFC').toLowerCase()));
const priorityOf = (s = '') => {
  const t = s.normalize('NFC').toLowerCase();
  if (/không quan trọng|^thấp$/u.test(t)) return 'low';
  if (/bình thường|^thường$/u.test(t)) return 'normal';
  return /quan trọng|^cao$|^gấp$/u.test(t) ? 'high' : undefined;
};

export const isAddPlan = (q: string) =>
  /^(thêm|tạo|đặt|lên lịch)\s/iu.test(q) && !/hẹn giờ|ghi chú|lệnh/iu.test(q);

/* "thêm mai 7h thi lái xe" -> { date, start_min, title } */
export type Repeat = { mode: 'daily' | 'weekly'; weekdays: number[]; weeks?: number };

/* giống expandRepeatDates của app lịch: T2=1 … CN=7, tối đa 26 tuần và 200 dòng */
export function repeatDates(start: string, r: Repeat, weeks: number) {
  const [y, m, d] = start.split('-').map(Number);
  const out: string[] = [];
  const total = Math.min(Math.max(1, Math.floor(weeks) || 1), 26) * 7;
  for (let i = 0; i < total && out.length < 200; i++) {
    const x = new Date(y, m - 1, d + i);
    const dow = x.getDay() === 0 ? 7 : x.getDay();
    if (r.mode === 'daily' || r.weekdays.includes(dow)) out.push(iso(x));
  }
  return out;
}
const repeatText = (r: Repeat) =>
  r.mode === 'daily'
    ? 'mỗi ngày'
    : 'mỗi ' + r.weekdays.map((w) => (w === 7 ? 'CN' : 'thứ ' + (w + 1))).join(', ');

export function parsePlan(s: string, now = new Date()) {
  let t = ' ' + s.normalize('NFC').replace(/^(lên lịch|thêm|tạo|đặt)(\s+(lịch|việc|kế hoạch))?/iu, '') + ' ';
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  t = t.replace(/(?<=\s)ngày(?=\s+\d{1,2}\/\d{1,2})/iu, ''); // "ngày 22/12": chữ "ngày" không phải tên việc
  // buổi nói tách khỏi giờ ("tối mai 7h", "chiều nay", "sáng 8h"): ghi nhớ để đổi giờ, bỏ khỏi tên việc
  let part = '';
  t = t.replace(
    /(?<=\s)(sáng|trưa|chiều|tối)\s+(?=(?:nay|mai|mốt|thứ|chủ nhật|\d{1,2}\s*(?:giờ|h|g|:|\/))(?![\p{L}]))/iu,
    (_, p) => ((part = p), ''),
  );
  t = t.replace(/(?<=\s)nay(?=\s)/iu, 'hôm nay');
  const nextWeek = /(?<=\s)tuần (sau|tới)(?=\s)/iu.test(t);
  t = t.replace(/(?<=\s)tuần (sau|tới)(?=\s)/iu, ' ');
  const take = (re: RegExp) => {
    const m = t.match(re);
    if (m) t = t.replace(m[0], ' ');
    return m;
  };
  // mức và màu nói luôn trong câu: "quan trọng", "màu đỏ"
  const priority = priorityOf(take(/(?<=\s)(không quan trọng( lắm)?|bình thường|quan trọng)(?=\s)/iu)?.[0]);
  const color = take(/(?<=\s)màu\s+(xanh lá|xanh ngọc|xanh dương|xanh|hồng|cam|tím|vàng|đỏ)(?=\s)/iu)?.[1];
  t = t.replace(/(\d{1,2})\s*(?:giờ|h)\s+rưỡi(?=\s)/giu, '$1h30');
  // lặp lại: "mỗi ngày", "mỗi thứ 2 4 6", "hằng tuần"; số tuần: "trong 8 tuần", "2 tháng"
  let repeat: Repeat | undefined;
  const wk = take(
    /(?<=\s)(?:mỗi|hằng|hàng)\s+(?:tuần\s+)?(?:vào\s+)?((?:thứ\s*[2-7]|chủ nhật)(?:\s*(?:,|và)?\s*(?:thứ\s*)?(?:[2-7]|chủ nhật))*)(?=\s)/iu,
  );
  if (wk)
    repeat = {
      mode: 'weekly',
      weekdays: [
        ...new Set([...wk[1].matchAll(/[2-7]|chủ nhật/giu)].map((x) => (/\d/.test(x[0]) ? +x[0] - 1 : 7))),
      ],
    };
  else if (take(/(?<=\s)(?:mỗi|hằng|hàng)\s+ngày(?=\s)/iu)) repeat = { mode: 'daily', weekdays: [] };
  else if (take(/(?<=\s)(?:mỗi|hằng|hàng)\s+tuần(?=\s)/iu)) repeat = { mode: 'weekly', weekdays: [] };
  const span = take(/(?<=\s)(?:trong|suốt)\s+(\d{1,2})\s*(tuần|tháng)(?=\s)/iu);
  if (repeat && span) repeat.weeks = Math.min(26, Math.round(+span[1] * (span[2] === 'tuần' ? 1 : 4.35)));
  // thời lượng: "trong 2 tiếng", "90 phút"; hoặc giờ kết thúc: "7h-9h", "7h đến 9h30"
  const dur = durationOf(
    take(/(?<=\s)(?:trong\s+)?\d+([.,]\d+)?\s*(tiếng(\s*rưỡi)?(\s*\d{1,2}\s*(phút|p)?)?|phút)(?=\s)/iu)?.[0],
  );
  // "trong 4h30p", "trong 4-30"; "4h30p" không có "trong" chỉ là thời lượng khi câu đã có giờ bắt đầu khác
  let short = take(/(?<=\s)trong\s+\d{1,2}\s*(?:h(?:\s*\d{1,2}\s*p?)?|[-:]\s*\d{1,2}\s*p?)(?=\s)/iu)?.[0];
  if (!short && (t.match(/(?<=\s)\d{1,2}\s*(?:giờ|h|g|:)/giu) || []).length > 1)
    short = take(/(?<=\s)\d{1,2}\s*h\s*\d{1,2}\s*p(?=\s)(?!.*\d\s*h\s*\d{1,2}\s*p\s)/iu)?.[0];
  const range = take(
    /(?<=\s)(?:từ\s+)?(\d{1,2})\s*(?:giờ|h|g|:)\s*(\d{2})?\s*(?:-|–|đến|tới)\s*(\d{1,2})\s*(?:giờ|h|g|:)\s*(\d{2})?(\s*(?:sáng|chiều|tối))?(?=\s)/iu,
  );
  if (range) t += ' ' + range[1] + 'h' + (range[2] || '') + (range[5] || '') + ' '; // để đoạn dưới đọc giờ bắt đầu
  const tm = take(
    /(?<=\s)(\d{1,2})\s*(?:giờ|h|g|:)\s*(\d{2})?(?:\s*(?:p|phút)(?![\p{L}]))?(\s*(?:sáng|trưa|chiều|tối)(?=\s+(?!nay|mai)|\s*$))?(?=\s)/iu,
  );
  let m,
    badDate = false;
  if ((m = take(/(?<=\s)(\d{1,2})\/(\d{1,2})(?=\s)/u))) {
    d.setMonth(+m[2] - 1, +m[1]);
    badDate = d.getDate() !== +m[1] || d.getMonth() !== +m[2] - 1; // 31/02 không được tự trôi sang tháng 3
    if (iso(d) < iso(now)) d.setFullYear(d.getFullYear() + 1);
  } else if (take(/(?<=\s)(ngày kia|mốt)(?=\s)/iu)) d.setDate(d.getDate() + 2);
  else if (take(/(?<=\s)(ngày )?mai(?=\s)/iu)) d.setDate(d.getDate() + 1);
  else if ((m = take(/(?<=\s)(?:thứ\s*([2-7])|chủ nhật)(?=\s)/iu))) {
    const wd = m[1] ? +m[1] - 1 : 0;
    // "tuần sau": tính trong tuần kế (tuần bắt đầu từ thứ 2)
    if (nextWeek) d.setDate(d.getDate() + 7 - ((d.getDay() + 6) % 7) + ((wd + 6) % 7));
    else d.setDate(d.getDate() + ((wd - d.getDay() + 7) % 7));
  } else if (!take(/(?<=\s)hôm nay(?=\s)/iu) && nextWeek) d.setDate(d.getDate() + 7);
  // "thứ 5 7h" nói vào chiều thứ 5 là thứ 5 tuần tới
  if (!repeat && /(?<=\s)(thứ\s*[2-7]|chủ nhật)/iu.test(' ' + s) && !nextWeek && tm) {
    const at = new Date(d);
    at.setHours(+tm[1] + (/chiều|tối/iu.test(tm[3] || part) && +tm[1] < 12 ? 12 : 0), +(tm[2] || 0));
    if (at < now) d.setDate(d.getDate() + 7);
  }
  take(/(?<=\s)(vào|lúc)(?=\s)/iu);
  let h = tm ? +tm[1] : -1;
  const when = (tm && tm[3]) || part;
  if (h >= 0 && h < 12 && (/chiều|tối/iu.test(when) || (/trưa/iu.test(when) && h < 5))) h += 12;
  const start_min = h >= 0 && h < 24 && +(tm![2] || 0) < 60 && !badDate ? h * 60 + +(tm![2] || 0) : null;
  let end_min: number | undefined;
  if (range && start_min != null) {
    end_min = +range[3] * 60 + +(range[4] || 0);
    if (end_min <= start_min && end_min + 720 <= 1440) end_min += 720; // "7h tối đến 9h"
    if (end_min <= start_min || end_min > 1440) end_min = undefined;
  } else if ((dur || short) && start_min != null)
    end_min = Math.min(start_min + (dur || durationOf(short)), 1440);
  return {
    date: iso(d),
    start_min,
    end_min,
    priority,
    color,
    repeat:
      repeat && repeat.mode === 'weekly' && !repeat.weekdays.length
        ? { ...repeat, weekdays: [d.getDay() === 0 ? 7 : d.getDay()] } // "hằng tuần": đúng thứ của ngày bắt đầu
        : repeat,
    title: t.replace(/\s+/g, ' ').trim().slice(0, 120),
  };
}

/* "2 tiếng", "4 tiếng 30p", "1h30", "1,5 tiếng", "1 tiếng rưỡi", "45 phút" -> số phút; không đọc được thì 0 */
export function durationOf(s = '') {
  const t = s
    .normalize('NFC')
    .toLowerCase()
    .replace(/^\s*trong\s+/, '');
  const pair = t.match(/^\s*(\d{1,2})\s*[-:]\s*([0-5]?\d)\s*p?\s*$/); // "4-30", "4:30"
  if (pair) return +pair[1] * 60 + +pair[2];
  const h = t.match(/(\d+(?:[.,]\d+)?)\s*(?:tiếng|giờ|h)(\s*rưỡi)?(?:\s*(\d{1,2}))?/u);
  if (h) return Math.round((+h[1].replace(',', '.') + (h[2] ? 0.5 : 0)) * 60) + +(h[3] || 0);
  const m = t.match(/(\d+)\s*(?:phút|p)/u);
  if (m) return +m[1];
  const n = t.match(/^\s*(\d+(?:[.,]\d+)?)\s*$/); // gõ trơn "3" = 3 tiếng
  return n ? Math.round(+n[1].replace(',', '.') * 60) : 0;
}

/* lịch học và việc đã có đè lên khoảng [from, to); chạm mép (hết 9h, bắt đầu 9h) không tính là trùng */
async function clashes(date: string, from: number, to: number) {
  const found: string[] = [];
  const add = (a: number, b: number, name: string) => {
    if (a < to && b > from) found.push(name + ' (' + hhmm(a) + ' – ' + hhmm(b) + ')');
  };
  const [days, plans] = await Promise.all([
    sguRead('timetable', { date, days: 1 }),
    sguRead('query', { table: 'daily_plans', filters: { plan_date: date } }),
  ]);
  for (const c of (Array.isArray(days) && days[0]?.classes) || []) {
    const m = [...String(c.time).matchAll(/(\d{1,2})[:h](\d{2})/g)].map((x) => +x[1] * 60 + +x[2]);
    if (m.length > 1) add(m[0], m[m.length - 1], c.name);
  }
  if (Array.isArray(plans)) for (const p of plans) add(p.start_min, p.end_min, p.title);
  const exams = await sguRead('exams', {});
  if (Array.isArray(exams))
    for (const x of exams)
      if (String(x.date).slice(0, 10) === date)
        found.push('Thi ' + x.subject + (x.time ? ' lúc ' + x.time : ''));
  return { found, failed: !Array.isArray(days) || !Array.isArray(plans) || !Array.isArray(exams) };
}

/* câu trả lời cho "kéo dài bao lâu?": thời lượng, hoặc giờ kết thúc "đến 10h" (không phải 10 tiếng) */
export function answerMinutes(a: string, start: number) {
  const t = a.normalize('NFC').toLowerCase().trim();
  const to = t.match(/^(?:đến|tới)\s*(\d{1,2})\s*(?:giờ|h|g|:)?\s*([0-5]\d)?/u);
  if (to) {
    let end = +to[1] * 60 + +(to[2] || 0);
    if (end <= start) end += 720; // bắt đầu 19h, "đến 9h" là 21h
    return end > start && end <= 1440 ? end - start : 0;
  }
  return /^nửa (tiếng|giờ)$/u.test(t) ? 30 : durationOf(t);
}

export async function addPlan(p: {
  date: string;
  start_min: number;
  end_min?: number;
  title: string;
  priority?: string;
  color?: string;
  repeat?: Repeat;
}) {
  const cancel = (typed?: unknown) => {
    const s = String(typed || '');
    if (isAddPlan(s.toLowerCase()) || isSchedule(s.toLowerCase())) {
      late.say('Mình bỏ việc đang thêm dở, làm câu mới nhé.');
      return late.local(s);
    }
    late.say('Ok, mình không thêm.');
    return { ok: false, reason: 'người dùng không chọn hoặc không đồng ý' };
  };
  let end = p.end_min;
  if (!end) {
    const a = await addChoice('“' + p.title + '” kéo dài bao lâu?', [
      '30 phút',
      '1 tiếng',
      '2 tiếng',
      'Thôi',
    ]);
    const min = answerMinutes(a == null ? '' : String(a), p.start_min);
    if (!min) return cancel(a);
    end = Math.min(p.start_min + min, 1440);
  }
  let priority = p.priority && p.priority in PRIORITY ? p.priority : undefined;
  if (!priority) {
    const a = await addChoice('Mức quan trọng?', [...Object.values(PRIORITY), 'Thôi']);
    priority = priorityOf(a == null ? '' : String(a));
    if (!priority) return cancel(a);
  }
  let color = colorOf(p.color);
  if (!color) {
    const a = await addChoice('Chọn màu:', [...COLORS.map((c) => c[1]), 'Thôi']);
    color = colorOf(a == null ? '' : String(a));
    if (!color) return cancel(a);
  }
  let dates = [p.date];
  let again = '';
  if (p.repeat) {
    let weeks = p.repeat.weeks;
    if (!weeks) {
      const a = await addChoice('Lặp lại trong bao lâu?', ['2 tuần', '4 tuần', '8 tuần', '12 tuần', 'Thôi']);
      const n = /(\d+)/.exec(String(a ?? ''));
      weeks = n ? Math.min(26, Math.round(+n[1] * (/tháng/iu.test(String(a)) ? 4.35 : 1))) : 0;
      if (!weeks) return cancel(a);
    }
    dates = repeatDates(p.date, p.repeat, weeks);
    if (!dates.length) return cancel();
    p = { ...p, date: dates[0] }; // lần đầu rơi vào thứ được chọn đầu tiên
    again = '\nLặp ' + repeatText(p.repeat!) + ' trong ' + weeks + ' tuần (' + dates.length + ' lần)';
  }
  const label = p.date.slice(8) + '/' + p.date.slice(5, 7) + ', ' + hhmm(p.start_min) + ' – ' + hhmm(end);
  const past = new Date(p.date + 'T' + hhmm(p.start_min)).getTime() < Date.now() ? '\n(Giờ này đã qua)' : '';
  const info = '\n' + PRIORITY[priority] + ' · ' + color[1];
  let info2 = '';
  if (end === 1440) info2 = '\n(Chỉ ghi được tới 24:00 của ngày này)';
  const c = await clashes(p.date, p.start_min, end);
  const warn = c.found.length
    ? '\n\n⚠ Trùng lịch với:\n' + c.found.join('\n')
    : c.failed
      ? '\n\n(Chưa kiểm tra được trùng lịch)'
      : dates.length > 1
        ? '\n\n(Chỉ kiểm tra trùng lịch ở lần đầu)'
        : '';
  const yes = c.found.length ? 'Vẫn thêm' : 'Thêm';
  let other = '';
  const q = 'Thêm vào SGU Workspace?\n' + p.title + '\n' + label + again + info + info2 + past + warn;
  if (!(await addAsk(q, yes, 'Thôi', (v) => (other = v)))) return cancel(other);
  const st = addStep('Ghi vào SGU Workspace');
  const r = await sguRead('add_plan', { ...p, dates, end_min: end, priority, color: color[2] });
  if (r.error) {
    st.fail(r.error);
    late.say('Mình chưa thêm được: ' + r.error);
    return r;
  }
  st.done('Đã thêm');
  late.say(
    dates.length > 1
      ? 'Đã thêm “' + p.title + '” ' + dates.length + ' lần, ' + hhmm(p.start_min) + ' – ' + hhmm(end) + '.'
      : 'Đã thêm “' + p.title + '” lúc ' + label + '.',
  );
  return { ok: true };
}
