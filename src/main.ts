// Thú cưng desktop: cửa sổ trong suốt, luôn nằm trên cùng, click xuyên vùng trống.
// File này chỉ khởi động và nối các phần trong src/main/: window, tray, ipc, cursor, hook, watcher, settings, wallpaper, system.
import { app, globalShortcut, screen } from 'electron';
import { state } from './main/state';
import { loadSettings } from './main/settings';
import { applyState, createWindow, geometry, pushSettings, raiseNow, toggleVisible } from './main/window';
import { buildMenu, createTray } from './main/tray';
import { registerIpc } from './main/ipc';
import { startCursorPoll, startRaise } from './main/cursor';
import { startHook } from './main/hook';
import { startWatcher } from './main/watcher';

// Cửa sổ luôn nằm trên cùng, không bao giờ bị che: khỏi tốn công theo dõi che khuất (CalculateNativeWinOcclusion)
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');

const HOTKEY_HIDE = 'CommandOrControl+Alt+P'; // ẩn/hiện nhanh
const HOTKEY_QUIT = 'CommandOrControl+Alt+Q'; // thoát app, không cần mở terminal hay VS Code

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) app.quit();
else
  app.on('second-instance', () => {
    // mở app lần 2: hiện lại nhân vật thay vì chạy trùng
    const win = state.win;
    if (!win || win.isDestroyed()) return;
    if (!win.isVisible()) {
      state.autoHidden = false;
      win.showInactive();
      buildMenu();
    }
    raiseNow();
  });
if (process.platform === 'win32') app.setAppUserModelId('vn.sgu.clippy-pet');

registerIpc();

app.whenReady().then(() => {
  if (!gotLock) return;
  loadSettings();
  createWindow();
  createTray();
  startCursorPoll();
  startRaise();
  startHook();
  startWatcher();
  globalShortcut.register(HOTKEY_HIDE, toggleVisible);
  globalShortcut.register(HOTKEY_QUIT, () => app.quit());
  screen.on('display-metrics-changed', () => {
    const win = state.win;
    if (!win || win.isDestroyed()) return;
    state.geo = geometry();
    win.setBounds(state.geo.rect);
    pushSettings();
  });
  // chỉ dùng khi kiểm thử
  if (process.env.CLIPPY_TEST) {
    (globalThis as Record<string, unknown>).__clippyTest = {
      setFg: (v: 'N' | 'Z') => {
        if (state.fgTimer) clearTimeout(state.fgTimer);
        state.fg = v;
        applyState();
      },
    };
  }
  // dọn mục tự chạy cũ của bản trước (nếu có) để khỏi chạy trùng
  try {
    app.setLoginItemSettings({ openAtLogin: false, path: process.execPath, args: [app.getAppPath()] });
  } catch (_) {
    /* không hỗ trợ trên hệ điều hành này */
  }
});
app.on('before-quit', () => {
  state.quitting = true;
  try {
    state.hook && state.hook.stop();
  } catch (_) {
    /* hook chưa chạy */
  }
  try {
    state.watcher && state.watcher.kill();
  } catch (_) {
    /* đã thoát */
  }
});
app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => app.quit());
