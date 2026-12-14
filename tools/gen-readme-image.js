// Xuất sprite nhân vật mặc định (vẽ bằng code) ra docs/clippy-bot.png cho README.
// Chạy sau khi build: npm run build && node tools/gen-readme-image.js
const path = require('path');
const sharp = require('sharp');
const root = path.join(__dirname, '..', 'out');
const { makePixCanvas } = require(path.join(root, 'test', 'helpers', 'pixel-canvas.js'));
const g = globalThis;
g.window = g;
const mem = {};
g.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => void (mem[k] = String(v)) };
g.CLIPPY_CHARS = [];
g.document = { createElement: () => makePixCanvas() };
const S = require(path.join(root, 'ui', 'js', 'character', 'sprites.js'));
const c = S.me('i0', 0, 0, 0);
const SCALE = 8;
sharp(Buffer.from(c.data), { raw: { width: c.width, height: c.height, channels: 4 } })
  .resize(c.width * SCALE, c.height * SCALE, { kernel: 'nearest' })
  .png()
  .toFile(path.join(__dirname, '..', 'docs', 'clippy-bot.png'))
  .then((i) => console.log('docs/clippy-bot.png', i.width + 'x' + i.height));
