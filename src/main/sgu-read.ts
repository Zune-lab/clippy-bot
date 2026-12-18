// Bot đọc dữ liệu của SGU Workspace (chỉ đọc). Chạy ở main process vì mật khẩu và phiên đăng nhập nằm ở đây.
import { exams, timetable } from './sgu-read-core';
import { sguAddPlan, sguGet } from './sgu-sync';

const TABLES = ['subjects', 'subject_details', 'exams', 'daily_plans', 'user_settings']; // không có bảng push/token
const COL = /^[a-z_]+$/;
const iso = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
const dateOk = (s: unknown) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);

export async function sguRead(op: string, a: any = {}): Promise<unknown> {
  try {
    const now = new Date();
    if (op === 'timetable') {
      const [subjects, st] = await Promise.all([
        sguGet(
          '/rest/v1/subjects?select=name,course_code,day,time_slot,exact_time,room,lecturer,weeks&limit=500',
        ),
        sguGet('/rest/v1/user_settings?select=semester_start_date&limit=1'),
      ]);
      const date = dateOk(a.date) ? a.date : iso(now);
      return timetable(subjects, st[0]?.semester_start_date ?? null, date, Number(a.days) || 1, now);
    }
    if (op === 'exams') {
      const rows = await sguGet(
        '/rest/v1/exams?select=subject_name,course_code,exam_date,exam_time,room&limit=500',
      );
      return exams(rows, iso(now), a.upcoming_only !== false);
    }
    if (op === 'tasks') {
      const [rows, subs] = await Promise.all([
        sguGet('/rest/v1/subject_details?select=content,type,status,priority,due_date,subject_id&limit=500'),
        sguGet('/rest/v1/subjects?select=id,name&limit=500'),
      ]);
      const name = new Map(subs.map((s: any) => [s.id, s.name]));
      const status = a.status || 'upcoming'; // upcoming | done | all
      return rows
        .filter((r: any) => r.status !== 'deleted' && (status === 'all' || r.status === status))
        .filter((r: any) => !a.type || a.type === 'all' || r.type === a.type)
        .filter((r: any) => !dateOk(a.until) || !r.due_date || r.due_date <= a.until)
        .sort((x: any, y: any) => String(x.due_date || '9999').localeCompare(String(y.due_date || '9999')))
        .map((r: any) => ({
          type: r.type,
          content: r.content,
          subject: name.get(r.subject_id),
          due: r.due_date || undefined,
          priority: r.priority,
          status: r.status,
        }));
    }
    if (op === 'query') {
      if (!TABLES.includes(a.table)) return { error: 'Bảng không được phép. Chỉ đọc: ' + TABLES.join(', ') };
      const cols = String(a.select || '*');
      if (cols !== '*' && !cols.split(',').every((c) => COL.test(c))) return { error: 'select không hợp lệ' };
      let q = `/rest/v1/${a.table}?select=${cols}&limit=${Math.min(Math.max(+a.limit || 100, 1), 300)}`;
      for (const [k, v] of Object.entries(a.filters || {})) {
        if (!COL.test(k)) return { error: 'tên cột lọc không hợp lệ: ' + k };
        q += `&${k}=eq.${encodeURIComponent(String(v))}`;
      }
      // khoảng ngày: between = { cột: [từ, đến] }
      for (const [k, v] of Object.entries(a.between || {}) as [string, string[]][]) {
        if (!COL.test(k) || !Array.isArray(v) || !dateOk(v[0]) || !dateOk(v[1]))
          return { error: 'khoảng lọc không hợp lệ' };
        q += `&${k}=gte.${v[0]}&${k}=lte.${v[1]}`;
      }
      if (a.order && COL.test(String(a.order))) q += '&order=' + a.order;
      return await sguGet(q);
    }
    if (op === 'add_plan') {
      const title = String(a.title || '')
        .trim()
        .slice(0, 120);
      const from = Number(a.start_min),
        to = Number(a.end_min);
      if (!title || !dateOk(a.date) || !Number.isInteger(from) || !Number.isInteger(to))
        return { error: 'thiếu tên, ngày hoặc giờ' };
      if (from < 0 || to <= from || to > 1440) return { error: 'giờ không hợp lệ' };
      const priority = ['high', 'normal', 'low'].includes(a.priority) ? a.priority : 'normal';
      const color = /^#[0-9a-f]{6}$/i.test(a.color) ? a.color : '#6C9BFF';
      // việc lặp: mỗi ngày một dòng, cùng series_id (như app lịch); tối đa 200 dòng
      const dates: string[] = Array.isArray(a.dates) && a.dates.length ? a.dates.slice(0, 200) : [a.date];
      if (!dates.every(dateOk)) return { error: 'có ngày lặp không hợp lệ' };
      const t = new Date();
      const today =
        t.getFullYear() +
        '-' +
        String(t.getMonth() + 1).padStart(2, '0') +
        '-' +
        String(t.getDate()).padStart(2, '0');
      if (dates.some((x: string) => x < today)) return { error: 'không thêm lịch vào ngày đã qua' };
      await sguAddPlan(
        dates.map((plan_date) => ({ plan_date, title, start_min: from, end_min: to, priority, color })),
        dates.length > 1,
      );
      return { ok: true };
    }
    return { error: 'op không hợp lệ' };
  } catch (e) {
    return { error: (e as Error).message };
  }
}
