// Đo màu chủ đạo của poster phim thật từ TMDB, rồi ghi đè FILMDB trong clippy-app.html
// Cách chạy:  npm i sharp   rồi   TMDB_KEY=khóa_của_bạn node build-film-colors.js [số_trang]
// Mỗi trang = 20 phim, TMDB cho tối đa 500 trang (10.000 phim). Mặc định lấy 100 trang = 2.000 phim phổ biến nhất.
const fs = require('fs'), path = require('path');
for (const d of [path.join(__dirname, '..'), __dirname]) { try { process.loadEnvFile(path.join(d, '.env')); break; } catch (e) {} } // đọc khóa từ file .env cùng thư mục (cần Node 20.12 trở lên), khỏi gõ lại mỗi lần
const sharp = require('sharp');

const USE_JSON = process.argv[2] === '--json'; // --json: dùng lại film-colors.json đã đo, không tải lại từ TMDB
const KEY = process.env.TMDB_KEY;
if (!KEY && !USE_JSON) { console.error('Thiếu TMDB_KEY'); process.exit(1); }
const PAGES = Math.min(500, parseInt(process.argv[2] || '100', 10));
const HTML = path.join(__dirname, '..', 'src', 'clippy-app.html');

const j = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(r.status + ' ' + u); return r.json(); };

// Màu chủ đạo: gom điểm ảnh vào ô 16x16x16, mỗi điểm có trọng số theo độ bão hòa
// (poster hay có nền đen/trắng/xám, nếu không ưu tiên màu rực thì phim nào cũng ra xám)
async function dominant(buf) {
  const { data } = await sharp(buf).resize(48, 72, { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const bins = new Map();
  for (let i = 0; i < data.length; i += 3) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 510;
    const sat = mx === mn ? 0 : (mx - mn) / (255 * (1 - Math.abs(2 * l - 1)) || 1);
    const w = 0.15 + Math.min(1, sat) * (1 - Math.abs(2 * l - 1));
    const k = (r >> 4) << 8 | (g >> 4) << 4 | (b >> 4);
    const o = bins.get(k) || { w: 0, r: 0, g: 0, b: 0 };
    o.w += w; o.r += r * w; o.g += g * w; o.b += b * w; bins.set(k, o);
  }
  let best = null;
  for (const o of bins.values()) if (!best || o.w > best.w) best = o;
  return '#' + [best.r, best.g, best.b].map(v => Math.round(v / best.w).toString(16).padStart(2, '0')).join('');
}

(async () => {
  const out = USE_JSON ? JSON.parse(fs.readFileSync(path.join(__dirname, 'film-colors.json'), 'utf8')) : [];
  for (let p = 1; p <= (USE_JSON ? 0 : PAGES); p++) {
    const d = await j(`https://api.themoviedb.org/3/discover/movie?api_key=${KEY}&sort_by=vote_count.desc&page=${p}`);
    await Promise.all(d.results.filter(m => m.poster_path).map(async (m) => {
      try {
        const img = Buffer.from(await (await fetch('https://image.tmdb.org/t/p/w154' + m.poster_path)).arrayBuffer());
        out.push([m.title, parseInt((m.release_date || '0').slice(0, 4), 10) || 0, await dominant(img)]);
      } catch (e) { /* bỏ qua phim lỗi */ }
    }));
    process.stdout.write(`\rtrang ${p}/${PAGES} · ${out.length} phim`);
  }
  if (!USE_JSON) fs.writeFileSync(path.join(__dirname, 'film-colors.json'), JSON.stringify(out));
  console.log(`\nĐã lưu ${out.length} phim vào film-colors.json`);
  const lit = out.map(f => `[${JSON.stringify(f[0])},${f[1]},'${f[2]}']`).join(',\n');
  let s = fs.readFileSync(HTML, 'utf8');
  const re = /const FILMDB=\[[\s\S]*?\];\r?\n/;
  if (!re.test(s)) throw new Error('Không thấy FILMDB trong ' + HTML + ' (đây là bản cũ: hãy chép clippy-app.html mới nhất vào thư mục này rồi chạy lại)');
  s = s.replace(re, () => `const FILMDB=[\n${lit}];\n`);
  fs.writeFileSync(HTML, s);
  console.log(`\nXong: ${out.length} phim đã ghi vào ${HTML}`);
})();