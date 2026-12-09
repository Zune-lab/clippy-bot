// changelog-commit.js: chạy từ hook commit-msg. Mỗi commit thêm 1 mục ĐÁNH SỐ tiếp theo vào cuối CHANGELOG.md:
//   31. **Sửa** (`file1`, `file2`): nội dung message commit
// Số = số lớn nhất đang có + 1. Danh sách file lấy từ những file đã stage trong commit.
// Quy ước message: "feat: ..." | "fix: ..." | "ui: ..." | "docs: ..." | "chore: ..." | "mochi: ..." (không có tiền tố cũng được).
// File CHANGELOG.md được gộp vào chính commit đó bởi .githooks/post-commit.
// Thêm [skip log] vào message để bỏ qua. Lỗi ở đây chỉ in cảnh báo, không chặn commit.
const fs = require('fs'),
  path = require('path'),
  { execSync } = require('child_process');

const LABEL = {
  feat: 'Thêm',
  fix: 'Sửa',
  ui: 'Giao diện',
  perf: 'Tối ưu',
  refactor: 'Dọn code',
  docs: 'Tài liệu',
  test: 'Test',
  ci: 'CI',
  chore: 'Khác',
};
const IGNORE_FILES = new Set(['CHANGELOG.md', 'package-lock.json']);
const MAX_FILES = 6;

function main() {
  const msgFile = process.argv[2];
  if (!msgFile) return;
  const lines0 = fs
    .readFileSync(msgFile, 'utf8')
    .split(/\r?\n/)
    .filter((l) => !l.startsWith('#'));
  const first = (lines0.find((l) => l.trim()) || '').trim();
  if (!first || /^(Merge|Revert|fixup!|squash!)/.test(first) || /\[skip log\]/i.test(lines0.join(' ')))
    return;

  const m = first.match(/^(\w+)(?:\([^)]*\))?!?:\s*(.+)$/);
  const type = m ? m[1].toLowerCase() : null;
  let text = (m ? m[2] : first).trim();
  const body = lines0
    .slice(lines0.indexOf(first) + 1)
    .map((l) => l.trim())
    .filter(Boolean)
    .join(' ');
  if (body) text += '. ' + body;
  const label = type ? LABEL[type] || type[0].toUpperCase() + type.slice(1) : 'Thay đổi';

  const root = path.resolve(__dirname, '..');
  let files = [];
  try {
    files = execSync('git diff --cached --name-only', { cwd: root, encoding: 'utf8' })
      .split(/\r?\n/)
      .filter((f) => f && !IGNORE_FILES.has(f));
  } catch (_) {}
  const shown = files.slice(0, MAX_FILES).map((f) => '`' + f + '`');
  if (files.length > MAX_FILES) shown.push(`+${files.length - MAX_FILES} file khác`);

  const file = path.join(root, 'CHANGELOG.md');
  const raw = fs.existsSync(file)
    ? fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')
    : '# Lịch sử thay đổi\n';
  const eol = raw.includes('\r\n') ? '\r\n' : '\n';
  const lines = raw.split(/\r?\n/);
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  // commit --amend chỉ sửa message (không có file mới được stage): thay mục cuối, giữ số và danh sách file cũ
  const last = lines[lines.length - 1] || '';
  let fileText = shown.length ? ' (' + shown.join(', ') + ')' : '';
  if (!files.length && /^\d+\.\s/.test(last)) {
    const k = last.match(/^\d+\.\s\*\*[^*]*\*\*( \(.*?\))?: /);
    if (k && k[1]) fileText = k[1];
    lines.pop();
  } else if (last.endsWith(text)) return;
  let n = 0;
  for (const l of lines) {
    const k = l.match(/^(\d+)\.\s/);
    if (k) n = Math.max(n, +k[1]);
  }
  n++;

  const d = new Date(),
    p2 = (x) => String(x).padStart(2, '0');
  const day = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const heads = lines.filter((l) => /^### \d{4}-\d{2}-\d{2}$/.test(l));
  if (heads[heads.length - 1] !== `### ${day}`) lines.push('', `### ${day}`);
  lines.push(`${n}. **${label}**${fileText}: ${text}`);

  fs.writeFileSync(file, lines.join(eol) + eol);
  // Không `git add` ở đây: hook commit-msg chạy quá muộn để file vào commit này.
  // Hook post-commit sẽ gộp CHANGELOG.md vào commit vừa tạo (amend).
}
try {
  main();
} catch (e) {
  console.warn('Bỏ qua ghi CHANGELOG:', e.message);
}
