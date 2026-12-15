// Các thông điệp từ trang (preload) gửi sang. Chỉ nhận từ cửa sổ của mình.
import { app, ipcMain, shell } from 'electron';
import { spawn } from 'child_process';
import { state } from './state';
import { fromWin, raiseSoon } from './window';
import { buildMenu } from './tray';
import { shutdownPC } from './system';
import { wallpaperDataUrl } from './wallpaper';
import { resolve } from '../open-list'; // chỉ mở những thứ có trong danh sách này; trang không truyền được đường dẫn hay lệnh tùy ý
import { reuseTab } from './browser-tab';
import { syncCalendar } from './sgu-sync';
import { sguRead } from './sgu-read';

export function registerIpc(): void {
  // Chuột xuyên qua cửa sổ hay không (do trang báo, tùy chuột đang ở trên nhân vật/khung hay vùng trống)
  ipcMain.on('ignore', (e, ignore: unknown) => {
    const win = state.win;
    if (!fromWin(e) || !win) return;
    state.passThrough = !!ignore;
    if (ignore) win.setIgnoreMouseEvents(true, { forward: true });
    else win.setIgnoreMouseEvents(false);
  });

  // Chỉ cho cửa sổ nhận focus khi đang mở khung chat/lịch cài đặt/chủ đề; đóng hết thì trả focus lại cho app khác
  ipcMain.on('need-focus', (e, need: unknown) => {
    const win = state.win;
    if (!fromWin(e) || !win) return;
    state.panelOpen = !!need;
    win.setFocusable(!!need);
    if (need) win.focus();
    else if (win.isFocused()) win.blur();
    raiseSoon(); // đóng khung chat xong là nhân vật phải còn đó, không được biến mất rồi mới hiện lại
  });

  // Lệnh tắt từ khung chat (đã hỏi lại "tắt bot hay tắt máy" bên trang): chỉ nhận từ cửa sổ của mình, chỉ 2 giá trị
  ipcMain.on('sys', (e, what: unknown) => {
    if (!fromWin(e)) return;
    if (what === 'quit') {
      app.quit();
      return;
    }
    if (what === 'shutdown') shutdownPC();
  });

  ipcMain.on('open', (e, what: unknown) => {
    if (!fromWin(e)) return;
    const t = resolve(String(what));
    if (!t) return;
    if (t.url) {
      const url = t.url;
      reuseTab(url).then((ok) => {
        if (!ok) shell.openExternal(url).catch(() => {});
      });
    } else if (t.exe && process.platform === 'win32')
      spawn(t.exe, [], { stdio: 'ignore', detached: true })
        .on('error', () => {})
        .unref();
  });

  ipcMain.on('cal-sync', (e, json: unknown) => {
    if (!fromWin(e) || process.env.CLIPPY_TEST) return;
    try {
      const evs = JSON.parse(String(json));
      if (Array.isArray(evs))
        syncCalendar(evs, (ops) => !e.sender.isDestroyed() && e.sender.send('cal-remote', ops));
    } catch (_) {
      /* dữ liệu hỏng thì bỏ qua */
    }
  });

  ipcMain.handle('sgu-read', (e, op: unknown, args: unknown) =>
    fromWin(e) && !process.env.CLIPPY_TEST ? sguRead(String(op), args) : { error: 'không khả dụng' },
  );

  ipcMain.handle('wallpaper', (e) => (fromWin(e) ? wallpaperDataUrl() : null));

  // Chuột phải lên nhân vật = mở cùng menu với khay hệ thống (để thoát mà không cần terminal)
  ipcMain.on('pet-menu', (e) => {
    if (!fromWin(e)) return;
    buildMenu();
    if (state.tray) state.tray.popUpContextMenu();
  });
}
