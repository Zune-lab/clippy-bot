// Lệnh nguồn của máy (từ khung chat, đã hỏi lại bên trang) và hủy tắt máy
import { spawn } from 'child_process';

export type Power = 'shutdown' | 'restart' | 'sleep' | 'hibernate' | 'lock';
type Cmd = [string, string[]];

// sleep không dùng rundll32 SetSuspendState: máy bật hibernate sẽ ngủ đông thay vì sleep
const WIN: Record<Power, Cmd> = {
  shutdown: ['shutdown', ['/s', '/t', '10']],
  restart: ['shutdown', ['/r', '/t', '10']],
  hibernate: ['shutdown', ['/h']],
  lock: ['rundll32.exe', ['user32.dll,LockWorkStation']],
  sleep: [
    'powershell',
    [
      '-NoProfile',
      '-Command',
      "Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.Application]::SetSuspendState('Suspend', $false, $false)",
    ],
  ],
};
const MAC: Record<Power, Cmd> = {
  shutdown: ['osascript', ['-e', 'tell app "System Events" to shut down']],
  restart: ['osascript', ['-e', 'tell app "System Events" to restart']],
  sleep: ['pmset', ['sleepnow']],
  hibernate: ['pmset', ['sleepnow']],
  lock: ['pmset', ['displaysleepnow']],
};
const LINUX: Record<Power, Cmd> = {
  shutdown: ['systemctl', ['poweroff']],
  restart: ['systemctl', ['reboot']],
  sleep: ['systemctl', ['suspend']],
  hibernate: ['systemctl', ['hibernate']],
  lock: ['loginctl', ['lock-session']],
};

export const isPower = (w: unknown): w is Power => typeof w === 'string' && Object.hasOwn(WIN, w);

export function powerPC(what: Power): void {
  const table = process.platform === 'win32' ? WIN : process.platform === 'darwin' ? MAC : LINUX;
  const [cmd, args] = table[what];
  try {
    spawn(cmd, args, { windowsHide: true, stdio: 'ignore', detached: what !== 'sleep' })
      .on('error', (err) => console.log('Không chạy được lệnh ' + what + ':', err.message))
      .unref();
  } catch (err) {
    console.log('Không chạy được lệnh ' + what + ':', (err as Error).message);
  }
}

export function cancelShutdown(): void {
  try {
    if (process.platform === 'win32')
      spawn('shutdown', ['/a'], { windowsHide: true, stdio: 'ignore', detached: true }).unref();
  } catch (_) {
    /* không có lệnh shutdown */
  }
}
