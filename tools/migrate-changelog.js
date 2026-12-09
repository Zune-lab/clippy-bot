// migrate-changelog.js: chạy MỘT LẦN để đưa CHANGELOG.md sang kiểu đánh số.
// - Xóa các khối gạch đầu dòng tự sinh ở đầu mục "Nhật ký thay đổi" (in ra màn hình để bạn xem lại).
// - Thêm các mục 31..39 (các thay đổi từ 2026-12-09) vào cuối file. Chạy lại lần nữa sẽ không làm gì.
// Chạy: node tools/migrate-changelog.js
const fs = require('fs'),
  path = require('path');
const ENTRIES = [
  '31. **Đưa cấu trúc thư mục mới lên repo** (`src/clippy-app.html`, `src/ui/css`, `src/ui/js`, `src/ui/data`, `src/ui/fonts`, `tools`): commit "update folder + mochi", đưa bản đã chia nhỏ ở mục 29 và cập nhật Mochi lên GitHub.',
  '32. **Thêm CI trên GitHub Actions** (`.github/workflows/ci.yml`, `package.json`, `test/parser.test.js`): mỗi lần push lên `main` hoặc mở pull request, chạy trên Windows: kiểm tra cú pháp mọi file `.js` rồi chạy `npm test` (test bộ đọc ngày giờ tiếng Việt).',
  '33. **Mochi đi và chạy giống mèo** (`src/characters/mochi-cat.js`, `src/characters/mochi-walk.js`, `src/ui/js/pet/behaviour.js`): vẽ lại dáng đi 8 khung (từng chân một), thêm dáng chạy phi nước đại 8 khung, tốc độ chạy 130px/giây.',
  '34. **Sửa Mình nhí tự mặc đồ Dune** (`src/clippy-app.html`, `src/ui/js/app/theme-panel.js`, `src/ui/js/themes/engine.js`): trang phục theo chủ đề giờ tắt sẵn, mặc định áo xanh; chỉ đổi khi tick "Nhân vật và avatar đổi màu theo chủ đề".',
  '35. **Viết lại README, tách nhật ký sang CHANGELOG.md** (`README.md`, `CHANGELOG.md`, `docs/minh-nhi.png`, `docs/mochi.gif`): README ngắn gọn có ảnh minh họa; sau đó bổ sung lệnh nhanh, liquid glass và các mẫu ngày giờ mới.',
  '36. **Hiểu ngày giờ tiếng Việt tốt hơn và thêm lệnh nhanh** (`src/ui/js/calendar/parser.js`, `src/ui/js/commands/extra.js`, `src/ui/js/commands/go.js`, `src/ui/js/agent/core.js`, `src/ui/js/agent/local.js`, `src/main.js`, +4 file khác): hiểu "30 phút nữa", "2 tiếng nữa", thứ viết bằng chữ, "cuối tuần", "15 tháng 1", "9h kém 15", "tối nay", "chiều mai". Lệnh nhanh không cần AI: hẹn giờ, pomodoro, ghi chú, tính toán, mở web/ứng dụng, lệnh gõ tắt bằng "/". Thêm `test/commands.test.js`, mở rộng `test/parser.test.js`.',
  '37. **Giao diện liquid glass, đợt 1** (`src/ui/css/motion.css`, `src/ui/js/app/liquid.js`, `src/clippy-app.html`): nút nảy kiểu lò xo, gợn sóng khi bấm, vệt sáng theo chuột, hiệu ứng mở/đóng khung chat, cài đặt và lịch.',
  '38. **Bỏ tự ghi nhật ký mỗi lần `npm start`** (`package.json`): gỡ `prestart`; chỉ ghi khi chạy `npm run log`.',
  '39. **Liquid glass thật cho khung chat và các nút** (`src/ui/css/liquid-glass.css`, `src/clippy-app.html`): khung chat dựng bằng bộ lọc SVG, thân khung nối với giọt đuôi bằng cổ mềm và có viền kính dày (sáng trên-trái, hắt lại dưới-phải); khung đặc (`--ga:1`) vì cửa sổ trong suốt không làm mờ được màn hình thật. Nút gợi ý, Gửi, Có/Không, huy hiệu, đóng/xóa thành viên kính; ô nhập thành máng lõm.',
];
const file = path.resolve(__dirname, '..', 'CHANGELOG.md');
const raw = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
const eol = raw.includes('\r\n') ? '\r\n' : '\n';
const lines = raw.split(/\r?\n/);
let max = 0;
for (const l of lines) {
  const k = l.match(/^(\d+)\.\s/);
  if (k) max = Math.max(max, +k[1]);
}
if (max >= 31) {
  console.log('CHANGELOG đã có mục ' + max + ', không cần chuyển.');
  process.exit(0);
}

const h = lines.findIndex((l) => l.trim() === '## Nhật ký thay đổi');
if (h < 0) {
  console.error('Không thấy mục "## Nhật ký thay đổi".');
  process.exit(1);
}
let end = lines.findIndex(
  (l, i) => i > h && (/^###\s*$/.test(l) || /^### 2026-11-27/.test(l) || /^\d+\.\s/.test(l)),
);
if (end < 0) end = lines.length;
const removed = lines.slice(h + 1, end).filter((l) => l.trim());
if (removed.length) {
  console.log('Đã xóa các dòng tự sinh ở đầu file:');
  removed.forEach((l) => console.log('  ' + l));
}
lines.splice(h + 1, end - h - 1, '');
while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
lines.push('', '### 2026-12-09', '', ...ENTRIES);
fs.writeFileSync(file, lines.join(eol) + eol);
console.log('Đã thêm mục 31..39 vào cuối CHANGELOG.md. Commit kế tiếp sẽ là mục 40.');
