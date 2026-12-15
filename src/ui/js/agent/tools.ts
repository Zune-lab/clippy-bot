/* Công cụ cho AI gọi (TOOLS) và hàm chạy công cụ */
import { day0, fmt, hm, ls, p2, uid } from '../core/util';
import { chat, save, store } from '../core/state';
import { pushCal, render } from '../calendar/panel';
import { addAsk, addCard, addChoice } from './panel';
import { addEv, brief, freeSlots, near } from './core';
import { switchChar } from '../commands/avatar';
import { sguRead } from './sgu';
/* ---- Claude agent with tools ---- */
const STR = { type: 'string' },
  STT = { type: 'string', description: 'Giờ địa phương, định dạng YYYY-MM-DDTHH:MM' },
  RPT = { type: 'string', enum: ['none', 'daily', 'weekly'], description: 'Lặp lại: none, daily, weekly' };
export const TOOLS = [
  {
    name: 'sgu_timetable',
    description:
      'Đọc thời khóa biểu thật từ app lịch của người dùng (SGU Workspace): các môn học theo ngày, giờ, phòng, giảng viên. Dùng cho "mai có môn gì", "thứ 5 học gì", "tuần này học gì". Đã tính đúng tuần học trong kỳ.',
    input_schema: {
      type: 'object',
      properties: {
        date: { type: 'string', description: 'Ngày bắt đầu YYYY-MM-DD, mặc định hôm nay' },
        days: { type: 'integer', description: 'Số ngày muốn xem liên tiếp từ date (1-14), mặc định 1' },
      },
    },
  },
  {
    name: 'sgu_exams',
    description:
      'Đọc lịch thi từ app lịch của người dùng: môn, ngày, giờ, phòng. Mặc định chỉ các kỳ thi chưa tới.',
    input_schema: { type: 'object', properties: { upcoming_only: { type: 'boolean' } } },
  },
  {
    name: 'sgu_tasks',
    description:
      'Đọc công việc và ghi chú theo môn học trong app lịch của người dùng (bài tập, deadline, ghi chú môn): nội dung, môn, hạn, mức ưu tiên.',
    input_schema: {
      type: 'object',
      properties: {
        status: {
          type: 'string',
          enum: ['upcoming', 'done', 'all'],
          description: 'Mặc định upcoming (chưa xong)',
        },
        type: { type: 'string', enum: ['task', 'note', 'all'] },
        until: { type: 'string', description: 'Chỉ lấy việc có hạn tới ngày này, YYYY-MM-DD' },
      },
    },
  },
  {
    name: 'sgu_query',
    description:
      'Đọc bảng dữ liệu bất kỳ của app lịch khi các công cụ sgu_ khác không đủ. Chỉ đọc. Bảng: subjects (môn: name, course_code, day, time_slot, exact_time, room, lecturer, weeks), subject_details, exams, daily_plans (kế hoạch ngày: plan_date, title, start_min, end_min, is_done), user_settings.',
    input_schema: {
      type: 'object',
      properties: {
        table: {
          type: 'string',
          enum: ['subjects', 'subject_details', 'exams', 'daily_plans', 'user_settings'],
        },
        select: { type: 'string', description: 'Các cột cách nhau bằng dấu phẩy, mặc định *' },
        filters: { type: 'object', description: 'Lọc bằng: {"cột": "giá trị"}' },
        order: { type: 'string' },
        limit: { type: 'integer' },
      },
      required: ['table'],
    },
  },
  {
    name: 'create_event',
    description: 'Tạo một việc hoặc lịch hẹn mới. Trả về các việc bị trùng giờ (conflicts) nếu có.',
    input_schema: {
      type: 'object',
      properties: {
        title: STR,
        start: STT,
        duration_minutes: { type: 'integer', description: 'Kéo dài bao nhiêu phút, mặc định 60' },
        remind_minutes: { type: 'integer', description: 'Nhắc trước bao nhiêu phút, mặc định 10' },
        repeat: RPT,
      },
      required: ['title', 'start'],
    },
  },
  {
    name: 'list_events',
    description: 'Liệt kê việc, có thể lọc theo khoảng ngày.',
    input_schema: {
      type: 'object',
      properties: {
        from: { type: 'string', description: 'YYYY-MM-DD' },
        to: { type: 'string', description: 'YYYY-MM-DD' },
      },
    },
  },
  {
    name: 'update_event',
    description: 'Sửa một việc đã có: đổi giờ, đổi tên, đổi nhắc trước hoặc lặp lại.',
    input_schema: {
      type: 'object',
      properties: {
        id: STR,
        title: STR,
        start: STT,
        duration_minutes: { type: 'integer' },
        remind_minutes: { type: 'integer' },
        repeat: RPT,
      },
      required: ['id'],
    },
  },
  {
    name: 'delete_event',
    description: 'Xóa một việc. Người dùng sẽ được hỏi xác nhận trước.',
    input_schema: { type: 'object', properties: { id: STR }, required: ['id'] },
  },
  {
    name: 'find_free_time',
    description: 'Tìm các khoảng rảnh (từ 1 giờ trở lên, 08:00-22:00) trong một ngày.',
    input_schema: {
      type: 'object',
      properties: { date: { type: 'string', description: 'YYYY-MM-DD' } },
      required: ['date'],
    },
  },
  {
    name: 'remember',
    description:
      'Ghi nhớ lâu dài một điều hữu ích về người dùng (môn học, thói quen). Không ghi thông tin nhạy cảm.',
    input_schema: { type: 'object', properties: { fact: STR }, required: ['fact'] },
  },
  {
    name: 'forget',
    description: 'Quên một điều đã ghi nhớ (khớp một phần nội dung).',
    input_schema: { type: 'object', properties: { fact: STR }, required: ['fact'] },
  },
  {
    name: 'create_events',
    description:
      'Tạo nhiều việc cùng lúc (tối đa 30), ví dụ thời khóa biểu, kế hoạch ôn thi, một loạt buổi học. Trả về danh sách việc đã tạo kèm conflicts nếu có.',
    input_schema: {
      type: 'object',
      properties: {
        events: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              title: STR,
              start: STT,
              duration_minutes: { type: 'integer' },
              remind_minutes: { type: 'integer' },
              repeat: RPT,
            },
            required: ['title', 'start'],
          },
        },
      },
      required: ['events'],
    },
  },
  {
    name: 'ask_user',
    description:
      'Hỏi người dùng một câu ngắn với 2-4 lựa chọn bấm nhanh khi thiếu thông tin quan trọng. Người dùng cũng có thể gõ câu trả lời khác. Trả về câu trả lời.',
    input_schema: {
      type: 'object',
      properties: { question: STR, options: { type: 'array', items: STR, description: '2-4 lựa chọn ngắn' } },
      required: ['question', 'options'],
    },
  },
  {
    name: 'open_target',
    description:
      'Mở một trang web hoặc ứng dụng có sẵn trong danh sách cho phép (youtube, google, gmail, facebook, github, drive; notepad, calc, paint, explorer) hoặc tìm kiếm: search:google:<từ khóa>, search:youtube:<từ khóa>. Không mở được thứ khác.',
    input_schema: { type: 'object', properties: { what: STR }, required: ['what'] },
  },
  {
    name: 'set_timer',
    description:
      'Hẹn giờ đếm ngược: nhắc người dùng sau N phút (1-1440). Dùng cho "nhắc mình sau 20 phút", "hẹn giờ 5 phút".',
    input_schema: {
      type: 'object',
      properties: { minutes: { type: 'integer' }, label: STR },
      required: ['minutes'],
    },
  },
  {
    name: 'take_note',
    description:
      'Ghi một ghi chú nhanh cho người dùng (khác remember: ghi chú là nội dung người dùng muốn lưu lại).',
    input_schema: { type: 'object', properties: { text: STR }, required: ['text'] },
  },
  {
    name: 'list_notes',
    description: 'Xem các ghi chú đã lưu, có thể lọc theo từ khóa.',
    input_schema: { type: 'object', properties: { keyword: STR } },
  },
  {
    name: 'delete_note',
    description: 'Xóa ghi chú theo id (lấy id từ list_notes). Chỉ xóa khi người dùng yêu cầu rõ.',
    input_schema: { type: 'object', properties: { id: STR }, required: ['id'] },
  },
  {
    name: 'switch_character',
    description:
      'Đổi nhân vật (avatar) của bot sang nhân vật khác theo tên, ví dụ Zune, Mochi, Ultron. Trả về danh sách tên nếu không tìm thấy.',
    input_schema: { type: 'object', properties: { name: STR }, required: ['name'] },
  },
];
export const TL = {
  sgu_timetable: 'Đọc thời khóa biểu',
  sgu_exams: 'Đọc lịch thi',
  sgu_tasks: 'Đọc công việc môn học',
  sgu_query: 'Đọc dữ liệu lịch',
  open_target: 'Mở',
  set_timer: 'Hẹn giờ',
  take_note: 'Ghi chú',
  list_notes: 'Xem ghi chú',
  delete_note: 'Xóa ghi chú',
  switch_character: 'Đổi nhân vật',
  create_events: 'Tạo nhiều việc',
  ask_user: 'Hỏi lại bạn',
  create_event: 'Tạo việc',
  list_events: 'Xem lịch',
  update_event: 'Sửa việc',
  delete_event: 'Xóa việc',
  find_free_time: 'Tìm giờ rảnh',
  remember: 'Ghi nhớ',
  forget: 'Quên',
};
export const isoLocal = () => {
  const d = new Date();
  return (
    d.getFullYear() +
    '-' +
    p2(d.getMonth() + 1) +
    '-' +
    p2(d.getDate()) +
    'T' +
    p2(d.getHours()) +
    ':' +
    p2(d.getMinutes())
  );
};
const D = (s, end) => {
  if (!s) return end ? Infinity : -Infinity;
  const d = new Date(String(s).length === 10 ? s + (end ? 'T23:59' : 'T00:00') : s);
  return isNaN(+d) ? (end ? Infinity : -Infinity) : d.getTime();
};
export async function runTool(n, a) {
  if (n === 'sgu_timetable') return sguRead('timetable', a);
  if (n === 'sgu_exams') return sguRead('exams', a);
  if (n === 'sgu_tasks') return sguRead('tasks', a);
  if (n === 'sgu_query') return sguRead('query', a);
  if (n === 'create_event') {
    const ts = new Date(a.start).getTime();
    if (isNaN(ts)) return { error: 'start không hợp lệ, cần YYYY-MM-DDTHH:MM' };
    const e = addEv({
      title: String(a.title || 'Sự kiện'),
      ts,
      remind: a.remind_minutes,
      dur: a.duration_minutes,
      repeat: a.repeat && a.repeat !== 'none' ? a.repeat : undefined,
    });
    return { ok: true, ...brief(e), conflicts: near(ts, e.id) };
  }
  if (n === 'list_events') {
    const f = D(a.from, 0),
      t = D(a.to, 1);
    return store.evs.filter((e) => e.ts >= f && e.ts <= t && (a.from || e.ts > Date.now() - 36e5)).map(brief);
  }
  if (n === 'find_free_time') {
    const off = Math.round((D(a.date, 0) - day0(Date.now())) / 864e5);
    if (isNaN(off)) return { error: 'date không hợp lệ' };
    return { free: freeSlots(off).map(([p, q]) => hm(p) + '-' + hm(q)) };
  }
  if (n === 'remember') {
    const f = String(a.fact || '').slice(0, 160);
    if (f && !store.facts.includes(f)) {
      store.facts.push(f);
      store.facts = store.facts.slice(-40);
      ls.set('clippy-facts', store.facts);
    }
    return { ok: true };
  }
  if (n === 'forget') {
    const k = String(a.fact || '');
    store.facts = store.facts.filter((f) => !f.includes(k));
    ls.set('clippy-facts', store.facts);
    return { ok: true };
  }
  if (n === 'create_events') {
    const out = [];
    for (const o of (a.events || []).slice(0, 30)) {
      const ts = new Date(o.start).getTime();
      if (isNaN(ts)) {
        out.push({ title: o.title, error: 'start không hợp lệ' });
        continue;
      }
      const e = addEv({
        title: String(o.title || 'Sự kiện'),
        ts,
        remind: o.remind_minutes,
        dur: o.duration_minutes,
        repeat: o.repeat && o.repeat !== 'none' ? o.repeat : undefined,
      });
      out.push({ ...brief(e), conflicts: near(ts, e.id) });
    }
    return { ok: true, created: out };
  }
  if (n === 'open_target') {
    const w = String(a.what || '')
      .trim()
      .slice(0, 220);
    if (!w) return { error: 'thiếu what' };
    window.dispatchEvent(new CustomEvent('clippy-open', { detail: w }));
    return { ok: true, note: 'Đã gửi lệnh mở; nếu không có trong danh sách cho phép thì sẽ không mở.' };
  }
  if (n === 'set_timer') {
    const m = Math.round(Number(a.minutes));
    if (!(m >= 1 && m <= 1440)) return { error: 'minutes phải từ 1 đến 1440' };
    const e = addEv({
      title: String(a.label || 'Hẹn giờ ' + m + ' phút').slice(0, 80),
      ts: Date.now() + m * 6e4,
      remind: 0,
    });
    return { ok: true, ...brief(e) };
  }
  if (n === 'take_note') {
    const t = String(a.text || '')
      .trim()
      .slice(0, 500);
    if (!t) return { error: 'ghi chú trống' };
    const note = { id: uid(), text: t, ts: Date.now() };
    store.notes.push(note);
    store.notes = store.notes.slice(-100);
    ls.set('clippy-notes', store.notes);
    return { ok: true, id: note.id };
  }
  if (n === 'list_notes') {
    const k = String(a.keyword || '').toLowerCase();
    return store.notes
      .filter((x) => !k || x.text.toLowerCase().includes(k))
      .slice(-30)
      .map((x) => ({ id: x.id, text: x.text, when: fmt(x.ts) }));
  }
  if (n === 'delete_note') {
    const i = store.notes.findIndex((x) => x.id === a.id);
    if (i < 0) return { error: 'không tìm thấy id' };
    store.notes.splice(i, 1);
    ls.set('clippy-notes', store.notes);
    return { ok: true };
  }
  if (n === 'switch_character') {
    const r = switchChar(String(a.name || ''));
    return r.ok ? { ok: true, now: r.name } : { error: 'không có nhân vật đó', available: r.all };
  }
  if (n === 'ask_user') {
    const r = await addChoice(
      String(a.question || 'Bạn chọn gì?'),
      (Array.isArray(a.options) ? a.options : []).map(String).slice(0, 4),
    );
    return r == null ? { ok: false, reason: 'người dùng chưa trả lời' } : { answer: r };
  }
  const e = store.evs.find((v) => v.id === a.id);
  if (!e) return { error: 'không tìm thấy id' };
  if (n === 'update_event') {
    if (a.start) {
      const ts = new Date(a.start).getTime();
      if (isNaN(ts)) return { error: 'start không hợp lệ' };
      e.ts = ts;
      e.done = 0;
    }
    if (a.title) e.title = String(a.title);
    if (a.duration_minutes >= 1) e.dur = Math.min(1440, Math.round(a.duration_minutes));
    if (a.remind_minutes != null) {
      e.remind = a.remind_minutes;
      e.done = 0;
    }
    if (a.repeat) e.repeat = a.repeat === 'none' ? undefined : a.repeat;
    store.evs.sort((p, q) => p.ts - q.ts);
    save();
    chat.fresh = e;
    pushCal();
    return { ok: true, ...brief(e), conflicts: near(e.ts, e.id) };
  }
  if (n === 'delete_event') {
    addCard(e);
    if (!(await addAsk('Xóa “' + e.title + '”?', 'Xóa', 'Giữ lại')))
      return { ok: false, reason: 'người dùng không đồng ý' };
    store.evs.splice(store.evs.indexOf(e), 1);
    save();
    render();
    return { ok: true };
  }
  return { error: 'công cụ lạ' };
}
