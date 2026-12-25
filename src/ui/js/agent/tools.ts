/* Công cụ cho AI gọi (TOOLS) và hàm chạy công cụ */
import { gag } from '../pet/gag';
import { fmt, ls, p2, uid } from '../core/util';
import { pet, store } from '../core/state';
import { late } from '../core/late';
import { addChoice } from './panel';
import { switchChar } from '../commands/avatar';
import { sguRead } from './sgu';
import { addPlan } from './add-plan';
import { setDone } from './done-plan';
/* ---- Claude agent with tools ---- */
const STR = { type: 'string' };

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
    name: 'sgu_add_plan',
    description:
      'Thêm một việc vào kế hoạch ngày của SGU Workspace. App tự hỏi người dùng xác nhận trước khi ghi.',
    input_schema: {
      type: 'object',
      properties: {
        date: { type: 'string', description: 'YYYY-MM-DD' },
        start_min: { type: 'integer', description: 'Phút tính từ 0h, 7h = 420' },
        end_min: { type: 'integer' },
        title: STR,
        repeat: {
          type: 'string',
          enum: ['daily', 'weekly'],
          description: 'Chỉ điền khi người dùng muốn lặp lại',
        },
        weekdays: {
          type: 'array',
          items: { type: 'integer' },
          description: 'T2=1 … CN=7 (khi lặp theo thứ)',
        },
        weeks: { type: 'integer', description: 'Số tuần lặp, tối đa 26' },
        priority: {
          type: 'string',
          enum: ['high', 'normal', 'low'],
          description: 'Chỉ điền khi người dùng nói',
        },
        color: { type: 'string', description: 'Tên màu tiếng Việt, chỉ điền khi người dùng nói' },
      },
      required: ['date', 'start_min', 'title'],
    },
  },
  {
    name: 'sgu_set_done',
    description:
      'Đánh dấu xong (người dùng nói "bỏ qua", "xong rồi", "đừng nhắc") hoặc mở lại việc trong kế hoạch ngày. Không xóa việc. Lấy id bằng sgu_query bảng daily_plans trước; nhiều việc mà chưa rõ việc nào thì hỏi bằng ask_user. App tự hỏi xác nhận.',
    input_schema: {
      type: 'object',
      properties: {
        date: { type: 'string', description: 'Ngày của các việc, YYYY-MM-DD' },
        ids: { type: 'array', items: STR, description: 'id các việc cần đổi' },
        done: { type: 'boolean', description: 'true = xong/bỏ qua, false = mở lại' },
      },
      required: ['date', 'ids', 'done'],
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
      'Đọc bảng dữ liệu bất kỳ của app lịch khi các công cụ sgu_ khác không đủ. Chỉ đọc. Bảng: subjects (môn: name, course_code, day, time_slot, exact_time, room, lecturer, weeks), subject_details, exams, daily_plans (kế hoạch ngày: plan_date, title, start_min, end_min, is_done, notify_lead_min = số phút nhắc trước, trống là theo cài đặt chung), user_settings.',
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
  sgu_add_plan: 'Thêm việc',
  sgu_set_done: 'Đánh dấu việc',
  sgu_tasks: 'Đọc công việc môn học',
  sgu_query: 'Đọc dữ liệu lịch',
  open_target: 'Mở',
  set_timer: 'Hẹn giờ',
  take_note: 'Ghi chú',
  list_notes: 'Xem ghi chú',
  delete_note: 'Xóa ghi chú',
  switch_character: 'Đổi nhân vật',
  ask_user: 'Hỏi lại bạn',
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
export async function runTool(n, a) {
  if (n === 'sgu_timetable') return sguRead('timetable', a);
  if (n === 'sgu_exams') return sguRead('exams', a);
  if (n === 'sgu_add_plan')
    return addPlan({
      ...a,
      repeat: a.repeat ? { mode: a.repeat, weekdays: a.weekdays || [], weeks: a.weeks } : undefined,
    });
  if (n === 'sgu_set_done') return setDone(String(a.date), (a.ids || []).map(String), a.done === true);
  if (n === 'sgu_tasks') return sguRead('tasks', a);
  if (n === 'sgu_query') return sguRead('query', a);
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
    const label = String(a.label || 'Hẹn giờ ' + m + ' phút').slice(0, 80);
    setTimeout(() => {
      pet.cheerUntil = Date.now() + 4000;
      gag('love', true); // ăn mừng hết giờ
      late.say('Hết giờ: ' + label + '!', 15000);
    }, m * 6e4);
    return { ok: true, label, minutes: m, note: 'Hẹn giờ chỉ chạy khi app còn mở.' };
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
  return { error: 'công cụ lạ' };
}
