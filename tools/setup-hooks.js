// setup-hooks.js: bật thư mục hook .githooks (hook commit-msg/post-commit ghi CHANGELOG.md sau mỗi commit).
// Git KHÔNG tự bật hook nằm trong repo: máy nào chưa chạy lệnh này thì commit sẽ không ghi changelog.
// Chạy tự động khi `npm install` (prepare) và mỗi lần `npm start` (prestart), nên máy mới clone hay mới pull đều tự có.
// Không có git, không phải repo git, hoặc đã dùng thư mục hook khác thì bỏ qua, không báo lỗi.
const { execFileSync } = require('child_process'),
  path = require('path');
const root = path.resolve(__dirname, '..');
const git = (...a) =>
  execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
try {
  if (git('config', '--get', 'core.hooksPath')) process.exit(0); // đã đặt (của mình hoặc của công cụ khác): giữ nguyên
} catch (_) {
  /* chưa đặt: git config --get trả mã 1 */
}
try {
  git('config', 'core.hooksPath', '.githooks');
  console.log('Đã bật hook .githooks: CHANGELOG.md sẽ tự cập nhật mỗi lần commit.');
} catch (_) {
  /* không có git hoặc không phải repo */
}
