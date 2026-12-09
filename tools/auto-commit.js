// auto-commit.js: tự add + tự đặt message + commit (hook commit-msg sẽ ghi tiếp vào CHANGELOG).
//   node tools/auto-commit.js                  commit 1 lần ngay bây giờ
//   node tools/auto-commit.js "fix: lỗi X"     commit 1 lần với message của bạn
//   node tools/auto-commit.js --watch          theo dõi thư mục, tự commit khi bạn ngừng sửa file 60 giây
//   thêm --quiet=30 để đổi thời gian chờ (giây), --push để push sau mỗi commit
// Có chốt an toàn: nhiều hơn 80 file thay đổi cùng lúc thì dừng lại (thêm --force để bỏ qua).
const { spawnSync } = require('child_process'),
  fs = require('fs'),
  path = require('path');
const root = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const flag = (n) => args.some((a) => a === '--' + n);
const opt = (n, d) => {
  const a = args.find((a) => a.startsWith('--' + n + '='));
  return a ? a.split('=')[1] : d;
};
const custom = args
  .filter((a) => !a.startsWith('--'))
  .join(' ')
  .trim();
const git = (...a) => spawnSync('git', a, { cwd: root, encoding: 'utf8' });

const TYPES = [
  [/^\.github\//, 'ci'],
  [/^src\/test\//, 'test'],
  [/^(README|CHANGELOG)\.md$|^docs\//, 'docs'],
  [/^src\/characters\//, 'mochi'],
  [/\.css$|clippy-app\.html$/, 'ui'],
  [/^tools\/|^package(-lock)?\.json$|^\.githooks\//, 'chore'],
];
function guessMessage(rows) {
  const verb = { A: 'thêm', M: 'sửa', D: 'xóa', R: 'đổi tên' };
  const types = rows.map((r) => (TYPES.find(([re]) => re.test(r.file)) || [0, 'update'])[1]);
  const count = {};
  types.forEach((t) => (count[t] = (count[t] || 0) + 1));
  const type = Object.keys(count).sort((a, b) => count[b] - count[a])[0];
  const parts = rows.slice(0, 3).map((r) => `${verb[r.s] || 'sửa'} ${path.basename(r.file)}`);
  return `${type}: ${parts.join(', ')}` + (rows.length > 3 ? ` (+${rows.length - 3} file khác)` : '');
}

function commitOnce() {
  if (!git('status', '--porcelain').stdout.trim()) return console.log('Không có gì để commit.');
  git('add', '-A');
  const rows = git('diff', '--cached', '--name-status')
    .stdout.split(/\r?\n/)
    .filter(Boolean)
    .map((l) => {
      const p = l.split('\t');
      return { s: p[0][0], file: p[p.length - 1] };
    })
    .filter((r) => r.file !== 'CHANGELOG.md' || custom);
  if (!rows.length) return console.log('Chỉ có CHANGELOG.md thay đổi, bỏ qua.');
  if (rows.length > 80 && !flag('force')) {
    git('reset', '-q');
    return console.error(
      `Có ${rows.length} file thay đổi, nhiều bất thường. Kiểm tra bằng "git status" rồi chạy lại với --force nếu đúng.`,
    );
  }
  const msg = custom || guessMessage(rows);
  const r = git('commit', '-m', msg);
  if (r.status !== 0) return console.error('Commit lỗi:', (r.stderr || r.stdout).trim());
  console.log('Đã commit:', msg);
  if (flag('push')) {
    const p = git('push');
    console.log(p.status === 0 ? 'Đã push.' : 'Push lỗi: ' + (p.stderr || '').trim());
  }
}

if (!flag('watch')) {
  commitOnce();
  process.exit(0);
}
const wait = Math.max(5, +opt('quiet', 60)) * 1000;
let timer = null;
console.log(
  `Đang theo dõi ${root}. Tự commit khi bạn ngừng sửa file ${wait / 1000} giây. Nhấn Ctrl+C để dừng.`,
);
fs.watch(root, { recursive: true }, (_, f) => {
  if (
    !f ||
    /(^|[\\/])(\.git|node_modules|dist|tmp|backup)([\\/]|$)/.test(f) ||
    /\.(bak|patch)$|\.readme-snapshot\.json$/.test(f)
  )
    return;
  clearTimeout(timer);
  timer = setTimeout(commitOnce, wait);
});
