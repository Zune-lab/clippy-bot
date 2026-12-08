// Ghi dữ liệu phim vào src/ui/data/ thành nhiều file nhỏ (part-1.js, part-2.js, ...) kèm index.js nạp chúng.
// Dùng chung cho build-film-colors.js (FILMDB) và build-film-looks.js (LOOKS_AI).
const fs = require('fs'), path = require('path');
const DATA = path.join(__dirname, '..', '..', 'src', 'ui', 'data');

function reset(dir) {
  fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(dir)) if (/^(part-\d+|index)\.js$/.test(f)) fs.unlinkSync(path.join(dir, f));
}
const loader = (name, n) => `(function(N){for(var i=1;i<=N;i++)document.write('<script src="ui/data/${name}/part-'+i+'.js"><\\/script>')})(${n});\n`;

// rows: [[tên, năm, '#màu'], ...]
function writeFilmDb(rows, per = 500, base = DATA) {
  const dir = path.join(base, 'film-db'); reset(dir);
  const parts = []; for (let i = 0; i < rows.length; i += per) parts.push(rows.slice(i, i + per));
  const lit = f => `[${JSON.stringify(f[0])},${f[1]},'${f[2]}']`;
  parts.forEach((p, i) => fs.writeFileSync(path.join(dir, `part-${i + 1}.js`), `FILMDB.push(\n${p.map(lit).join(',\n')}\n);\n`));
  fs.writeFileSync(path.join(dir, 'index.js'),
    '/* FILMDB: màu đặc trưng của từng phim thật. Chọn màu nào cũng luôn ra một phim gần nhất, nên không cần bịa */\n' +
    `/* Dữ liệu chia thành các file part-N.js (mỗi file ${per} phim) để dễ mở và sửa. tools/build-film-colors.js tự ghi lại các file này và con số N bên dưới. */\n` +
    'const FILMDB=[];\n' + loader('film-db', parts.length));
  return parts.length;
}

// looks: { "Tên phim": {...diện mạo...}, ... }
function writeLooksAi(looks, per = 300, base = DATA) {
  const dir = path.join(base, 'film-looks-ai'); reset(dir);
  const keys = Object.keys(looks), parts = []; for (let i = 0; i < keys.length; i += per) parts.push(keys.slice(i, i + per));
  parts.forEach((p, i) => fs.writeFileSync(path.join(dir, `part-${i + 1}.js`),
    `Object.assign(LOOKS_AI,{\n${p.map(k => `${JSON.stringify(k)}:${JSON.stringify(looks[k])}`).join(',\n')}\n});\n`));
  fs.writeFileSync(path.join(dir, 'index.js'),
    '/* LOOKS_AI: diện mạo nhân vật chính của từng phim, do build-film-looks.js cho Gemini xem poster rồi mô tả (chạy script thì các file part-N.js tự được điền) */\n' +
    `/* Dữ liệu chia thành các file part-N.js (mỗi file ${per} phim); N=0 nghĩa là chưa có. tools/build-film-looks.js tự ghi lại các file này và con số N bên dưới. */\n` +
    'const LOOKS_AI={};\n' + loader('film-looks-ai', parts.length));
  return parts.length;
}
module.exports = { writeFilmDb, writeLooksAi, DATA };
