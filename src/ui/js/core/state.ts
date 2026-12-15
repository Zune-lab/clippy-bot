/* Trạng thái toàn app, gom thành vài object có tên (file khác đọc và ghi qua tên này, không dùng biến toàn cục rời):
   store: dữ liệu được lưu (AI, lịch sử chat, điều đã biết, câu đã học)
   chat:  trạng thái lượt chat đang chạy
   pet:   vị trí và hoạt ảnh của nhân vật */
import { $, el, ls } from './util';
export const store = {
  ai: ls.get('clippy-ai', {}),
  hist: ls.get('clippy-hist', []),
  facts: ls.get('clippy-facts', []),
  summary: ls.get('clippy-summary', ''),
  notes: ls.get('clippy-notes', []),
  learned: ls.get('clippy-learn', []),
};
if (store.ai.key && !store.ai.provider) {
  store.ai.provider = 'claude';
  store.ai.keys = { claude: store.ai.key };
  store.ai.models = { claude: store.ai.model || '' };
}
/* aiDown: AI vừa lỗi thì tạm dùng chế độ tự học tới mốc giờ này; turnTools: số bước công cụ đã chạy trong lượt hiện tại */
export const chat = {
  busy: false,
  ctl: null,
  choiceRes: null,
  aiDown: 0,
  turnTools: 0,
};
export const learnSave = () => ls.set('clippy-learn', store.learned);
try {
  localStorage.removeItem('clippy-evs'); // lịch tự chế đã bỏ, dọn dữ liệu cũ
} catch (_) {}
export const pet = {
  vx: 0,
  stepD: 0,
  wf: 0,
  blink: 0,
  tk: 0,
  ph: 0,
  eyeX: 0,
  eyeY: 0,
  cheerUntil: 0,
  waveUntil: 0,
  typed: 0,
  hs: 0, // tay vừa gõ, theo hướng của sprite: -1 = bên trái (cột nhỏ) của hình, 1 = bên phải. Đã tính cả việc nhân vật bị lật ngang
  x: 30,
  tx: 30,
  dir: 1,
  idle: Date.now(),
  last: performance.now(),
};
export const A = $('actor'),
  FL = $('flip'),
  B = $('bub'),
  cmd = $('chat'),
  clip = el('canvas');
FL.append(clip);
