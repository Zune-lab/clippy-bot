// release-notes.js: lấy 10 mục đánh số mới nhất trong CHANGELOG.md làm ghi chú phát hành -> release-notes.md
const fs = require('fs'),
  path = require('path');
const root = path.resolve(__dirname, '..');
const entries = fs
  .readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8')
  .split(/\r?\n/)
  .filter((l) => /^\d+\.\s/.test(l));
const body = entries.length ? entries.slice(-10).reverse().join('\n') : 'Xem CHANGELOG.md.';
fs.writeFileSync(path.join(root, 'release-notes.md'), '## Thay đổi gần đây\n\n' + body + '\n');
console.log('Đã soạn release-notes.md (' + Math.min(10, entries.length) + ' mục).');
