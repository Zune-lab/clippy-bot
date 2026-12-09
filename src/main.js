// Thú cưng desktop: cửa sổ trong suốt, luôn nằm trên cùng, click xuyên vùng trống.
const { app, BrowserWindow, Tray, Menu, screen, ipcMain, nativeImage, globalShortcut, shell } = require('electron');
const { spawn, execFile } = require('child_process');
const path = require('path');
const fs = require('fs');

// Cửa sổ luôn nằm trên cùng, không bao giờ bị che: khỏi tốn công theo dõi che khuất (CalculateNativeWinOcclusion)
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');

const PAGE = 'clippy-app.html'; // đổi tên file ở đây nếu sau này có bản mới
const HOTKEY_HIDE = 'CommandOrControl+Alt+P'; // ẩn/hiện nhanh
const HOTKEY_QUIT = 'CommandOrControl+Alt+Q'; // thoát app, không cần mở terminal hay VS Code

let win = null;
let tray = null;

// ---- cài đặt lưu trong thư mục dữ liệu của app ----
// dock: lúc có cửa sổ phóng to thì nhân vật 'mini' (thu nhỏ xuống thanh tác vụ), 'hide' (ẩn) hoặc 'keep' (giữ nguyên)
const DEFAULTS = { size: 'm', zone: 'all', dock: 'mini' };
const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');
let S = { ...DEFAULTS };
function loadSettings() {
  try { S = { ...DEFAULTS, ...JSON.parse(fs.readFileSync(settingsFile(), 'utf8')) }; } catch (_) {}
}
function saveSettings() {
  try { fs.writeFileSync(settingsFile(), JSON.stringify(S)); } catch (_) {}
}

// ---- trạng thái cửa sổ đang dùng (đọc từ PowerShell, chỉ Windows) ----
let fg = 'N';              // 'Z' = đang có cửa sổ phóng to / phủ gần hết màn hình (ở bất kỳ lớp nào), 'N' = không
let manualDock = false;    // bấm tay trong menu
let autoHidden = false;    // đang tự ẩn vì chế độ dock = hide
const isDocked = () => manualDock || (S.dock === 'mini' && fg === 'Z');
const wantAutoHide = () => S.dock === 'hide' && fg === 'Z';

// Cửa sổ phủ cả màn hình (gồm thanh tác vụ nếu nó nằm dưới) để nhân vật đứng được trong thanh tác vụ
function geometry() {
  const d = screen.getPrimaryDisplay(), b = d.bounds, w = d.workArea;
  const taskbarBottom = (b.y + b.height) - (w.y + w.height);
  // bớt 1px chiều cao để Windows không coi đây là ứng dụng toàn màn hình (tránh tắt thông báo)
  if (w.x === b.x && w.width === b.width && w.y === b.y && taskbarBottom > 0) {
    return { rect: { x: b.x, y: b.y, width: b.width, height: b.height - 1 }, ground: taskbarBottom - 1 };
  }
  return { rect: w, ground: 0 }; // thanh tác vụ ở cạnh khác hoặc tự ẩn
}
let geo = null;

function pushSettings() {
  if (!win || win.isDestroyed()) return;
  const payload = { size: S.size, zone: S.zone, docked: isDocked(), ground: geo ? geo.ground : 0 };
  win.webContents
    .executeJavaScript('window.applyAppSettings&&window.applyAppSettings(' + JSON.stringify(payload) + ')')
    .catch(() => {});
}
function applyState() {
  pushSettings();
  if (!win || win.isDestroyed()) return;
  if (wantAutoHide()) { if (win.isVisible()) { win.hide(); autoHidden = true; buildMenu(); } }
  else if (autoHidden) { autoHidden = false; win.showInactive(); buildMenu(); }
}
function setSetting(patch) {
  S = { ...S, ...patch }; saveSettings(); applyState();
  if ('dock' in patch) { if (watcherNeeded()) { watchRestarts = 0; startWatcher(); } else stopWatcher(); }
}

const gotLock = app.requestSingleInstanceLock();
let quitting = false;
if (!gotLock) app.quit();
else app.on('second-instance', () => { // mở app lần 2: hiện lại nhân vật thay vì chạy trùng
  if (!win || win.isDestroyed()) return;
  if (!win.isVisible()) { autoHidden = false; win.showInactive(); buildMenu(); }
  raiseNow();
});
if (process.platform === 'win32') app.setAppUserModelId('vn.sgu.clippy-pet');

// Đưa nhân vật lên lại trên cùng ngay (thanh tác vụ cũng "luôn trên cùng" nên hay giành lại sau khi đổi focus)
function raiseNow() {
  if (!win || win.isDestroyed() || !win.isVisible()) return;
  try {
    win.setSkipTaskbar(true); // đổi focusable trên Windows có thể làm nút ứng dụng hiện lại trên thanh tác vụ
    win.setAlwaysOnTop(true, 'screen-saver');
    win.moveTop();
  } catch (_) {}
}
// gọi vài lần liên tiếp vì Windows sắp xếp lại thứ tự cửa sổ trễ một chút sau khi đổi focus
function raiseSoon() {
  raiseNow();
  setTimeout(raiseNow, 60);
  setTimeout(raiseNow, 250);
}

function createWindow() {
  geo = geometry();
  const { x, y, width, height } = geo.rect;
  win = new BrowserWindow({
    x, y, width, height,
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
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true, // preload chỉ dùng ipcRenderer nên chạy sandbox được
      spellcheck: false, // ô chat không cần gạch chân lỗi chính tả: khỏi nạp từ điển (tốn RAM) và chạy kiểm tra mỗi lần gõ
      enableWebSQL: false,
    },
  });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setIgnoreMouseEvents(true, { forward: true });
  win.loadFile(path.join(__dirname, PAGE));
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); // trang không được mở cửa sổ/điều hướng ra ngoài
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.on('did-finish-load', pushSettings);
  // Trang không còn nền web; chỉ chờ tải xong + áp cài đặt để nhân vật không nhảy vị trí lúc vừa hiện
  win.webContents.once('did-finish-load', async () => {
    try { await win.webContents.executeJavaScript('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))'); } catch (_) {}
    setTimeout(() => {
      if (!win || win.isDestroyed() || wantAutoHide()) return;
      win.showInactive();
      raiseNow();
      buildMenu();
    }, 150);
  });
  win.on('blur', () => raiseSoon());
  if (process.env.CLIPPY_DEBUG) win.webContents.openDevTools({ mode: 'detach' });
}

// Icon khay hệ thống vẽ bằng điểm ảnh (16x16): mặt navy, hai mắt kem
function trayIcon() {
  const N = 16, buf = Buffer.alloc(N * N * 4);
  const put = (px, py, r, g, b) => { const i = (py * N + px) * 4; buf[i] = b; buf[i + 1] = g; buf[i + 2] = r; buf[i + 3] = 255; };
  for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
    const corner = (px < 2 && py < 2) || (px > 13 && py < 2) || (px < 2 && py > 13) || (px > 13 && py > 13);
    if (!corner) put(px, py, 31, 42, 74);
  }
  for (const ex of [4, 10]) for (let py = 5; py < 9; py++) for (let px = ex; px < ex + 2; px++) put(px, py, 244, 230, 200);
  for (let px = 5; px < 11; px++) put(px, 11, 244, 230, 200);
  return nativeImage.createFromBitmap(buf, { width: N, height: N });
}

function cmd(id) {
  if (!win) return;
  if (!win.isVisible()) { autoHidden = false; win.showInactive(); buildMenu(); }
  win.webContents.send('cmd', id);
}

function toggleVisible() {
  if (!win || win.isDestroyed()) return;
  autoHidden = false;
  win.isVisible() ? win.hide() : win.showInactive();
  buildMenu();
}

// ---- tự chạy khi mở máy: lối tắt trong thư mục Startup của Windows (chạy thẳng electron.exe, không hiện terminal) ----
const startupLnk = () => path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Startup', 'Thu cung desktop.lnk');
const desktopLnk = () => path.join(app.getPath('desktop'), 'Thu cung desktop.lnk');
const shortcutOpts = () => ({
  target: process.execPath,
  args: app.isPackaged ? '' : '"' + app.getAppPath() + '"', // bản .exe tự chạy, không cần đường dẫn
  cwd: app.isPackaged ? path.dirname(process.execPath) : app.getAppPath(),
  description: 'Thú cưng desktop',
  icon: process.execPath,
  iconIndex: 0,
});
const autoStartOn = () => { try { return fs.existsSync(startupLnk()); } catch (_) { return false; } };
function setAutoStart(on) {
  try {
    if (on) shell.writeShortcutLink(startupLnk(), 'create', shortcutOpts());
    else if (fs.existsSync(startupLnk())) fs.unlinkSync(startupLnk());
  } catch (e) { console.log('Không đổi được mục tự chạy:', e.message); }
}
function makeDesktopShortcut() {
  try { shell.writeShortcutLink(desktopLnk(), 'create', shortcutOpts()); } catch (e) { console.log('Không tạo được lối tắt:', e.message); }
}

function buildMenu() {
  if (!tray) return;
  const radio = (key, val, label) => ({
    label, type: 'radio', checked: S[key] === val, click: () => setSetting({ [key]: val }),
  });
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Giao việc (mở khung chat)', click: () => cmd('actor') },
    { label: 'Lịch', click: () => cmd('tray') },
    { label: 'Đổi bạn', click: () => cmd('pet') },
    { label: 'Chủ đề', click: () => cmd('thbtn') },
    { label: 'Cài đặt AI', click: () => cmd('aibtn') },
    { type: 'separator' },
    { label: 'Kích thước', submenu: [radio('size', 's', 'Nhỏ'), radio('size', 'm', 'Vừa'), radio('size', 'l', 'Lớn')] },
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
      label: 'Thu nhỏ xuống thanh tác vụ ngay', type: 'checkbox', checked: manualDock,
      click: (i) => { manualDock = i.checked; applyState(); },
    },
    { type: 'separator' },
    { label: 'Hiện thú cưng   (Ctrl+Alt+P)', type: 'checkbox', checked: !!(win && win.isVisible()), click: toggleVisible },
    { label: 'Tự chạy khi mở máy', type: 'checkbox', checked: autoStartOn(), click: (i) => setAutoStart(i.checked) },
    { label: 'Tạo lối tắt ngoài Desktop', click: makeDesktopShortcut },
    { type: 'separator' },
    { label: 'Hủy tắt máy (nếu vừa ra lệnh)', click: cancelShutdown },
    { label: 'Thoát   (Ctrl+Alt+Q)', click: () => app.quit() },
  ]));
}

function createTray() {
  tray = new Tray(trayIcon());
  tray.setToolTip('Thú cưng desktop');
  buildMenu();
  tray.on('click', () => { buildMenu(); tray.popUpContextMenu(); });
}

// ---- chuột và focus ----
const fromWin = (e) => win && !win.isDestroyed() && e.sender === win.webContents;
let passThrough = true;
let panelOpen = false; // đang mở khung chat/cài đặt AI/chủ đề (do trang báo qua need-focus) // chuột đang xuyên qua cửa sổ này (do renderer báo)
ipcMain.on('ignore', (e, ignore) => {
  if (!fromWin(e)) return;
  passThrough = !!ignore;
  if (ignore) win.setIgnoreMouseEvents(true, { forward: true });
  else win.setIgnoreMouseEvents(false);
});

// Chỉ cho cửa sổ nhận focus khi đang mở khung chat/lịch cài đặt/chủ đề; đóng hết thì trả focus lại cho app khác
ipcMain.on('need-focus', (e, need) => {
  if (!fromWin(e)) return;
  panelOpen = !!need;
  win.setFocusable(!!need);
  if (need) win.focus();
  else if (win.isFocused()) win.blur();
  raiseSoon(); // đóng khung chat xong là nhân vật phải còn đó, không được biến mất rồi mới hiện lại
});

// Lệnh tắt từ khung chat (đã hỏi lại "tắt bot hay tắt máy" bên trang): chỉ nhận từ cửa sổ của mình, chỉ 2 giá trị
ipcMain.on('sys', (e, what) => {
  if (!fromWin(e)) return;
  if (what === 'quit') { app.quit(); return; }
  if (what === 'shutdown') shutdownPC();
});
// Chỉ mở những thứ có trong danh sách này; trang không truyền được đường dẫn hay lệnh tùy ý
const OPEN = require('./open-list');
ipcMain.on('open', (e, what) => {
  if (!fromWin(e)) return;
  const t = OPEN.resolve(String(what));
  if (!t) return;
  if (t.url) shell.openExternal(t.url).catch(() => {});
  else if (process.platform === 'win32') spawn(t.exe, [], { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
});
function shutdownPC() {
  try {
    if (process.platform === 'win32') {
      spawn('shutdown', ['/s', '/t', '10', '/c', 'Thú cưng desktop: máy sẽ tắt sau 10 giây'], { windowsHide: true, stdio: 'ignore', detached: true }).unref();
    } else if (process.platform === 'darwin') {
      spawn('osascript', ['-e', 'tell app "System Events" to shut down'], { stdio: 'ignore', detached: true }).unref();
    } else {
      spawn('systemctl', ['poweroff'], { stdio: 'ignore', detached: true }).unref();
    }
  } catch (err) { console.log('Không tắt được máy:', err.message); }
}
function cancelShutdown() {
  try { if (process.platform === 'win32') spawn('shutdown', ['/a'], { windowsHide: true, stdio: 'ignore', detached: true }).unref(); } catch (_) {}
}

// Chuột phải lên nhân vật = mở cùng menu với khay hệ thống (để thoát mà không cần terminal)
// Hình nền máy: ưu tiên TranscodedWallpaper (đúng ảnh đang hiện, kể cả khi hình nền tự đổi), không có thì đọc đường dẫn trong registry
let wallCache = { key: '', url: null };
let wallRegPath = '', wallRegAt = 0;
function wallFromFile(file) { // chỉ giải mã + thu nhỏ lại khi file đổi (mtime/size), còn lại trả chuỗi đã có
  try {
    const st = fs.statSync(file), key = file + '|' + st.mtimeMs + '|' + st.size;
    if (key === wallCache.key && wallCache.url) return wallCache.url;
    const img = nativeImage.createFromBuffer(fs.readFileSync(file));
    if (img.isEmpty()) return null;
    const url = img.resize({ width: Math.min(96, img.getSize().width) }).toDataURL();
    wallCache = { key, url };
    return url;
  } catch (_) { return null; }
}
function wallpaperDataUrl() {
  return new Promise((resolve) => {
    const t = wallFromFile(path.join(process.env.APPDATA || '', 'Microsoft', 'Windows', 'Themes', 'TranscodedWallpaper'));
    if (t) return resolve(t);
    if (wallRegPath && Date.now() - wallRegAt < 600000) return resolve(wallFromFile(wallRegPath)); // đường dẫn registry nhớ 10 phút, khỏi chạy reg.exe mỗi phút
    execFile('reg', ['query', 'HKCU\\Control Panel\\Desktop', '/v', 'WallPaper'], { windowsHide: true }, (err, out) => {
      const m = !err && /WallPaper\s+REG_SZ\s+(.+)/i.exec(out);
      if (m) { wallRegPath = m[1].trim(); wallRegAt = Date.now(); resolve(wallFromFile(wallRegPath)); } else resolve(null);
    });
  });
}
ipcMain.handle('wallpaper', (e) => (fromWin(e) ? wallpaperDataUrl() : null));
ipcMain.on('pet-menu', (e) => { if (!fromWin(e)) return; buildMenu(); if (tray) tray.popUpContextMenu(); });

// Gửi vị trí chuột (toạ độ trong cửa sổ) để nhân vật nhìn theo và biết khi nào chuột đang ở trên nó
// Chuột đang di chuyển: hỏi 30 lần/giây; đứng yên quá 1 giây: 10 lần/giây; cửa sổ đang ẩn: 2 lần/giây
// (trước đây luôn 30 lần/giây, kể cả khi không làm gì)
function startCursorPoll() {
  let last = '', still = 0;
  const tick = () => {
    let next = 33;
    if (win && !win.isDestroyed() && win.isVisible()) {
      const p = screen.getCursorScreenPoint(), b = win.getBounds();
      const x = p.x - b.x, y = p.y - b.y, k = x + ',' + y;
      if (k !== last) { last = k; still = 0; win.webContents.send('cursor', x, y); }
      else if (++still > 30) next = 100;
    } else next = 500;
    setTimeout(tick, next);
  };
  tick();
}

// Giữ cửa sổ nằm trên thanh tác vụ (thanh tác vụ cũng "luôn trên cùng" nên có lúc nó giành lại)
function startRaise() {
  setInterval(() => {
    if (win && !win.isDestroyed() && win.isVisible()) win.moveTop();
  }, 1000);
}

// Hook toàn hệ thống (uiohook-napi):
// - phím: chỉ gửi "có một phím được nhấn" để nhân vật gõ theo, KHÔNG gửi phím nào và không lưu gì
// - chuột: nếu bấm/cuộn ở ngoài nhân vật mà cửa sổ này vẫn đang giữ focus thì trả focus lại cho app bên dưới
let hook = null;
function startHook() {
  try {
    hook = require('uiohook-napi').uIOhook;
    let lastKey = 0;
    hook.on('keydown', () => {
      const n = Date.now();
      if (n - lastKey < 40) return; // gõ nhanh thì gộp, đỡ bắn IPC mỗi phím
      lastKey = n;
      if (win && !win.isDestroyed() && win.isVisible() && !win.isFocused()) win.webContents.send('key');
    });
    const release = (dismiss) => {
      if (!win || win.isDestroyed() || !passThrough) return;
      if (dismiss === true && panelOpen) win.webContents.send('dismiss'); // bấm ra ngoài: đóng khung đang mở (con trỏ đang ở vùng xuyên = không nằm trên nhân vật/khung)
      setTimeout(() => { if (win && !win.isDestroyed() && passThrough && win.isFocused()) { win.blur(); raiseSoon(); } }, 80);
    };
    hook.on('mousedown', () => release(true));
    hook.on('wheel', () => release(false)); // cuộn ở ngoài chỉ nhả focus, không đóng khung
    hook.start();
  } catch (e) {
    console.log('Chưa bắt được phím/chuột toàn hệ thống (cần: npm i uiohook-napi):', e.message);
  }
}

// Theo dõi màn hình bằng một tiến trình PowerShell chạy ẩn (không cần cài thêm gì).
// Duyệt TẤT CẢ cửa sổ đang hiện (không chỉ cửa sổ ở phía trước): in 'Z' nếu có cửa sổ nào đang phóng to hoặc phủ gần hết màn hình
// (kể cả khi có cửa sổ nhỏ hơn nằm chồng lên trên), 'N' nếu không. Bỏ qua: cửa sổ thu nhỏ, cửa sổ bị ẩn (DWM "cloaked", ví dụ ở màn hình
// ảo khác), cửa sổ công cụ, desktop, thanh tác vụ, menu Start/tìm kiếm, và chính cửa sổ của app.
const WATCH = `
$ErrorActionPreference = 'SilentlyContinue'
Add-Type -TypeDefinition @"
using System;
using System.Text;
using System.Runtime.InteropServices;
public static class FW {
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
  [DllImport("user32.dll")] static extern bool EnumWindows(EnumProc p, IntPtr l);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] static extern bool IsZoomed(IntPtr h);
  [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] static extern int GetSystemMetrics(int i);
  [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr h, int i);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder sb, int max);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr h, int attr, out int v, int size);
  public static bool Covered(uint ours) {
    bool found = false;
    int sw = GetSystemMetrics(0), sh = GetSystemMetrics(1);
    EnumWindows(delegate(IntPtr h, IntPtr l) {
      if (found) return false;
      if (!IsWindowVisible(h) || IsIconic(h)) return true;
      int cloaked = 0;
      if (DwmGetWindowAttribute(h, 14, out cloaked, 4) == 0 && cloaked != 0) return true;
      int ex = GetWindowLong(h, -20);
      if ((ex & 0x80) != 0 && (ex & 0x40000) == 0) return true;
      uint pid = 0;
      GetWindowThreadProcessId(h, out pid);
      if (pid == ours) return true;
      StringBuilder sb = new StringBuilder(256);
      GetClassName(h, sb, 256);
      string c = sb.ToString();
      if (c == "Progman" || c == "WorkerW" || c.StartsWith("Shell_") || c.StartsWith("Windows.UI.") || c.Contains("Xaml") || c == "NotifyIconOverflowWindow") return true;
      RECT r;
      if (!GetWindowRect(h, out r)) return true;
      int w = r.R - r.L, hh = r.B - r.T, cx = (r.L + r.R) / 2, cy = (r.T + r.B) / 2;
      if (cx < 0 || cy < 0 || cx >= sw || cy >= sh) return true;
      if (IsZoomed(h) || (w >= sw * 0.95 && hh >= sh * 0.93)) { found = true; return false; }
      return true;
    }, IntPtr.Zero);
    return found;
  }
}
"@
$ours = [uint32]__PID__
$last = ''
while ($true) {
  $s = 'N'
  if ([FW]::Covered($ours)) { $s = 'Z' }
  if ($s -ne $last) { $last = $s; [Console]::Out.WriteLine($s); [Console]::Out.Flush() }
  Start-Sleep -Milliseconds 600
}
`;
let watcher = null, watchRestarts = 0;
// Chống nhấp nháy: có cửa sổ phóng to thì thu nhỏ nhân vật ngay, nhưng chỉ to lại khi 'N' giữ ổn định 1,5 giây
// (đóng khung chat, đổi cửa sổ, tab thu/phóng thoáng qua sẽ không làm nhân vật nhảy lên xuống)
let fgTimer = null;
function setFg(next) {
  clearTimeout(fgTimer);
  if (next === fg) return;
  if (next === 'Z') { fg = 'Z'; applyState(); }
  else fgTimer = setTimeout(() => { fg = 'N'; applyState(); }, 1500);
}
const watcherNeeded = () => S.dock !== 'keep'; // chế độ 'giữ nguyên' không cần biết có cửa sổ phóng to hay không
function stopWatcher() {
  clearTimeout(fgTimer);
  if (watcher) { const w = watcher; watcher = null; try { w.kill(); } catch (_) {} }
  if (fg !== 'N') { fg = 'N'; applyState(); }
}
function startWatcher() {
  if (process.platform !== 'win32' || watcher || !watcherNeeded()) return;
  try {
    const encoded = Buffer.from(WATCH.replace('__PID__', String(process.pid)), 'utf16le').toString('base64');
    const proc = watcher = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encoded],
      { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
    let buf = '';
    proc.stdout.on('data', (d) => {
      if (watcher !== proc) return; // tiến trình cũ đã bị dừng
      buf += d;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim();
        buf = buf.slice(i + 1);
        if (line === 'Z' || line === 'N') setFg(line);
      }
    });
    proc.on('error', (e) => console.log('Không theo dõi được cửa sổ phóng to:', e.message));
    proc.on('exit', () => { // PowerShell bị tắt ngang (antivirus, lỗi): thử bật lại tối đa 3 lần
      if (watcher !== proc) return; // do mình chủ động dừng
      watcher = null;
      if (!quitting && watcherNeeded() && ++watchRestarts <= 3) setTimeout(startWatcher, 3000);
    });
  } catch (e) { console.log('Không theo dõi được cửa sổ phóng to:', e.message); }
}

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
    if (!win || win.isDestroyed()) return;
    geo = geometry();
    win.setBounds(geo.rect);
    pushSettings();
  });
  // chỉ dùng khi kiểm thử
  if (process.env.CLIPPY_TEST) global.__clippyTest = { setFg: (v) => { clearTimeout(fgTimer); fg = v; applyState(); } };
  // dọn mục tự chạy cũ của bản trước (nếu có) để khỏi chạy trùng
  try { app.setLoginItemSettings({ openAtLogin: false, path: process.execPath, args: [app.getAppPath()] }); } catch (_) {}
});
app.on('before-quit', () => {
  quitting = true;
  try { hook && hook.stop(); } catch (_) {}
  try { watcher && watcher.kill(); } catch (_) {}
});
app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => app.quit());