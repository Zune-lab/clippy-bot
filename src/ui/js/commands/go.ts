/* Xử lý một câu người dùng gõ (go): chọn AI hay bộ não offline */
import { $ } from '../core/util';
import { A, chat, cmd, store } from '../core/state';
import { late } from '../core/late';
import { addSay, addYou, aiUp, online, openCmd, setStatus, updBadge, updSend } from '../agent/panel';
import { local } from '../agent/local';
import { prov } from '../agent/providers/config';
import { aiAgent, kindOf } from '../agent/ai-call';
import { isOff, offFlow, powerOf, powerFlow } from './off';
import { avaCmd } from './avatar';
import { extraCmd } from './extra';
export async function go(v) {
  if (chat.busy) return;
  chat.busy = true;
  chat.ctl = new AbortController();
  chat.turnTools = 0;
  updSend();
  if (cmd.hidden) openCmd();
  addYou(v);
  A.classList.add('think');
  setStatus('Đang suy nghĩ…', 1);
  const useAI = aiUp();
  if (store.ai.key && !useAI && !go.off) {
    go.off = 1;
    addSay(
      online()
        ? 'AI vừa trục trặc nên mình dùng chế độ tự học một lúc (chỉ nhớ những gì bạn đã dạy), rồi sẽ thử lại AI. Gõ “thử AI lại” nếu muốn thử ngay.'
        : 'Đang offline nên mình dùng chế độ tự học (chỉ nhớ những gì bạn đã dạy). Có mạng lại là AI chạy tiếp.',
    );
  }
  try {
    if (!avaCmd(v) && !extraCmd(v)) {
      const power = powerOf(v);
      await (isOff(v)
        ? offFlow(v)
        : power
          ? powerFlow(power)
          : useAI
            ? aiAgent(v, chat.ctl.signal)
            : local(v));
    }
  } catch (e) {
    $('log')
      .querySelectorAll('.step:not(.ok):not(.bad)')
      .forEach((n) => n.classList.add('bad'));
    document.querySelectorAll('.live').forEach((n) => n.classList.remove('live'));
    const m = String((e && e.message) || e),
      kd = kindOf(e);
    if (kd === 'abort') addSay('Đã dừng.');
    else {
      if (kd !== 'auth' && kd !== 'req') {
        chat.aiDown = Date.now() + (kd === 'busy' ? 9e4 : 45e3);
        updBadge();
        setTimeout(updBadge, chat.aiDown - Date.now() + 50);
      }
      addSay(
        kd === 'auth'
          ? 'Khóa API không đúng hoặc không có quyền. Kiểm tra lại ở nút “AI” nhé.'
          : kd === 'busy'
            ? prov() === 'gemini'
              ? 'Gemini đang quá tải hoặc đã hết lượt miễn phí (giới hạn theo phút và theo ngày).'
              : 'AI đang quá tải hoặc hết lượt.'
            : kd === 'req'
              ? 'AI báo lỗi yêu cầu (' + m.slice(0, 100) + '). Kiểm tra tên mô hình trong cài đặt AI.'
              : kd === 'timeout' || kd === 'net'
                ? 'Không gọi được AI (mạng chậm hoặc vừa mất).'
                : 'Không gọi được AI (' + m.slice(0, 80) + ').',
      );
      if (chat.turnTools > 0) {
        addSay(
          'Mình đã làm xong ' + chat.turnTools + ' bước trước khi lỗi nên không làm lại, tránh bị trùng.',
        );
      } else {
        addSay('Mình xử lý câu này bằng chế độ tự học.');
        try {
          await local(v);
        } catch (_) {}
      }
    }
  } finally {
    chat.busy = false;
    chat.ctl = null;
    A.classList.remove('think');
    setStatus('Đang rảnh', 0);
    updSend();
  }
}
late.go = go;

/* go.off: cờ "AI đang tắt", các file khác ghi vào (không phát sinh mã khi chạy) */
export declare namespace go {
  var off: any;
}
