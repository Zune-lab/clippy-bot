// Theo dõi có cửa sổ phóng to hay không bằng một tiến trình PowerShell chạy ẩn (chỉ Windows)
import { spawn } from 'child_process';
import { state } from './state';
import { applyState, raiseSoon } from './window';
import { WATCH } from './watch-script';

// Chống nhấp nháy: có cửa sổ phóng to thì thu nhỏ nhân vật ngay, nhưng chỉ to lại khi 'N' giữ ổn định 1,5 giây
// (đóng khung chat, đổi cửa sổ, tab thu/phóng thoáng qua sẽ không làm nhân vật nhảy lên xuống)
export function setFg(next: 'N' | 'Z'): void {
  if (state.fgTimer) clearTimeout(state.fgTimer);
  if (next === state.fg) return;
  if (next === 'Z') {
    state.fg = 'Z';
    applyState();
  } else
    state.fgTimer = setTimeout(() => {
      state.fg = 'N';
      applyState();
    }, 1500);
}

let shellOff: NodeJS.Timeout | undefined;
export function setShell(on: boolean): void {
  clearTimeout(shellOff);
  if (on === state.shell) return;
  state.shell = on;
  applyState();
  raiseSoon();
}

export const watcherNeeded = () => state.S.dock !== 'keep'; // chế độ 'giữ nguyên' không cần biết có cửa sổ phóng to hay không

export function stopWatcher(): void {
  if (state.fgTimer) clearTimeout(state.fgTimer);
  if (state.watcher) {
    const w = state.watcher;
    state.watcher = null;
    try {
      w.kill();
    } catch (_) {
      /* đã thoát */
    }
  }
  setShell(false);
  if (state.fg !== 'N') {
    state.fg = 'N';
    applyState();
  }
}

export function startWatcher(): void {
  if (process.platform !== 'win32' || state.watcher || !watcherNeeded()) return;
  try {
    const encoded = Buffer.from(WATCH.replace('__PID__', String(process.pid)), 'utf16le').toString('base64');
    const proc = (state.watcher = spawn(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encoded],
      { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] },
    ));
    let buf = '';
    proc.stdout!.on('data', (d) => {
      if (state.watcher !== proc) return; // tiến trình cũ đã bị dừng
      buf += d;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim();
        buf = buf.slice(i + 1);
        if (line === 'Z' || line === 'N') setFg(line);
        else if (line === 'S1') setShell(true);
        else if (line === 'S0') {
          clearTimeout(shellOff); // chờ một nhịp: focus chớp qua lại không làm nhân vật trèo rồi nhảy liên tục
          shellOff = setTimeout(() => setShell(false), 500);
        }
      }
    });
    proc.on('error', (e) => console.log('Không theo dõi được cửa sổ phóng to:', e.message));
    proc.on('exit', () => {
      // PowerShell bị tắt ngang (antivirus, lỗi): thử bật lại tối đa 3 lần
      if (state.watcher !== proc) return; // do mình chủ động dừng
      state.watcher = null;
      if (!state.quitting && watcherNeeded() && ++state.watchRestarts <= 3) setTimeout(startWatcher, 3000);
    });
  } catch (e) {
    console.log('Không theo dõi được cửa sổ phóng to:', (e as Error).message);
  }
}
