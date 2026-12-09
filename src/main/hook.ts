// Hook toàn hệ thống (uiohook-napi):
// - phím: chỉ gửi "có một phím được nhấn" và nó nằm ở nửa bàn phím TRÁI hay PHẢI (để nhân vật gõ đúng tay).
//   KHÔNG gửi phím nào, không lưu gì: nửa bàn phím là tất cả những gì rời khỏi file này
// - chuột: nếu bấm/cuộn ở ngoài nhân vật mà cửa sổ này vẫn đang giữ focus thì trả focus lại cho app bên dưới
import { state } from './state';
import { raiseSoon } from './window';
import { keySide } from './key-side';

export function startHook(): void {
  try {
    const hook = require('uiohook-napi').uIOhook;
    state.hook = hook;
    let lastKey = 0,
      lastSide = '';
    hook.on('keydown', (e: { keycode: number }) => {
      const n = Date.now(),
        side = keySide(e.keycode);
      if (n - lastKey < 40 && side === lastSide) return; // gõ nhanh cùng một bên thì gộp, đỡ bắn IPC mỗi phím (đổi bên thì vẫn gửi để tay kia động đậy)
      lastKey = n;
      lastSide = side;
      const win = state.win;
      if (win && !win.isDestroyed() && win.isVisible() && !win.isFocused()) win.webContents.send('key', side);
    });
    const release = (dismiss: boolean) => {
      const win = state.win;
      if (!win || win.isDestroyed() || !state.passThrough) return;
      if (dismiss === true && state.panelOpen) win.webContents.send('dismiss'); // bấm ra ngoài: đóng khung đang mở (con trỏ đang ở vùng xuyên = không nằm trên nhân vật/khung)
      setTimeout(() => {
        if (state.win && !state.win.isDestroyed() && state.passThrough && state.win.isFocused()) {
          state.win.blur();
          raiseSoon();
        }
      }, 80);
    };
    hook.on('mousedown', () => release(true));
    hook.on('wheel', () => release(false)); // cuộn ở ngoài chỉ nhả focus, không đóng khung
    hook.start();
  } catch (e) {
    console.log('Chưa bắt được phím/chuột toàn hệ thống (cần: npm i uiohook-napi):', (e as Error).message);
  }
}
