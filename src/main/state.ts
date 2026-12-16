// Trạng thái dùng chung của tiến trình chính (trước đây là các biến `let` rải rác trong main.js).
import type { BrowserWindow, Tray } from 'electron';
import type { ChildProcess } from 'child_process';

// dock: lúc có cửa sổ phóng to thì nhân vật 'mini' (thu nhỏ xuống thanh tác vụ), 'hide' (ẩn) hoặc 'keep' (giữ nguyên)
export interface Settings {
  size: 's' | 'm' | 'l';
  zone: 'all' | 'right' | 'left';
  dock: 'mini' | 'hide' | 'keep';
}
export const DEFAULTS: Settings = { size: 'm', zone: 'all', dock: 'mini' };

export interface Geometry {
  rect: { x: number; y: number; width: number; height: number };
  ground: number;
}

export const state = {
  win: null as BrowserWindow | null,
  tray: null as Tray | null,
  S: { ...DEFAULTS } as Settings,
  geo: null as Geometry | null,
  // trạng thái cửa sổ đang dùng (đọc từ PowerShell, chỉ Windows)
  fg: 'N' as 'N' | 'Z', // 'Z' = đang có cửa sổ phóng to / phủ gần hết màn hình (ở bất kỳ lớp nào), 'N' = không
  shell: false, // đang bấm vào thanh tác vụ / Start / tìm kiếm / đồng hồ
  manualDock: false, // bấm tay trong menu
  autoHidden: false, // đang tự ẩn vì chế độ dock = hide
  fgTimer: null as NodeJS.Timeout | null,
  watcher: null as ChildProcess | null,
  watchRestarts: 0,
  // chuột và focus
  passThrough: true, // chuột đang xuyên qua cửa sổ này (do renderer báo)
  panelOpen: false, // đang mở khung chat/cài đặt AI/chủ đề (do trang báo qua need-focus)
  quitting: false,
  hook: null as { stop(): void } | null,
};
