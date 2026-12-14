// Dùng lại tab YouTube đang mở thay vì mở thêm tab mới (chỉ Windows).
// Dùng UI Automation tìm tab trong các cửa sổ trình duyệt, chuyển sang tab đó; nếu cần đổi trang thì dán địa chỉ vào thanh địa chỉ.
// Không làm được (không có tab, không đưa được cửa sổ lên trước, lỗi PowerShell) thì trả về false để mở tab mới như cũ.
import { spawn } from 'child_process';

// Địa chỉ truyền qua biến môi trường, không ghép vào mã script
export const TAB_SCRIPT = `
$ErrorActionPreference = 'Stop'
try {
  Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes, System.Windows.Forms
  Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class W {
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int n);
  [DllImport("user32.dll")] public static extern void keybd_event(byte k, byte s, uint f, UIntPtr e);
}
"@
  $ae = [System.Windows.Automation.AutomationElement]
  $isTab = New-Object System.Windows.Automation.PropertyCondition($ae::ControlTypeProperty, [System.Windows.Automation.ControlType]::TabItem)
  $browsers = Get-Process chrome, msedge, brave, firefox, opera, vivaldi, coccoc, browser -ErrorAction SilentlyContinue |
    Where-Object { $_.MainWindowHandle -ne 0 }
  $pids = @($browsers | ForEach-Object { $_.Id })
  foreach ($win in $ae::RootElement.FindAll([System.Windows.Automation.TreeScope]::Children, [System.Windows.Automation.Condition]::TrueCondition)) {
    if ($pids -notcontains $win.Current.ProcessId) { continue }
    foreach ($tab in $win.FindAll([System.Windows.Automation.TreeScope]::Descendants, $isTab)) {
      if ($tab.Current.Name -notmatch ' - YouTube') {
        if ($tab.Current.Name -notmatch '^(\\(\\d+\\) )?YouTube($| )') { continue }
      }
      $h = [IntPtr]$win.Current.NativeWindowHandle
      if ([W]::IsIconic($h)) { [void][W]::ShowWindow($h, 9) }
      $tab.GetCurrentPattern([System.Windows.Automation.SelectionItemPattern]::Pattern).Select()
      [W]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero)
      [void][W]::SetForegroundWindow($h)
      [W]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero)
      Start-Sleep -Milliseconds 250
      # Chỉ gõ phím khi chắc chắn cửa sổ trình duyệt đang ở trước
      if ([W]::GetForegroundWindow() -ne $h) { exit 1 }
      if ($env:CLIPPY_GOTO) {
        # Dán thay vì gõ từng chữ để bộ gõ tiếng Việt không làm sai địa chỉ
        $old = Get-Clipboard -Raw
        Set-Clipboard -Value $env:CLIPPY_GOTO
        [System.Windows.Forms.SendKeys]::SendWait('^l')
        Start-Sleep -Milliseconds 100
        [System.Windows.Forms.SendKeys]::SendWait('^v')
        Start-Sleep -Milliseconds 100
        [System.Windows.Forms.SendKeys]::SendWait('{ENTER}')
        Start-Sleep -Milliseconds 300
        if ($old) { Set-Clipboard -Value $old }
      }
      exit 0
    }
  }
} catch {}
exit 1
`;

// null: không thuộc loại dùng lại tab. goto rỗng: chỉ chuyển sang tab, không đổi trang (lệnh "mở youtube").
export function tabTarget(url: string): { goto: string } | null {
  const u = new URL(url);
  if (u.hostname !== 'www.youtube.com') return null;
  return { goto: u.pathname === '/' ? '' : url };
}

export function reuseTab(url: string): Promise<boolean> {
  const t = tabTarget(url);
  if (!t || process.platform !== 'win32') return Promise.resolve(false);
  return new Promise((done) => {
    const p = spawn(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-STA',
        '-EncodedCommand',
        Buffer.from(TAB_SCRIPT, 'utf16le').toString('base64'),
      ],
      { windowsHide: true, stdio: 'ignore', env: { ...process.env, CLIPPY_GOTO: t.goto }, timeout: 8000 },
    );
    p.on('error', () => done(false));
    p.on('exit', (code) => done(code === 0));
  });
}
