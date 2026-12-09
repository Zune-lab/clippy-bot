// build.js: biên dịch src/**/*.ts -> out/**/*.js (esbuild, giữ nguyên cấu trúc thư mục) và chép tài nguyên (html, css, fonts, dữ liệu phim).
// - Tiến trình chính (main, preload, open-list, thư mục main/): CommonJS, vì Electron nạp bằng require.
// - Giao diện (ui/js, characters): giữ dạng script thường (không import/export), nạp bằng thẻ <script> như trước.
// Kiểm tra kiểu: `npm run typecheck`. File này chỉ chuyển đổi, không kiểm tra kiểu nên rất nhanh.
// Dùng: node tools/build.js [--watch]
const fs = require('fs'), path = require('path');
const esbuild = require('esbuild');

const root = path.resolve(__dirname, '..');
const SRC = path.join(root, 'src'), OUT = path.join(root, 'out');
const isNode = (rel) => /^(main|preload|open-list)\.ts$/.test(rel) || ['main', 'test'].some((d) => rel.startsWith(d + path.sep));

function walk(dir, list = []) {
  for (const n of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, n.name);
    n.isDirectory() ? walk(p, list) : list.push(p);
  }
  return list;
}

async function buildFile(file) {
  const rel = path.relative(SRC, file), dest = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (file.endsWith('.d.ts')) return;
  if (file.endsWith('.ts')) {
    const code = fs.readFileSync(file, 'utf8');
    const r = await esbuild.transform(code, {
      loader: 'ts', sourcefile: rel, target: 'chrome140', // Electron 45 = Chromium mới, không cần hạ cấp cú pháp
      format: isNode(rel) ? 'cjs' : undefined,
    });
    fs.writeFileSync(dest.replace(/\.ts$/, '.js'), r.code);
  } else fs.copyFileSync(file, dest);
}

async function buildAll() {
  fs.rmSync(OUT, { recursive: true, force: true });
  const files = walk(SRC);
  await Promise.all(files.map(buildFile));
  return files.length;
}

(async () => {
  const t = Date.now(), n = await buildAll();
  console.log(`build: ${n} file -> out/ (${Date.now() - t} ms)`);
  if (process.argv.includes('--watch')) {
    let busy = false;
    fs.watch(SRC, { recursive: true }, async (_e, name) => {
      if (busy || !name) return; busy = true;
      try { await buildFile(path.join(SRC, name)); console.log('build:', name); } catch (e) { console.log('lỗi:', e.message); }
      busy = false;
    });
  }
})().catch((e) => { console.error(e); process.exit(1); });
