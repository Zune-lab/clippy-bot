/* Thêm việc vào kế hoạch ngày của SGU Workspace (bảng daily_plans). Luôn hỏi lại trước khi ghi. */
import { gag } from '../pet/gag';
import { dowOf, fold, iso, norm, parseWhen } from './vi';
import { late } from '../core/late';
import { addAsk, addChoice, addStep } from './panel';
import { sguRead } from './sgu';
import { hhmm } from './plan-find';
import { isSchedule } from './schedule';
import { isDonePlan } from './done-plan';
import { isEditPlan } from './edit-plan';

/* đúng 3 mức của SGU Workspace; màu lấy từ bảng màu của app lịch. Nhận câu gõ có dấu hoặc không dấu. */
const PRIORITY = { high: 'Quan trọng', normal: 'Bình thường', low: 'Không quan trọng lắm' };
const COLORS: [RegExp, string, string][] = [
  [/(?<![a-z])(?:xanh la|luc)(?![a-z])/, '🟢 Xanh lá', '#8FE3A8'],
  [/(?<![a-z])ngoc(?![a-z])/, '🩵 Xanh ngọc', '#3FC1A9'],
  [/(?<![a-z])xanh(?![a-z])/, '🔵 Xanh dương', '#6C9BFF'],
  [/(?<![a-z])hong(?![a-z])/, '🩷 Hồng', '#FF7A93'],
  [/(?<![a-z])cam(?![a-z])/, '🟠 Cam', '#FFAE63'],
  [/(?<![a-z])tim(?![a-z])/, '🟣 Tím', '#B18AF5'],
  [/(?<![a-z])vang(?![a-z])/, '🟡 Vàng', '#F5CC5C'],
  [/(?<![a-z])do(?![a-z])/, '🔴 Đỏ', '#E86C6C'],
];
const colorOf = (s = '') => COLORS.find(([re]) => re.test(fold(s)));
const priorityOf = (s = '') => {
  const t = fold(s);
  if (/khong quan trong|^thap$/.test(t)) return 'low';
  if (/binh thuong|^thuong$/.test(t)) return 'normal';
  return /quan trong|khan cap|^cao$|^gap$/.test(t) ? 'high' : undefined;
};

/* câu mở đầu: "thêm …", "tạo lịch …", "đặt …", "lên lịch …", "ghi lịch …", "add …" (có dấu hay không) */
export const isAddPlan = (q: string) => {
  const f = fold(q).trim();
  if (/hen gio|ghi chu|lenh|bao thuc|mat khau|ghi nho/.test(f)) return false;
  if (!/\d/.test(f) && /(?<![a-z])ten(?![a-z])/.test(f)) return false; // "thêm tên cho bot" (câu có giờ thì "Tên" là tên người)
  if (/^(?:them|add|len lich)\s/.test(f)) return true;
  // "nhắc mình 20h học bài", "mai 8h họp nhóm": có giờ rõ ràng và không phải câu hỏi
  if (
    /(?<![a-z0-9])\d{1,2}\s*(?:h|:|gio)/.test(f) &&
    !/(?<![a-z])(?:gi|nao|khong|may|ranh)(?![a-z])|\?|=/.test(f) &&
    /^(?:nhac (?:minh|toi)|(?:hom nay|nay|mai|ngay mai|ngay kia|thu\s*[2-7]|t[2-7]|cn|chu nhat)\s+(?:luc\s+)?\d)/.test(
      f,
    )
  )
    return true;
  // "tạo/đặt/ghi/lưu" phải đi với lịch/việc/kế hoạch..., hoặc nói thẳng ngày giờ ("đặt mai 7h họp"); "đặt bàn…", "tạo tài khoản…" không phải thêm lịch
  return (
    /^(?:tao|dat|ghi|luu)\s+(?:vao\s+)?(?:lich|viec|ke hoach|su kien|cuoc hen)(?![a-z])/.test(f) ||
    /^(?:tao|dat)\s+(?:nay|mai|kia|mot|thu\s*[2-7]|t[2-7]|cn|chu nhat|\d)/.test(f)
  );
};

/* câu báo khi parsePlan không đọc được: nói đúng chỗ sai (ngày, giờ, tên việc, kiểu lặp) */
export const problemText = (problem: string) =>
  ({
    repeat:
      'Mình chỉ lặp được “mỗi ngày”, “hằng tuần” hoặc theo thứ (mỗi thứ 2 4 6). Lặp theo tháng hay cách tuần thì bạn thêm từng lần nhé.',
    date: 'Ngày đó không có trên lịch (ví dụ 31/02). Bạn xem lại ngày nhé.',
    badtime: 'Giờ đó không hợp lệ. Bạn nói từ 0h đến 23h59, ví dụ 7h30 hoặc 19h.',
    time: 'Mình chưa thấy giờ. Ví dụ: thêm mai 7h thi lái xe.',
    title: 'Việc này tên gì? Ví dụ: thêm mai 7h thi lái xe.',
  })[problem] || 'Mình cần ngày, giờ hợp lệ và tên việc. Ví dụ: thêm mai 7h thi lái xe.';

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
  s = s.replace(/^\s*(?:nhắc|nhac)\s+(?:mình|minh|tôi|toi)\s+/iu, 'thêm ');
  // o = câu gốc (để giữ nguyên chữ hoa, dấu trong tên việc), n = bản bỏ dấu cùng độ dài để nhận dạng
  let o = ' ' + norm(s) + ' ';
  let n = fold(o);
  const put = (i: number, len: number, to: string) => {
    o = o.slice(0, i) + to + o.slice(i + len);
    n = n.slice(0, i) + to + n.slice(i + len);
  };
  const take = (re: RegExp) => {
    const m = n.match(re);
    if (m && m.index != null) put(m.index, m[0].length, ' ');
    return m;
  };
  const peek = (re: RegExp) => n.match(re);
  take(
    /^\s*(?:len lich|them|tao|dat|ghi|luu|add)(?:\s+(?:vao\s+)?(?:lich|viec|ke hoach|su kien|cuoc hen))?(?=\s)/,
  );
  for (const m of [...n.matchAll(/[();!?"]|(?<!\d),|,(?!\d)|(?<!\d)\.|\.(?!\d)/g)]) put(m.index!, 1, ' '); // giữ dấu phẩy thập phân: "1,5 tiếng"
  // buổi nói tách khỏi giờ ("tối mai 7h", "chiều nay"): nhớ để đổi giờ, bỏ khỏi tên việc
  const part =
    take(
      /(?<!\d\s*(?:gio|h|g|:)\s*(?:\d{2}\s*)?)(?<=\s)(sang|trua|chieu|toi|dem)\s+(?=(?:nay|mai|kia|thu|chu nhat|cn|t[2-7]|\d{1,2}\s*(?:gio|h|g|:|\/))(?![a-z]))/,
    )?.[1] || '';
  // mức và màu nói luôn trong câu: "quan trọng", "rất quan trọng", "màu đỏ"
  const priority =
    priorityOf(
      take(
        /(?<=\s)(?:rat |kha |cuc ky )?(khong quan trong(?: lam)?|binh thuong|quan trong|khan cap)(?=\s)/,
      )?.[0],
    ) || (/(?<=\s)gấp(?=\s)/iu.test(o) || /(?<=\s)gap(?=\s*$)/i.test(o) ? 'high' : undefined); // "gặp" (gặp khách) không phải "gấp"; gõ không dấu thì chỉ "gap" ở cuối câu mới là gấp
  const color = take(/(?<=\s)mau\s+(xanh la|xanh ngoc|xanh duong|xanh|hong|cam|tim|vang|do)(?=\s)/)?.[1];
  // lặp lại: "mỗi ngày", "mỗi thứ 2 4 6", "hằng tuần"; số tuần: "trong 8 tuần", "2 tháng"
  let repeat: Repeat | undefined;
  const wk = take(
    /(?<=\s)(?:moi|hang)\s+(?:tuan\s+)?(?:vao\s+)?((?:thu\s*[2-7]|thu\s+(?:hai|ba|tu|nam|sau|bay)|t[2-7]|chu nhat|cn)(?:\s*(?:,|va)?\s*(?:thu\s*|t)?(?:[2-7]|hai|ba|tu|nam|sau|bay|chu nhat|cn))*)(?=\s)/,
  );
  if (wk) {
    const days = [
      ...wk[1].matchAll(
        /(?<![a-z])t?([2-7])(?![0-9a-z])|(?<![a-z])(hai|ba|tu|nam|sau|bay|chu nhat|cn)(?![a-z])/g,
      ),
    ];
    repeat = { mode: 'weekly', weekdays: [...new Set(days.map((x) => (x[1] ? +x[1] - 1 : dowOf(x[2]))))] };
  } else if (take(/(?<=\s)(?:moi|hang)\s+ngay(?=\s)/)) repeat = { mode: 'daily', weekdays: [] };
  else if (take(/(?<=\s)(?:moi|hang)\s+tuan(?=\s)/)) repeat = { mode: 'weekly', weekdays: [] };
  const oddRepeat =
    !repeat &&
    !!peek(
      /(?<=\s)(?:moi|hang)\s+(?:thang|(?:\d+|hai|ba|bon)\s*(?:tuan|ngay|thang))(?=\s)|(?<=\s)cach\s+(?:ngay|tuan)(?=\s)/,
    );
  if (repeat) {
    const span = take(/(?<=\s)(?:trong\s+|suot\s+)?(\d{1,2})\s*(tuan|thang)(?=\s)/);
    if (span) repeat.weeks = Math.min(26, Math.round(+span[1] * (span[2] === 'tuan' ? 1 : 4.35)));
  }
  // thời lượng: "trong 2 tiếng", "90 phút"; hoặc giờ kết thúc: "7h-9h", "7h đến 9h30"
  const lead = '(?:(?:trong|keo dai|khoang|mat)\\s+)'; // "kéo dài 3 tiếng", "khoảng 2 tiếng", "mất 45 phút": bỏ khỏi tên việc
  const durText = (take(
    new RegExp(
      '(?<=\\s)' +
        lead +
        '?\\d+(?:[.,]\\d+)?\\s*(?:tieng(?:\\s*ruoi)?(?:\\s*\\d{1,2}\\s*(?:phut|p)?)?|phut)(?=\\s)',
    ),
  ) ||
    take(new RegExp('(?<=\\s)' + lead + '?nua\\s+(?:tieng|gio)(?=\\s)')) ||
    take(new RegExp('(?<=\\s)' + lead + '\\d+(?:[.,]\\d+)?\\s*gio(?=\\s)')))?.[0];
  const dur = durationOf(durText);
  // "trong 4h30p", "trong 4-30"; "4h30p" không có "trong" chỉ là thời lượng khi câu đã có giờ bắt đầu khác
  let short = take(/(?<=\s)trong\s+\d{1,2}\s*(?:h(?:\s*\d{1,2}\s*p?)?|[-:]\s*\d{1,2}\s*p?)(?=\s)/)?.[0];
  if (!short && (n.match(/(?<=\s)\d{1,2}\s*(?:gio|h|g|:)/g) || []).length > 1)
    short = take(/(?<=\s)\d{1,2}\s*h\s*\d{1,2}\s*p(?=\s)(?!.*\d\s*h\s*\d{1,2}\s*p\s)/)?.[0];
  const range = take(
    /(?<=\s)(?:tu\s+)?(\d{1,2})\s*(?:gio|h|g|:)\s*(\d{2})?\s*(?:-|–|den|toi)\s*(\d{1,2})\s*(?:gio|h|g|:)\s*(\d{2})?(\s*(?:sang|chieu|toi|dem))?(?=\s)/,
  );
  if (range) {
    const add = ' ' + range[1] + 'h' + (range[2] || '') + (range[5] || '') + ' '; // để đoạn dưới đọc giờ bắt đầu
    o += add;
    n += add;
  }
  const tm = take(
    /(?<=\s)(\d{1,2})\s*(?:(?:gio|h|g|:)\s*(?:(\d{2})|(ruoi))?|(ruoi))(?:\s*(?:p|phut)(?![a-z]))?(\s*(?:sang|trua|chieu|toi|dem)(?![a-z]))?(?=\s)/,
  );
  const when = (tm && (tm[3] || tm[4]) ? 30 : 0) + (tm && tm[2] ? +tm[2] : 0);
  const mins = tm ? when : 0;
  const period = ((tm && tm[5]) || part).trim();
  let h = tm ? +tm[1] : -1;
  let midnight = false;
  if (h >= 0 && h < 12) {
    if (/chieu|toi/.test(period) || (period === 'trua' && h < 5) || (period === 'dem' && h >= 6)) h += 12;
  } else if (h === 12 && period === 'dem') {
    h = 0;
    midnight = true; // "12h đêm nay" là 0h của ngày hôm sau
  }
  const start_min = h >= 0 && h < 24 && mins < 60 ? h * 60 + mins : null;
  take(/(?<=\s)ngay(?=\s+\d{1,2}[/-]\d)/); // "ngày 22/12": chữ "ngày" không phải tên việc
  const w = parseWhen(take, now, repeat || start_min == null ? undefined : start_min);
  take(/(?<=\s)(?:vao|luc)(?=\s)/);
  if (midnight && start_min === 0 && !w.bad)
    w.d = new Date(w.d.getFullYear(), w.d.getMonth(), w.d.getDate() + 1);
  const ok = start_min != null && !w.bad;
  let end_min: number | undefined;
  if (range && ok) {
    end_min = +range[3] * 60 + +(range[4] || 0);
    if (end_min <= start_min! && end_min + 720 <= 1440) end_min += 720; // "7h tối đến 9h"
    if (end_min <= start_min! || end_min > 1440) end_min = undefined;
  } else if ((dur || short) && ok) end_min = Math.min(start_min! + (dur || durationOf(short)), 1440);
  const day = w.d.getDay() === 0 ? 7 : w.d.getDay();
  const title = o.replace(/\s+/g, ' ').trim().slice(0, 120);
  // lý do không thêm được, để báo đúng chỗ sai thay vì một câu chung
  const problem = oddRepeat
    ? 'repeat'
    : w.bad
      ? 'date'
      : start_min == null
        ? tm
          ? 'badtime'
          : 'time'
        : !title
          ? 'title'
          : undefined;
  return {
    problem,
    date: iso(w.d),
    start_min: ok ? start_min : null,
    end_min,
    priority,
    color,
    repeat:
      repeat && repeat.mode === 'weekly' && !repeat.weekdays.length
        ? { ...repeat, weekdays: [day] } // "hằng tuần": đúng thứ của ngày bắt đầu
        : repeat,
    title,
  };
}

/* "2 tiếng", "4 tiếng 30p", "1h30", "1,5 tiếng", "1 tiếng rưỡi", "45 phút", "4-30" -> số phút; không đọc được thì 0 */
export function durationOf(s = '') {
  const t = fold(s).replace(/^\s*(?:trong|keo dai|khoang|mat)\s+/, '');
  if (/^\s*nua\s+(?:tieng|gio)\s*$/.test(t)) return 30;
  const pair = t.match(/^\s*(\d{1,2})\s*[-:]\s*([0-5]?\d)\s*p?\s*$/); // "4-30", "4:30"
  if (pair) return +pair[1] * 60 + +pair[2];
  const h = t.match(/(\d+(?:[.,]\d+)?)\s*(?:tieng|gio|h(?![a-z])|g(?![a-z]))(\s*ruoi)?(?:\s*(\d{1,2}))?/);
  if (h) return Math.round((+h[1].replace(',', '.') + (h[2] ? 0.5 : 0)) * 60) + +(h[3] || 0);
  const m = t.match(/(\d+)\s*(?:phut|p)/);
  if (m) return +m[1];
  const x = t.match(/^\s*(\d+(?:[.,]\d+)?)\s*$/); // gõ trơn
  if (!x) return 0;
  const v = +x[1].replace(',', '.');
  return v >= 10 ? Math.round(v) : Math.round(v * 60); // gõ trơn: 3 = 3 tiếng, còn 30 hay 90 là phút
}

/* câu trả lời cho "kéo dài bao lâu?": thời lượng, hoặc giờ kết thúc "đến 10h" (không phải 10 tiếng) */
export function answerMinutes(a: string, start: number) {
  const t = fold(a).trim();
  const to = t.match(/^(?:den|toi)\s*(\d{1,2})\s*(?:gio|h|g|:)?\s*([0-5]\d)?/);
  if (to) {
    let end = +to[1] * 60 + +(to[2] || 0);
    if (end === 0) end = 1440; // "đến 0h" = hết ngày
    if (end <= start) end += 720; // bắt đầu 19h, "đến 9h" là 21h
    return end > start && end <= 1440 ? end - start : 0;
  }
  return /^nua (tieng|gio)$/.test(t) ? 30 : durationOf(t);
}

/* lịch học và việc đã có đè lên khoảng [from, to); chạm mép (hết 9h, bắt đầu 9h) không tính là trùng */
export async function clashes(date: string, from: number, to: number, skipId?: string) {
  const found: string[] = [];
  const add = (a: number, b: number, name: string) => {
    if (a < to && b > from) found.push(name + ' (' + hhmm(a) + ' – ' + hhmm(b) + ')');
  };
  const [days, plans, exams] = await Promise.all([
    sguRead('timetable', { date, days: 1 }),
    sguRead('query', { table: 'daily_plans', filters: { plan_date: date } }),
    sguRead('exams', {}),
  ]);
  for (const c of (Array.isArray(days) && days[0]?.classes) || []) {
    const m = [...String(c.time).matchAll(/(\d{1,2})[:h](\d{2})/g)].map((x) => +x[1] * 60 + +x[2]);
    if (m.length > 1) add(m[0], m[m.length - 1], c.name);
  }
  if (Array.isArray(plans))
    for (const p of plans) if (!skipId || p.id !== skipId) add(p.start_min, p.end_min, p.title);
  if (Array.isArray(exams))
    for (const x of exams)
      if (String(x.date).slice(0, 10) === date)
        found.push('Thi ' + x.subject + (x.time ? ' lúc ' + x.time : ''));
  return { found, failed: !Array.isArray(days) || !Array.isArray(plans) || !Array.isArray(exams) };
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
    if (
      isAddPlan(s.toLowerCase()) ||
      isDonePlan(s) ||
      isEditPlan(s.toLowerCase()) ||
      isSchedule(s.toLowerCase())
    ) {
      late.say('Mình bỏ việc đang thêm dở, làm câu mới nhé.');
      return late.local(s);
    }
    gag('nope');
    return { ok: false, reason: 'người dùng không chọn hoặc không đồng ý' };
  };
  // không đặt lịch vào ngày đã qua (hôm nay thì được, kể cả giờ đã qua)
  if (p.date < iso(new Date())) {
    late.say(
      'Ngày ' +
        p.date.slice(8) +
        '/' +
        p.date.slice(5, 7) +
        ' đã qua rồi nên mình không thêm. Bạn chọn ngày khác nhé.',
    );
    return { ok: false, reason: 'ngày đã qua' };
  }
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
    const nowD = new Date();
    // "mỗi ngày 6h" nói lúc 14h: lần hôm nay đã qua, bắt đầu từ lần sau
    if (dates.length > 1 && dates[0] === iso(nowD) && p.start_min <= nowD.getHours() * 60 + nowD.getMinutes())
      dates = dates.slice(1);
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
