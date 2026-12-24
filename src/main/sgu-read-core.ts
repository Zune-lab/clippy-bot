// Đọc thời khóa biểu và lịch thi của SGU Workspace thành dạng AI dễ trả lời. Hàm thuần, không đụng mạng.
// Quy ước của app lịch: day 2..7 = Thứ 2..Thứ 7, 8 = Chủ Nhật; weeks là chuỗi, mỗi ký tự một tuần ('-' hoặc ' ' = nghỉ).
const PERIODS: Record<number, [string, string]> = {
  1: ['07:00', '07:50'], 2: ['07:50', '08:40'], 3: ['09:00', '09:50'], 4: ['09:50', '10:40'],
  5: ['10:40', '11:30'], 6: ['13:00', '13:50'], 7: ['13:50', '14:40'], 8: ['15:00', '15:50'],
  9: ['15:50', '16:40'], 10: ['16:40', '17:30'], 11: ['17:40', '18:30'], 12: ['18:30', '19:20'],
  13: ['19:20', '20:10'], 14: ['20:10', '21:00'],
}; // prettier-ignore

export interface Subject {
  name: string;
  course_code?: string;
  day: number;
  time_slot?: string;
  exact_time?: string;
  room?: string;
  lecturer?: string;
  weeks?: string;
}
export interface Exam {
  subject_name: string;
  course_code?: string;
  exam_date?: string;
  exam_time?: string;
  room?: string;
}

const p2 = (n: number) => String(n).padStart(2, '0');
const iso = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const localDate = (s: string) => {
  const [y, m, d] = s.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
};
const dayNum = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5;
const hmToMin = (s: string) => {
  const m = s.match(/(\d{1,2})[:h.g](\d{2})/);
  return m ? +m[1] * 60 + +m[2] : null;
};
const dayName = (code: number) => (code === 8 ? 'Chủ Nhật' : 'Thứ ' + code);

function weekActive(weeks: string | undefined, i: number): boolean {
  if (!weeks || !String(weeks).trim()) return true;
  if (i < 0 || i >= weeks.length) return false;
  const c = weeks.charAt(i);
  return c !== '-' && c !== ' ';
}

function when(s: Subject): { time: string; start: number | null; periods: string } {
  const m = (s.time_slot || '').match(/Tiết\s*(\d+)(?:\s*-\s*(\d+))?/i);
  const a = m ? PERIODS[+m[1]] : undefined;
  const b = m ? PERIODS[+(m[2] || m[1])] : undefined;
  const periods = m ? 'Tiết ' + m[1] + (m[2] ? '-' + m[2] : '') : '';
  const exact = (s.exact_time || '').replace(/\s*->\s*/, ' – ').trim();
  if (exact) return { time: exact, start: hmToMin(exact), periods };
  if (a && b) return { time: a[0] + ' – ' + b[1], start: hmToMin(a[0]), periods };
  return { time: s.time_slot || '', start: null, periods };
}

export function timetable(
  subjects: Subject[],
  semesterStart: string | null,
  date: string,
  days: number,
  today: Date,
) {
  const first = localDate(date);
  const monday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - ((today.getDay() + 6) % 7),
  );
  const start = semesterStart ? localDate(semesterStart) : monday;
  const out = [];
  for (let k = 0; k < Math.min(Math.max(days, 1), 14); k++) {
    const d = new Date(first.getFullYear(), first.getMonth(), first.getDate() + k);
    const diff = dayNum(d) - dayNum(start);
    const weekIdx = diff >= 0 ? Math.floor(diff / 7) : -1;
    const code = ((d.getDay() + 6) % 7) + 2;
    const classes = subjects
      .filter((s) => s.day === code && weekActive(s.weeks, weekIdx))
      .map((s) => ({ s, w: when(s) }))
      .sort((x, y) => (x.w.start ?? 9999) - (y.w.start ?? 9999))
      .map(({ s, w }) => ({
        name: s.name,
        course_code: s.course_code || undefined,
        time: w.time,
        periods: w.periods || undefined,
        room: s.room || undefined,
        lecturer: s.lecturer || undefined,
      }));
    out.push({ date: iso(d), weekday: dayName(code), semester_week: weekIdx + 1, classes });
  }
  return out;
}

// "25/12/2026", "25-12-26" hoặc "2026-12-25" -> YYYY-MM-DD
export function examIso(s?: string): string | null {
  const p = String(s || '')
    .trim()
    .split(/[-/]/);
  if (p.length !== 3) return null;
  let [d, m, y] = p.map(Number);
  if (p[0].length === 4) [y, m, d] = [d, m, y];
  if (y < 100) y += 2000;
  if (!d || !m || !y || m > 12 || d > 31) return null;
  return `${y}-${p2(m)}-${p2(d)}`;
}

export function exams(rows: Exam[], todayIso: string, upcomingOnly: boolean) {
  return rows
    .map((r) => ({ ...r, iso: examIso(r.exam_date) }))
    .filter((r) => !upcomingOnly || !r.iso || r.iso >= todayIso)
    .sort((a, b) => (a.iso || '9999').localeCompare(b.iso || '9999'))
    .map((r) => ({
      subject: r.subject_name,
      course_code: r.course_code || undefined,
      date: r.iso || r.exam_date,
      time: r.exam_time || undefined,
      room: r.room || undefined,
    }));
}

// Danh sách ngày lặp -> 1 dòng plan_series của app lịch (T2=1 ... CN=7; ngày khớp luật mà không có trong danh sách thì bỏ qua)
export function toSeries(dates: string[]) {
  const sorted = [...dates].sort();
  const isoDow = (d: Date) => ((d.getDay() + 6) % 7) + 1;
  const dows = [...new Set(sorted.map((s) => isoDow(localDate(s))))].sort();
  const start_date = sorted[0],
    end_date = sorted[sorted.length - 1];
  const skip_dates: string[] = [];
  for (const d = localDate(start_date); iso(d) < end_date; d.setDate(d.getDate() + 1))
    if (dows.includes(isoDow(d)) && !sorted.includes(iso(d))) skip_dates.push(iso(d));
  const repeat_rule = dows.length === 7 ? 'daily' : 'weekly:' + dows.join(',');
  return { start_date, end_date, repeat_rule, skip_dates };
}

// Khoảng ngày cần "bung" việc lặp cho planner_plans(), suy từ bộ lọc plan_date
export function planRange(filters: any = {}, between: any = {}) {
  const [from, to] = between.plan_date || [filters.plan_date, filters.plan_date];
  return from && to ? { p_from: String(from), p_to: String(to) } : {};
}
