/* Lệnh tắt: nhận nhiều cách nói rồi hỏi tắt bot hay tắt máy */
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
    'lam on nho hay giup di nhe nha nghe luon ngay cai con nay do gium dum cho toi tao oi e please pls a nhanh thoi bay gio roi da ok xong bye tam biet'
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
const sysSend = (w) => window.dispatchEvent(new CustomEvent('clippy-sys', { detail: w }));
export async function offFlow() {
  const st = addStep('Hiểu lệnh tắt');
  await sleep(220);
  st.done('Cần hỏi lại: tắt gì?');
  const a = await addChoice('Bạn muốn tắt mình (app Clippy) hay tắt cả máy tính?', [
    'Tắt bot',
    'Tắt máy',
    'Thôi',
  ]);
  const q = String(a || '').toLowerCase();
  let w = null;
  if (a == null || /^(thôi|không|ko|hủy|huỷ|no|cancel)/u.test(q)) return late.say('Ok, mình ở lại nhé.');
  if (/máy|pc|laptop|computer|nguồn|điện/u.test(q)) w = 'shutdown';
  else if (/bot|app|mình|clippy|bạn|mày|em|nó|ứng dụng/u.test(q)) w = 'quit';
  else return late.say('Mình chưa rõ. Nói “tắt bot” hoặc “tắt máy” nhé.');
  const live = document.body.classList.contains('electron');
  if (w === 'quit') {
    if (!live)
      return late.say(
        'Đây là bản xem trong trình duyệt nên mình không tự tắt được. Bản app thì mình tắt ngay.',
      );
    late.say('Tạm biệt nhé. Bật lại mình bằng lối tắt hoặc khi mở máy.');
    await sleep(1200);
    sysSend('quit');
    return;
  }
  if (!live)
    return late.say('Đây là bản xem trong trình duyệt nên mình không tắt máy được. Bản app thì được.');
  if (!(await addAsk('Tắt máy tính sau 10 giây? Nhớ lưu việc đang làm.', 'Tắt máy', 'Hủy')))
    return late.say('Ok, mình không tắt máy.');
  const s2 = addStep('Tắt máy sau 10 giây');
  await sleep(300);
  s2.done('Đã gửi lệnh tắt máy');
  late.say('Máy sẽ tắt sau 10 giây. Đổi ý thì mở menu khay > “Hủy tắt máy”.');
  sysSend('shutdown');
}
late.offFlow = offFlow;
