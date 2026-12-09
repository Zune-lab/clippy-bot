// Kiểm tra chất lượng film-looks.json: bao nhiêu phim có dữ liệu, trường nào hay thiếu, phụ kiện nào hay gặp, giá trị nào đáng ngờ.
// Chạy: node check-film-looks.js
const fs = require('fs'),
  path = require('path');
const d = JSON.parse(fs.readFileSync(path.join(__dirname, 'film-looks.json'), 'utf8'));
const keys = Object.keys(d),
  ok = keys.filter((k) => d[k]),
  nul = keys.length - ok.length;
console.log(
  `Tổng ${keys.length} phim đã xử lý: ${ok.length} có diện mạo, ${nul} trống (poster không có nhân vật hoặc dữ liệu không hợp lệ)`,
);
const f = {};
ok.forEach((k) => Object.keys(d[k]).forEach((x) => (f[x] = (f[x] || 0) + 1)));
console.log('\nSố phim có từng trường:');
Object.entries(f)
  .sort((a, b) => b[1] - a[1])
  .forEach(([k, v]) => console.log(' ', k.padEnd(10), v, `(${Math.round((v / ok.length) * 100)}%)`));
const acc = {};
ok.forEach((k) => {
  const a = d[k].accessory || 'none';
  acc[a] = (acc[a] || 0) + 1;
});
console.log('\nPhụ kiện:', JSON.stringify(acc));
const lum = (h) => {
  const n = parseInt(h.slice(1), 16);
  return 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
};
const sus = ok.filter((k) => d[k].skin && (lum(d[k].skin) < 40 || lum(d[k].skin) > 250));
console.log(`\nMàu da quá tối/quá sáng (đáng ngờ, trừ nhân vật hoạt hình/giả tưởng): ${sus.length}`);
sus.slice(0, 15).forEach((k) => console.log('  ', k, d[k].skin));
console.log('\n10 phim ngẫu nhiên để xem bằng mắt:');
ok.sort(() => Math.random() - 0.5)
  .slice(0, 10)
  .forEach((k) => console.log(' ', k, JSON.stringify(d[k])));
