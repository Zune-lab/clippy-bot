// Cho Gemini (gói miễn phí của Google) XEM poster từng phim và mô tả diện mạo nhân vật chính (da, tóc, áo, quần, giày, mắt, phụ kiện),
// rồi ghi vào LOOKS_AI (src/ui/data/film-looks-ai/). Chỉ ghi những gì nhìn thấy trên poster; chỗ nào không thấy thì để trống (app tự đổi màu thay vì bịa).
//
// Chạy thử 10 phim trước (rẻ, để xem chất lượng):
//   Lấy khóa Gemini miễn phí ở aistudio.google.com (Get API key). Không cần thẻ.
//   PowerShell:  $env:TMDB_KEY="..."; $env:GEMINI_API_KEY="..."; node build-film-looks.js --test
// Chạy thật (mặc định 100 trang = 2.000 phim, cùng danh sách với build-film-colors.js):
//   node build-film-looks.js 100
// Gói miễn phí có giới hạn số lượt mỗi phút và mỗi ngày. Script chạy chậm, gặp giới hạn thì tự chờ rồi thử lại.
// Hết hạn mức ngày thì tắt đi, hôm sau chạy lại: script đọc film-looks.json và bỏ qua phim đã làm xong.
// Nếu báo lỗi 404 về tên model, đặt $env:GEMINI_MODEL="tên_model_khác" (xem danh sách ở ai.google.dev/gemini-api/docs/models).
const fs = require('fs'),
  path = require('path');
for (const d of [path.join(__dirname, '..'), __dirname]) {
  try {
    process.loadEnvFile(path.join(d, '.env'));
    break;
  } catch (e) {}
} // đọc khóa từ file .env cùng thư mục (cần Node 20.12 trở lên), khỏi gõ lại mỗi lần

const TMDB = process.env.TMDB_KEY,
  GKEY = process.env.GEMINI_API_KEY;
if (!TMDB || !GKEY) {
  console.error('Thiếu TMDB_KEY hoặc GEMINI_API_KEY');
  process.exit(1);
}
const TEST = process.argv.includes('--test');
const RETRY = process.argv.includes('--retry-null'); // làm lại các phim đang bị ghi là trống
const PAGES = TEST ? 1 : Math.min(500, parseInt(process.argv.find((a) => /^\d+$/.test(a)) || '100', 10));
const STORE = path.join(__dirname, 'film-looks.json'),
  MODEL = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite-preview',
  GAP_MS = 5000; // ~12 lượt/phút cho an toàn với gói miễn phí
const ACC = ['none', 'hat', 'crown', 'sunglasses', 'hood', 'scarf', 'cape', 'headband'];
const HEX = /^#[0-9a-fA-F]{6}$/;
const stat = { ok: 0, none: 0, err: 0 };
let lastRaw = '';
// ghi lại câu trả lời gốc của những phim hỏng để xem model trả về gì
const dbg = (k, why) =>
  fs.appendFileSync(
    path.join(__dirname, 'film-looks-debug.log'),
    `${k}\t${why}\t${lastRaw.slice(0, 400).replace(/\s+/g, ' ')}\n`,
  );
// chấp nhận cả '#abc', 'aabbcc' (model hay viết lệch dạng), trả về '#rrggbb' hoặc null
const hex6 = (v) => {
  if (typeof v !== 'string') return null;
  v = v.trim();
  if (!v.startsWith('#')) v = '#' + v;
  if (/^#[0-9a-f]{3}$/i.test(v)) v = '#' + [...v.slice(1)].map((c) => c + c).join('');
  return HEX.test(v) ? v.toLowerCase() : null;
};

const PROMPT = `This is a movie poster. Look at the MAIN character shown on it (a person or humanoid) and return ONLY ONE single JSON object (never an array, even if several characters are shown: pick the most prominent one), no other text:
{"skin":"#rrggbb","hair":"#rrggbb","top":"#rrggbb","bottom":"#rrggbb","shoes":"#rrggbb","eyes":"#rrggbb","accessory":"none","accColor":"#rrggbb"}
Rules:
- Describe only what is clearly visible on the poster. Use null for any field you cannot see. Never guess from your memory of the film.
- If there is no human or humanoid character on the poster, return {} .
- "hair": use "none" if the character is bald. Colors are the real colors of the character, not the poster tint.
- "accessory": the single most iconic visible item, one of: ${ACC.join(', ')}. "accColor" is its color (null if none).`;

const j = async (u, o) => {
  const r = await fetch(u, o);
  if (!r.ok) throw new Error(r.status + ' ' + (await r.text()).slice(0, 200));
  return r.json();
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// lấy object JSON đầu tiên trong câu trả lời, kể cả khi model viết thêm chữ phía sau
function firstJson(txt) {
  try {
    return JSON.parse(txt);
  } catch (e) {}
  let depth = 0,
    start = -1;
  for (let i = 0; i < txt.length; i++) {
    if (txt[i] === '{') {
      if (depth++ === 0) start = i;
    } else if (txt[i] === '}' && depth > 0 && --depth === 0) {
      try {
        return JSON.parse(txt.slice(start, i + 1));
      } catch (e) {
        start = -1;
      }
    }
  }
  return null;
}

async function describe(buf) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
  for (let t = 0; t < 6; t++) {
    let r;
    try {
      r = await fetch(url, {
        method: 'POST',
        headers: { 'x-goog-api-key': GKEY, 'content-type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { inline_data: { mime_type: 'image/jpeg', data: buf.toString('base64') } },
                { text: PROMPT },
              ],
            },
          ],
          generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 2048 },
        }),
      });
    } catch (e) {
      await sleep(5000 * (t + 1));
      continue;
    } // lỗi mạng thoáng qua: chờ rồi thử lại
    if (r.status === 429 || r.status >= 500) {
      await sleep(30000 * (t + 1));
      continue;
    } // chạm giới hạn: chờ rồi thử lại
    if (!r.ok) throw new Error(r.status + ' ' + (await r.text()).slice(0, 200));
    const d = await r.json();
    const txt = (d.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
    lastRaw = txt;
    let o = firstJson(txt);
    if (Array.isArray(o)) o = o.find((x) => x && typeof x === 'object' && !Array.isArray(x)) || null; // model trả mảng nhiều nhân vật: lấy nhân vật đầu tiên
    if (!o) throw new Error('không đọc được JSON từ câu trả lời (phim này sẽ được thử lại ở lần chạy sau)');
    return o;
  }
  throw new Error('hết lượt thử (có thể đã hết hạn mức ngày, hãy chạy lại hôm sau)');
}

// chỉ giữ giá trị hợp lệ; trường nào hỏng thì bỏ (app sẽ đổi màu thay vì dùng dữ liệu xấu)
function clean(o) {
  const r = {};
  for (const k of ['skin', 'top', 'bottom', 'shoes', 'eyes']) {
    const h = hex6(o[k]);
    if (h) r[k] = h;
  }
  if (String(o.hair).toLowerCase() === 'none') r.hair = 'none';
  else {
    const h = hex6(o.hair);
    if (h) r.hair = h;
  }
  const acc = String(o.accessory || '').toLowerCase();
  if (ACC.includes(acc) && acc !== 'none') {
    r.accessory = acc;
    const h = hex6(o.accColor);
    if (h) r.accColor = h;
  }
  return Object.keys(r).length ? r : null;
}

(async () => {
  const store = fs.existsSync(STORE) ? JSON.parse(fs.readFileSync(STORE, 'utf8')) : {};
  let n = 0;
  for (let p = 1; p <= PAGES; p++) {
    const d = await j(
      `https://api.themoviedb.org/3/discover/movie?api_key=${TMDB}&sort_by=vote_count.desc&page=${p}`,
    );
    const todo = d.results
      .filter((m) => m.poster_path)
      .slice(0, TEST ? 10 : 99)
      .map((m) => ({
        key: `${m.title}|${parseInt((m.release_date || '0').slice(0, 4), 10) || 0}`,
        path: m.poster_path,
      }))
      .filter((m) => !(m.key in store) || (RETRY && store[m.key] === null));
    for (const m of todo) {
      // tuần tự, cách nhau GAP_MS
      try {
        const img = Buffer.from(
          await (await fetch('https://image.tmdb.org/t/p/w342' + m.path)).arrayBuffer(),
        );
        lastRaw = '';
        const c = clean(await describe(img));
        store[m.key] = c;
        if (c) stat.ok++;
        else {
          stat.none++;
          dbg(m.key, 'không có dữ liệu hợp lệ');
        }
        if (TEST) console.log(m.key, JSON.stringify(c));
        fs.writeFileSync(STORE, JSON.stringify(store));
      } catch (e) {
        console.error('\nlỗi', m.key, e.message.slice(0, 160));
        stat.err++;
        dbg(m.key, 'lỗi: ' + e.message.slice(0, 100));
        if (/^(404|400|401|403)/.test(e.message)) {
          console.error(
            '\nLỗi cấu hình (model hoặc khóa), dừng lại để khỏi chạy vô ích. Đổi GEMINI_MODEL trong .env rồi chạy lại.',
          );
          process.exit(1);
        }
      }
      await sleep(GAP_MS);
    }
    fs.writeFileSync(STORE, JSON.stringify(store));
    n = Object.values(store).filter(Boolean).length;
    process.stdout.write(
      `\rtrang ${p}/${PAGES} · tổng ${n} phim có diện mạo · lượt này: ${stat.ok} được, ${stat.none} trống, ${stat.err} lỗi`,
    );
  }
  if (TEST) {
    console.log(
      '\nChạy thử xong, chưa ghi vào dữ liệu của app. Ưng chất lượng thì chạy: node build-film-looks.js 100',
    );
    return;
  }
  const lit = {};
  for (const k in store) if (store[k]) lit[k] = store[k];
  const nfiles = require('./lib/write-data').writeLooksAi(lit);
  console.log(
    `\nXong: ${Object.keys(lit).length} phim đã ghi vào src/ui/data/film-looks-ai/ (${nfiles} file)`,
  );
})();
