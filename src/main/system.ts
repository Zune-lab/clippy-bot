// Tắt máy / hủy tắt máy (lệnh từ khung chat, đã hỏi lại bên trang)
import { spawn } from 'child_process';

export function shutdownPC(): void {
  try {
    if (process.platform === 'win32') {
      spawn('shutdown', ['/s', '/t', '10', '/c', 'Thú cưng desktop: máy sẽ tắt sau 10 giây'], {
        windowsHide: true,
        stdio: 'ignore',
        detached: true,
      }).unref();
    } else if (process.platform === 'darwin') {
      spawn('osascript', ['-e', 'tell app "System Events" to shut down'], {
        stdio: 'ignore',
        detached: true,
      }).unref();
    } else {
      spawn('systemctl', ['poweroff'], { stdio: 'ignore', detached: true }).unref();
    }
  } catch (err) {
    console.log('Không tắt được máy:', (err as Error).message);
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
