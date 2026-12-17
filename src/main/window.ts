// Cửa sổ trong suốt, luôn nằm trên cùng, click xuyên vùng trống
import { BrowserWindow, screen } from 'electron';
import * as path from 'path';
import { state, type Geometry } from './state';
import { buildMenu } from './tray';

const ROOT = path.resolve(__dirname, '..'); // thư mục out/ (chứa preload.js và trang html)
const PAGE = 'clippy-app.html'; // đổi tên file ở đây nếu sau này có bản mới

export const isDocked = () => state.manualDock || (state.S.dock === 'mini' && state.fg === 'Z');
export const wantAutoHide = () => state.S.dock === 'hide' && state.fg === 'Z';
export const fromWin = (e: { sender: unknown }) =>
  !!state.win && !state.win.isDestroyed() && e.sender === state.win.webContents;

// Cửa sổ phủ cả màn hình (gồm thanh tác vụ nếu nó nằm dưới) để nhân vật đứng được trong thanh tác vụ
export function geometry(): Geometry {
  const d = screen.getPrimaryDisplay(),
    b = d.bounds,
    w = d.workArea;
  const taskbarBottom = b.y + b.height - (w.y + w.height);
  // bớt 1px chiều cao để Windows không coi đây là ứng dụng toàn màn hình (tránh tắt thông báo)
  if (w.x === b.x && w.width === b.width && w.y === b.y && taskbarBottom > 0) {
    return { rect: { x: b.x, y: b.y, width: b.width, height: b.height - 1 }, ground: taskbarBottom - 1 };
  }
  return { rect: w, ground: 0 }; // thanh tác vụ ở cạnh khác hoặc tự ẩn
}

export function pushSettings(): void {
  const { win, S, geo } = state;
  if (!win || win.isDestroyed()) return;
  const payload = {
    size: S.size,
    zone: S.zone,
    docked: isDocked(),
    ground: geo ? geo.ground : 0,
    // thanh tác vụ đang được dùng thì nó đè lên cửa sổ này: nhân vật (vẫn cỡ nhỏ) trèo lên đứng trên mép thanh
    perch: state.shell,
  };
  win.webContents
    .executeJavaScript('window.applyAppSettings&&window.applyAppSettings(' + JSON.stringify(payload) + ')')
    .catch(() => {});
}

export function applyState(): void {
  pushSettings();
  const win = state.win;
  if (!win || win.isDestroyed()) return;
  if (wantAutoHide()) {
    if (win.isVisible()) {
      win.hide();
      state.autoHidden = true;
      buildMenu();
    }
  } else if (state.autoHidden) {
    state.autoHidden = false;
    win.showInactive();
    buildMenu();
  }
}

// Đưa nhân vật lên lại trên cùng ngay (thanh tác vụ cũng "luôn trên cùng" nên hay giành lại sau khi đổi focus)
export function raiseNow(): void {
  const win = state.win;
  if (!win || win.isDestroyed() || !win.isVisible()) return;
  try {
    win.setSkipTaskbar(true); // đổi focusable trên Windows có thể làm nút ứng dụng hiện lại trên thanh tác vụ
    win.setAlwaysOnTop(true, 'screen-saver');
    win.moveTop();
  } catch (_) {
    /* cửa sổ vừa bị đóng */
  }
}
// gọi vài lần liên tiếp vì Windows sắp xếp lại thứ tự cửa sổ trễ một chút sau khi đổi focus
export function raiseSoon(): void {
  raiseNow();
  setTimeout(raiseNow, 60);
  setTimeout(raiseNow, 250);
}

export function createWindow(): void {
  state.geo = geometry();
  const { x, y, width, height } = state.geo.rect;
  const win = (state.win = new BrowserWindow({
    x,
    y,
    width,
    height,
    transparent: true,
    backgroundColor: '#00000000',
    frame: false,
    resizable: false,
    movable: false,
    hasShadow: false,
    skipTaskbar: true,
    type: process.platform === 'win32' ? 'toolbar' : undefined, // Windows: kiểu cửa sổ công cụ, không bao giờ hiện nút ứng dụng trên thanh tác vụ
    alwaysOnTop: true,
    focusable: false, // chỉ nhận focus khi đang mở khung chat/cài đặt, để không cướp focus của app khác
    show: false,
    webPreferences: {
      preload: path.join(ROOT, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true, // preload chỉ dùng ipcRenderer nên chạy sandbox được
      spellcheck: false, // ô chat không cần gạch chân lỗi chính tả: khỏi nạp từ điển (tốn RAM) và chạy kiểm tra mỗi lần gõ
      enableWebSQL: false,
      backgroundThrottling: false, // đóng khung chat (mất focus) thì animation vẫn chạy đủ khung hình
    },
  }));
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setIgnoreMouseEvents(true, { forward: true });
  win.loadFile(path.join(ROOT, PAGE));
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); // trang không được mở cửa sổ/điều hướng ra ngoài
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.on('did-finish-load', pushSettings);
  // Trang không còn nền web; chỉ chờ tải xong + áp cài đặt để nhân vật không nhảy vị trí lúc vừa hiện
  win.webContents.once('did-finish-load', async () => {
    try {
      await win.webContents.executeJavaScript(
        'new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))',
      );
    } catch (_) {
      /* trang đóng sớm */
    }
    setTimeout(() => {
      if (!state.win || state.win.isDestroyed() || wantAutoHide()) return;
      state.win.showInactive();
      raiseNow();
      buildMenu();
    }, 150);
  });
  win.on('blur', () => raiseSoon());
  if (process.env.CLIPPY_DEBUG) win.webContents.openDevTools({ mode: 'detach' });
}

// Gửi lệnh từ menu khay sang trang (= bấm các nút của thanh tác vụ cũ, đang ẩn)
export function cmd(id: string): void {
  const win = state.win;
  if (!win) return;
  if (!win.isVisible()) {
    state.autoHidden = false;
    win.showInactive();
    buildMenu();
  }
  win.webContents.send('cmd', id);
}

export function toggleVisible(): void {
  const win = state.win;
  if (!win || win.isDestroyed()) return;
  state.autoHidden = false;
  if (win.isVisible()) win.hide();
  else win.showInactive();
  buildMenu();
}
