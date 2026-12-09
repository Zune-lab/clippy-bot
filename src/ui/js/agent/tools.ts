/* Công cụ cho AI gọi (TOOLS) và hàm chạy công cụ */
import { day0, hm, ls, p2 } from '../core/util';
import { chat, save, store } from '../core/state';
import { pushCal, render } from '../calendar/panel';
import { addAsk, addCard, addChoice } from './panel';
import { addEv, brief, freeSlots, near } from './core';
/* ---- Claude agent with tools ---- */
const STR = { type: 'string' },
  STT = { type: 'string', description: 'Giờ địa phương, định dạng YYYY-MM-DDTHH:MM' },
  RPT = { type: 'string', enum: ['none', 'daily', 'weekly'], description: 'Lặp lại: none, daily, weekly' };
export const TOOLS = [
  {
    name: 'create_event',
    description: 'Tạo một việc hoặc lịch hẹn mới. Trả về các việc bị trùng giờ (conflicts) nếu có.',
    input_schema: {
      type: 'object',
      properties: {
        title: STR,
        start: STT,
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
      properties: { id: STR, title: STR, start: STT, remind_minutes: { type: 'integer' }, repeat: RPT },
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
            properties: { title: STR, start: STT, remind_minutes: { type: 'integer' }, repeat: RPT },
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
];
export const TL = {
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
  if (n === 'create_event') {
    const ts = new Date(a.start).getTime();
    if (isNaN(ts)) return { error: 'start không hợp lệ, cần YYYY-MM-DDTHH:MM' };
    const e = addEv({
      title: String(a.title || 'Sự kiện'),
      ts,
      remind: a.remind_minutes,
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
    const f = String(a.fact || '').slice(0, 120);
    if (f && !store.facts.includes(f)) {
      store.facts.push(f);
      store.facts = store.facts.slice(-20);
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
        repeat: o.repeat && o.repeat !== 'none' ? o.repeat : undefined,
      });
      out.push({ ...brief(e), conflicts: near(ts, e.id) });
    }
    return { ok: true, created: out };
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
