// log-change.js: so với lần chạy trước, ghi các file đã sửa/thêm/xóa vào mục "Nhật ký thay đổi" trong CHANGELOG.md.
// Thay cho log-change.ps1 (bản PowerShell bị lỗi trên máy thiếu cmdlet Get-FileHash). Chỉ cần Node, chạy được trên mọi máy.
// Chạy: npm run log            (hoặc: npm run log -- "ghi chú thêm vào mục nhật ký")
// Lỗi ở đây chỉ in cảnh báo, không bao giờ chặn `npm start`.
const fs = require('fs'),
  path = require('path'),
  crypto = require('crypto');

function main() {
  const root = path.resolve(__dirname, '..');
  const readme = path.join(root, 'CHANGELOG.md'),
    snap = path.join(root, '.readme-snapshot.json');
  const EXT = new Set(['.js', '.html', '.css', '.json', '.yml', '.ps1', '.txt']);
  const SKIP_DIR = new Set(['node_modules', 'dist', '.git', 'tmp', 'backup', 'tools.bak']);
  const SKIP_FILE = new Set(['package-lock.json', '.readme-snapshot.json']);

  const now = {};
  (function walk(dir) {
    for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, d.name);
      if (d.isDirectory()) {
        if (!SKIP_DIR.has(d.name)) walk(p);
      } else if (EXT.has(path.extname(d.name).toLowerCase()) && !SKIP_FILE.has(d.name)) {
        now[path.relative(root, p).split(path.sep).join('/')] = crypto
          .createHash('sha1')
          .update(fs.readFileSync(p))
          .digest('hex')
          .toUpperCase();
      }
    }
  })(root);

  const note = process.argv.slice(2).join(' ').trim();
  const first = !fs.existsSync(snap);
  const added = [],
    changed = [],
    removed = [];
  if (!first) {
    const old = JSON.parse(fs.readFileSync(snap, 'utf8').replace(/^\uFEFF/, ''));
    for (const k of Object.keys(now)) {
      if (!(k in old)) added.push(k);
      else if (old[k] !== now[k]) changed.push(k);
    }
    for (const k of Object.keys(old)) if (!(k in now)) removed.push(k);
  }
  const save = () => fs.writeFileSync(snap, JSON.stringify(now, null, 4));
  if (first && !note) {
    save();
    console.log('Đã tạo mốc ban đầu (chưa ghi CHANGELOG). Từ lần sau sẽ ghi các file đã đổi.');
    return;
  }
  if (!(added.length + changed.length + removed.length) && !note) {
    console.log('Không có thay đổi.');
    return;
  }

  const d = new Date(),
    p2 = (n) => String(n).padStart(2, '0');
  const e = [
    '',
    `### ${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}`,
  ];
  if (note) e.push(note);
  for (const k of changed.sort()) e.push('- sửa: `' + k + '`');
  for (const k of added.sort()) e.push('- thêm: `' + k + '`');
  for (const k of removed.sort()) e.push('- xóa: `' + k + '`');

  const hdr = '## Nhật ký thay đổi';
  const text = fs.existsSync(readme) ? fs.readFileSync(readme, 'utf8').replace(/^\uFEFF/, '') : '';
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(/\r?\n/);
  if (lines.length && lines[lines.length - 1] === '') lines.pop();
  let i = lines.findIndex((s) => s.trim() === hdr);
  if (i < 0) {
    lines.push('', hdr);
    i = lines.length - 1;
  }
  lines.splice(i + 1, 0, ...e);
  fs.writeFileSync(readme, lines.join(eol) + eol);
  save();
  console.log(`Đã ghi CHANGELOG.md: sửa ${changed.length}, thêm ${added.length}, xóa ${removed.length}.`);
}
try {
  main();
} catch (err) {
  console.warn('Bỏ qua bước ghi nhật ký CHANGELOG (không ảnh hưởng app):', err.message);
}
