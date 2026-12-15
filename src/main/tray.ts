// Khay hệ thống: icon, menu, tự chạy khi mở máy, lối tắt Desktop
import { app, Menu, Tray, nativeImage, shell, type MenuItemConstructorOptions } from 'electron';
import * as fs from 'fs';
import * as path from 'path';
import { state, type Settings } from './state';
import { applyState, cmd, toggleVisible } from './window';
import { setSetting } from './settings';
import { cancelShutdown } from './system';
import { ensureAccountFile, status as sguStatus } from './sgu-sync';

// Icon khay hệ thống vẽ bằng điểm ảnh (16x16): mặt navy, hai mắt kem
function trayIcon() {
  const N = 16,
    buf = Buffer.alloc(N * N * 4);
  const put = (px: number, py: number, r: number, g: number, b: number) => {
    const i = (py * N + px) * 4;
    buf[i] = b;
    buf[i + 1] = g;
    buf[i + 2] = r;
    buf[i + 3] = 255;
  };
  for (let py = 0; py < N; py++)
    for (let px = 0; px < N; px++) {
      const corner = (px < 2 && py < 2) || (px > 13 && py < 2) || (px < 2 && py > 13) || (px > 13 && py > 13);
      if (!corner) put(px, py, 31, 42, 74);
    }
  for (const ex of [4, 10])
    for (let py = 5; py < 9; py++) for (let px = ex; px < ex + 2; px++) put(px, py, 244, 230, 200);
  for (let px = 5; px < 11; px++) put(px, 11, 244, 230, 200);
  return nativeImage.createFromBitmap(buf, { width: N, height: N });
}

// ---- tự chạy khi mở máy: lối tắt trong thư mục Startup của Windows (chạy thẳng electron.exe, không hiện terminal) ----
const startupLnk = () =>
  path.join(
    app.getPath('appData'),
    'Microsoft',
    'Windows',
    'Start Menu',
    'Programs',
    'Startup',
    'Thu cung desktop.lnk',
  );
const desktopLnk = () => path.join(app.getPath('desktop'), 'Thu cung desktop.lnk');
const shortcutOpts = () => ({
  target: process.execPath,
  args: app.isPackaged ? '' : '"' + app.getAppPath() + '"', // bản .exe tự chạy, không cần đường dẫn
  cwd: app.isPackaged ? path.dirname(process.execPath) : app.getAppPath(),
  description: 'Thú cưng desktop',
  icon: process.execPath,
  iconIndex: 0,
});
const autoStartOn = () => {
  try {
    return fs.existsSync(startupLnk());
  } catch (_) {
    return false;
  }
};
function setAutoStart(on: boolean): void {
  try {
    if (on) shell.writeShortcutLink(startupLnk(), 'create', shortcutOpts());
    else if (fs.existsSync(startupLnk())) fs.unlinkSync(startupLnk());
  } catch (e) {
    console.log('Không đổi được mục tự chạy:', (e as Error).message);
  }
}
function makeDesktopShortcut(): void {
  try {
    shell.writeShortcutLink(desktopLnk(), 'create', shortcutOpts());
  } catch (e) {
    console.log('Không tạo được lối tắt:', (e as Error).message);
  }
}

sguStatus.onChange = () => buildMenu();
export function buildMenu(): void {
  const { tray, S, win } = state;
  if (!tray) return;
  const radio = <K extends keyof Settings>(
    key: K,
    val: Settings[K],
    label: string,
  ): MenuItemConstructorOptions => ({
    label,
    type: 'radio',
    checked: S[key] === val,
    click: () => setSetting({ [key]: val } as Partial<Settings>),
  });
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: sguStatus.text, enabled: false },
      { label: 'Điền tài khoản SGU (mở sgu.json)', click: () => shell.showItemInFolder(ensureAccountFile()) },
      { label: 'Giao việc (mở khung chat)', click: () => cmd('actor') },
      { label: 'Đổi bạn', click: () => cmd('pet') },
      { label: 'Chủ đề', click: () => cmd('thbtn') },
      { label: 'Cài đặt AI', click: () => cmd('aibtn') },
      { type: 'separator' },
      {
        label: 'Kích thước',
        submenu: [radio('size', 's', 'Nhỏ'), radio('size', 'm', 'Vừa'), radio('size', 'l', 'Lớn')],
      },
      {
        label: 'Khu vực đi dạo',
        submenu: [
          radio('zone', 'all', 'Cả màn hình'),
          radio('zone', 'right', 'Góc phải (gần đồng hồ)'),
          radio('zone', 'left', 'Góc trái'),
        ],
      },
      {
        label: 'Khi có cửa sổ phóng to',
        submenu: [
          radio('dock', 'mini', 'Thu nhỏ xuống thanh tác vụ'),
          radio('dock', 'hide', 'Ẩn nhân vật'),
          radio('dock', 'keep', 'Giữ nguyên'),
        ],
      },
      {
        label: 'Thu nhỏ xuống thanh tác vụ ngay',
        type: 'checkbox',
        checked: state.manualDock,
        click: (i) => {
          state.manualDock = i.checked;
          applyState();
        },
      },
      { type: 'separator' },
      {
        label: 'Hiện thú cưng   (Ctrl+Alt+P)',
        type: 'checkbox',
        checked: !!(win && win.isVisible()),
        click: toggleVisible,
      },
      {
        label: 'Tự chạy khi mở máy',
        type: 'checkbox',
        checked: autoStartOn(),
        click: (i) => setAutoStart(i.checked),
      },
      { label: 'Tạo lối tắt ngoài Desktop', click: makeDesktopShortcut },
      { type: 'separator' },
      { label: 'Hủy tắt máy (nếu vừa ra lệnh)', click: cancelShutdown },
      { label: 'Thoát   (Ctrl+Alt+Q)', click: () => app.quit() },
    ]),
  );
}

export function createTray(): void {
  ensureAccountFile(); // có sẵn sgu.json để điền, không phải tự tạo
  const tray = (state.tray = new Tray(trayIcon()));
  tray.setToolTip('Thú cưng desktop');
  buildMenu();
  tray.on('click', () => {
    buildMenu();
    tray.popUpContextMenu();
  });
}
