/* Lệnh tắt: nhận nhiều cách nói rồi hỏi tắt bot hay tắt máy */
import { gag } from '../pet/gag';
import { sleep } from '../core/util';
import { late } from '../core/late';
import { addAsk, addChoice, addStep } from '../agent/panel';
/* ---- lệnh tắt: mọi cách nói "tắt" đều hỏi tắt bot hay tắt máy rồi mới làm ---- */
/* nhận lệnh tắt khi cả câu chỉ gồm lời tắt + từ đệm/tên bot, có dấu hay không dấu: "tắt Mochi đi", "tắt con bot này đi", "tat bot", "dừng bot", "bye tắt đi" */
const OFFV = new Set(
  'tat thoat dong ngung ketthuc shutdown poweroff turnoff switchoff quit exit off close kill sap'.split(' '),
);
const OFFW = new Set(
  (
    'bot app ung dung hoat chuong trinh clippy mochi zune minh nhi may tinh laptop pc computer nguon dien ava avatar nhan vat meo ban em no chatbot tro ly pet thu cung ' +
    'lam on nho hay giup di nhe nha nghe luon ngay cai con nay do gium dum cho toi tao oi e please pls a nhanh thoi bay gio roi da ok xong bye tam biet tren trong'
  ).split(' '),
);
export const isOff = (t) => {
  const raw = String(t).toLowerCase().normalize('NFC').trim();
  if (raw.length > 60 || /\d/.test(raw)) return false;
  const n = late
    .nz(raw.replace(/dừng|ngừng/g, 'ngung'))
    .replace(/\b(shut|power|turn|switch) (down|off)\b/g, '$1$2')
    .replace(/ket thuc/g, 'ketthuc');
  const tk = n.split(' ').filter(Boolean);
  return (
    tk.length > 0 &&
    tk.length <= 9 &&
    tk.some((w) => OFFV.has(w)) &&
    tk.every((w) => OFFV.has(w) || OFFW.has(w))
  );
};
late.isOff = isOff;
/* lệnh nguồn của máy: khóa, sleep, ngủ đông, khởi động lại (tắt máy đi chung với "tắt bot" ở dưới).
   Phải khớp cả câu, để "máy ngu" hay "restart bot" không đụng tới máy */
const PFILL = /\b(hay|giup|minh|cho|di|nhe|nha|voi|luon|cai|ngay|bay gio|toi|please|pls)\b/g;
const PC = '(?: (?:may tinh|may|laptop|pc|computer))?';
const POWER = [
  ['lock', 'khoa man hinh|khoa|lock'],
  ['sleep', 'sleep|ngu'],
  ['hibernate', 'hibernate|ngu dong'],
  ['restart', 'restart|reboot|khoi dong lai|khoi dong may lai'],
];
const POWER_RE = POWER.map(
  ([name, w]) => [name, new RegExp('^' + PC + ' (?:' + w + ')' + PC + '$')] as const,
);
export const powerOf = (t) => {
  const raw = String(t).toLowerCase().normalize('NFC').trim();
  if (raw.length > 60 || /\d/.test(raw)) return null;
  const all = late.nz(raw).split(' ').filter(Boolean).join(' ');
  const n = ' ' + all.replace(PFILL, ' ').split(' ').filter(Boolean).join(' ');
  const hit = POWER_RE.find(([, re]) => re.test(n));
  if (!hit) return null;
  const pc = /\b(may|laptop|pc|computer)\b/.test(n);
  // "khóa", "ngủ" đứng một mình thì mơ hồ: phải kèm máy
  if (/ khoa$/.test(n) && !pc) return null;
  if (/\bngu\b/.test(n) && !/dong/.test(n) && !(pc && (raw.includes('ngủ') || /\bcho\b/.test(all))))
    return null;
  return hit[0];
};
late.powerOf = powerOf;
/* "tắt ..." nhắm vào ai: 'quit' (bot), 'shutdown' (máy) hoặc null (chưa rõ, phải hỏi) */
export const offTarget = (t) => {
  const raw = String(t).toLowerCase().normalize('NFC');
  const n = late.nz(raw.replace(/mày/g, 'bot'));
  if (
    /\b(bot|app|ung dung|chuong trinh|clippy|mochi|zune|ava|avatar|nhan vat|meo|chatbot|tro ly|pet|thu cung)\b/.test(
      n,
    )
  )
    return 'quit';
  if (/\b(may|laptop|pc|computer|nguon|shutdown|poweroff|shut down|power off)\b/.test(n)) return 'shutdown';
  return null;
};
const sysSend = (w) => window.dispatchEvent(new CustomEvent('clippy-sys', { detail: w }));
export async function offFlow(text = '') {
  let w = offTarget(text);
  if (!w) {
    const st = addStep('Hiểu lệnh tắt');
    await sleep(220);
    st.done('Cần hỏi lại: tắt gì?');
    const a = await addChoice('Bạn muốn tắt mình (app Clippy) hay tắt cả máy tính?', [
      'Tắt bot',
      'Tắt máy',
      'Thôi',
    ]);
    const q = String(a || '').toLowerCase();
    if (a == null || /^(thôi|không|ko|hủy|huỷ|no|cancel)/u.test(q)) return gag('love');
    w = offTarget(q);
    if (!w) return late.say('Mình chưa rõ. Nói “tắt bot” hoặc “tắt máy” nhé.');
  }
  if (w === 'shutdown') return powerFlow('shutdown');
  if (!document.body.classList.contains('electron'))
    return late.say(
      'Đây là bản xem trong trình duyệt nên mình không tự tắt được. Bản app thì mình tắt ngay.',
    );
  gag('hello');
  await sleep(1200);
  sysSend('quit');
}
late.offFlow = offFlow;
// [câu hỏi xác nhận (rỗng = làm luôn), nút đồng ý, câu báo trước khi làm]
const ACT = {
  lock: ['', '', 'Khóa máy đây.'],
  sleep: ['Cho máy tính ngủ (sleep) ngay?', 'Sleep', 'Máy ngủ đây, hẹn gặp lại.'],
  hibernate: ['Cho máy ngủ đông (hibernate) ngay?', 'Hibernate', 'Máy ngủ đông đây.'],
  shutdown: [
    'Tắt máy tính sau 10 giây? Nhớ lưu việc đang làm.',
    'Tắt máy',
    'Máy sẽ tắt sau 10 giây. Đổi ý thì mở menu khay > “Hủy tắt máy / khởi động lại”.',
  ],
  restart: [
    'Khởi động lại máy sau 10 giây? Nhớ lưu việc đang làm.',
    'Khởi động lại',
    'Máy sẽ khởi động lại sau 10 giây. Đổi ý thì mở menu khay > “Hủy tắt máy / khởi động lại”.',
  ],
};
export async function powerFlow(w) {
  const [ask, ok, done] = ACT[w];
  if (!document.body.classList.contains('electron'))
    return late.say('Đây là bản xem trong trình duyệt nên mình không điều khiển máy được. Bản app thì được.');
  if (ask && !(await addAsk(ask, ok, 'Hủy'))) return gag('nope');
  late.say(done);
  await sleep(1200);
  sysSend(w);
}
late.powerFlow = powerFlow;
