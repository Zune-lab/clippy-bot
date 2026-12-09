/* Phím tắt Windows thông dụng, biết sẵn */
import { late } from '../../core/late';
/* phím tắt thông dụng: biết sẵn, khỏi phải dạy */
const KEYS: [string, string, string[]][] = [
  ['Ctrl+C', 'sao chép (copy)', ['copy', 'sao chep']],
  ['Ctrl+X', 'cắt (cut)', ['cut', 'cat']],
  ['Ctrl+V', 'dán (paste)', ['paste', 'dan']],
  ['Ctrl+Z', 'hoàn tác (undo)', ['undo', 'hoan tac']],
  ['Ctrl+Y', 'làm lại (redo)', ['redo', 'lam lai']],
  ['Ctrl+A', 'chọn tất cả', ['chon tat ca', 'select all']],
  ['Ctrl+S', 'lưu (save)', ['save', 'luu']],
  ['Ctrl+F', 'tìm kiếm (find)', ['find', 'tim kiem']],
  ['Ctrl+P', 'in (print)', ['print', 'in']],
  ['Ctrl+T', 'mở tab mới', ['tab moi', 'new tab']],
  ['Ctrl+W', 'đóng tab', ['dong tab', 'close tab']],
  ['Alt+Tab', 'chuyển cửa sổ', ['chuyen cua so', 'switch window']],
  ['Win+D', 'hiện màn hình nền', ['man hinh nen', 'desktop']],
  ['Win+L', 'khóa máy', ['khoa may', 'lock']],
  ['Win+Shift+S', 'chụp màn hình vùng chọn', ['chup man hinh', 'screenshot']],
  ['Ctrl+Shift+Esc', 'mở Task Manager', ['task manager']],
];
export function keyAnswer(s) {
  const n = ' ' + late.nz(s) + ' ';
  for (const [k, d] of KEYS) if (n.includes(' ' + late.nz(k) + ' ')) return k + ' là phím tắt ' + d + '.';
  if (!/ (phim|to hop|shortcut|bam|nhan|lenh) /.test(n)) return null;
  for (const [k, d, w] of KEYS)
    if (w.some((x) => n.includes(' ' + x + ' '))) return 'Phím tắt ' + d + ' là ' + k + '.';
  return null;
}
