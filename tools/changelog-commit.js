// changelog-commit.js: chạy từ hook commit-msg, thêm 1 dòng vào CHANGELOG.md theo message commit.
// Quy ước: "feat: ..." | "fix: ..." | "ui: ..." | "docs: ..." | "chore: ..." | "mochi: ..." ...
// Thêm [skip log] vào message để bỏ qua. Lỗi ở đây chỉ in cảnh báo, không chặn commit.
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');

const LABEL = { feat: 'Thêm', fix: 'Sửa', ui: 'Giao diện', perf: 'Tối ưu', refactor: 'Dọn code', docs: 'Tài liệu', test: 'Test', ci: 'CI', chore: 'Khác' };
const SKIP_TYPES = new Set(['docs', 'chore', 'ci', 'test']);   // bỏ khỏi changelog (đổi nếu muốn ghi hết)

function main() {
  const msgFile = process.argv[2];
  if (!msgFile) return;
  const first = fs.readFileSync(msgFile, 'utf8').split(/\r?\n/).find(l => l.trim() && !l.startsWith('#')) || '';
  if (!first || /^(Merge|Revert|fixup!|squash!)/.test(first) || /\[skip log\]/i.test(first)) return;

  const m = first.match(/^(\w+)(?:\([^)]*\))?!?:\s*(.+)$/);
  const type = m ? m[1].toLowerCase() : null;
  const text = (m ? m[2] : first).trim();
  if (type && SKIP_TYPES.has(type)) return;
  const label = type ? (LABEL[type] || type[0].toUpperCase() + type.slice(1)) : null;

  const file = path.resolve(__dirname, '..', 'CHANGELOG.md');
  const raw = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  const eol = raw.includes('\r\n') ? '\r\n' : '\n';
  const lines = raw.split(/\r?\n/);
  const d = new Date(), p2 = n => String(n).padStart(2, '0');
  const day = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const entry = '- ' + (label ? `${label}: ` : '') + text;
  if (lines.includes(entry)) return;

  let h = lines.findIndex(s => s.trim() === '## Nhật ký thay đổi');
  if (h < 0) { lines.push('', '## Nhật ký thay đổi'); h = lines.length - 1; }
  let i = lines.findIndex((s, k) => k > h && s.trim() === `### ${day}`);
  if (i < 0) { lines.splice(h + 1, 0, '', `### ${day}`); i = h + 2; }
  let end = i + 1;
  while (end < lines.length && lines[end].startsWith('- ')) end++;
  lines.splice(end, 0, entry);
  fs.writeFileSync(file, lines.join(eol));
  execSync('git add CHANGELOG.md', { cwd: path.dirname(file), stdio: 'ignore' });
}
try { main(); } catch (e) { console.warn('Bỏ qua ghi CHANGELOG:', e.message); }
