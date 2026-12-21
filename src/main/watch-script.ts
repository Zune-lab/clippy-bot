// Theo dõi màn hình bằng một tiến trình PowerShell chạy ẩn (không cần cài thêm gì).
// Duyệt TẤT CẢ cửa sổ đang hiện (không chỉ cửa sổ ở phía trước): in 'Z' nếu có cửa sổ nào đang phóng to hoặc phủ gần hết màn hình
// (kể cả khi có cửa sổ nhỏ hơn nằm chồng lên trên) hoặc cửa sổ lớn có đáy lấn vào dải nhân vật đứng, 'N' nếu không. Bỏ qua: cửa sổ thu nhỏ, cửa sổ bị ẩn (DWM "cloaked", ví dụ ở màn hình
// ảo khác), cửa sổ công cụ, desktop, thanh tác vụ, menu Start/tìm kiếm, và chính cửa sổ của app.
export const WATCH = `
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
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  public static bool Shell() {
    StringBuilder sb = new StringBuilder(256);
    GetClassName(GetForegroundWindow(), sb, 256);
    string c = sb.ToString();
    return c == "Shell_TrayWnd" || c == "Shell_SecondaryTrayWnd" || c == "Windows.UI.Core.CoreWindow" || c == "NotifyIconOverflowWindow" || c == "TopLevelWindowForOverflowXamlIsland" || c == "ControlCenterWindow";
  }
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
      // Cửa sổ lớn gần phủ màn hình nhưng chừa lề (VS Code kéo gần hết cỡ...): đáy cửa sổ đã lấn vào dải nhân vật đứng (20% dưới màn hình)
      // thì cũng tính là phủ, để nhân vật vào chế độ thu nhỏ thay vì đứng đè lên, thò đầu xuyên qua cửa sổ
      if (w >= sw * 0.8 && hh >= sh * 0.75 && r.B > sh * 0.8) { found = true; return false; }
      return true;
    }, IntPtr.Zero);
    return found;
  }
}
"@
$ours = [uint32]__PID__
$last = ''
$lastShell = ''
$i = 0
while ($true) {
  $t = 'S0'
  if ([FW]::Shell()) { $t = 'S1' }
  if ($t -ne $lastShell) { $lastShell = $t; [Console]::Out.WriteLine($t); [Console]::Out.Flush() }
  if ($i % 2 -eq 0) {
    $s = 'N'
    if ([FW]::Covered($ours)) { $s = 'Z' }
    if ($s -ne $last) { $last = $s; [Console]::Out.WriteLine($s); [Console]::Out.Flush() }
  }
  $i++
  Start-Sleep -Milliseconds 350
}
`;
