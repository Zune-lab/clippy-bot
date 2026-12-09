/* Dựng sprite Ultron (Age of Ultron, bản Prime) 40 x 64 từ các hình khối, rồi in ra 'rows' để dán vào src/characters/ultron.ts.
   Chạy: node tools/gen-ultron.js [--png out.png] [--rows]
   Hình khối vẽ từ sau ra trước. Mỗi khối được tô đáy, sáng ở mép trên trái, tối ở mép dưới phải (nguồn sáng góc trên trái).
   Đỏ (r, R) chỉ dùng cho lõi, khe sáng, khớp và mắt, đúng như trong phim. */
'use strict';
const W = 40,
  H = 64,
  MID = 20; // trục đối xứng là đường x = 20 (giữa cột 19 và 20)
const G = Array.from({ length: H }, () => Array(W).fill('.'));
const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const put = (x, y, c) => inb(x, y) && (G[y][x] = c);
const sym = (pts) => pts.concat(pts.map(([x, y]) => [2 * MID - x, y]).reverse());

/* ---------- hình học ---------- */
function inPoly(px, py, pts) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i],
      [xj, yj] = pts[j];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
const maskOf = (fn) => {
  const m = new Set();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (fn(x + 0.5, y + 0.5)) m.add(y * W + x);
  return m;
};
const poly = (pts) => maskOf((x, y) => inPoly(x, y, pts));
const ell = (cx, cy, rx, ry) => maskOf((x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1);
const box = (x0, y0, x1, y1) => maskOf((x, y) => x >= x0 && x <= x1 + 1 && y >= y0 && y <= y1 + 1);
const ring = (cx, cy, r0, r1) =>
  maskOf((x, y) => {
    const d = Math.hypot(x - cx, y - cy);
    return d >= r0 && d <= r1;
  });
function stroke(pts, t) {
  const m = new Set();
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i],
      [bx, by] = pts[i + 1],
      n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 3 + 1;
    for (let k = 0; k <= n; k++) {
      const x = ax + ((bx - ax) * k) / n,
        y = ay + ((by - ay) * k) / n;
      for (let yy = Math.floor(y - t); yy <= Math.ceil(y + t); yy++)
        for (let xx = Math.floor(x - t); xx <= Math.ceil(x + t); xx++)
          if (Math.hypot(xx + 0.5 - x, yy + 0.5 - y) <= t + 0.01 && inb(xx, yy)) m.add(yy * W + xx);
    }
  }
  return m;
}
const arc = (cx, cy, rx, ry, a0, a1, t) => {
  const pts = [];
  for (let a = a0; a <= a1; a += 6)
    pts.push([cx + rx * Math.cos((a * Math.PI) / 180), cy + ry * Math.sin((a * Math.PI) / 180)]);
  return stroke(pts, t);
};
const mirror = (m) => {
  const o = new Set();
  m.forEach((k) => o.add(((k / W) | 0) * W + (W - 1 - (k % W))));
  return o;
};
const union = (...ms) => {
  const o = new Set();
  ms.forEach((m) => m.forEach((k) => o.add(k)));
  return o;
};
const minus = (a, b) => {
  const o = new Set();
  a.forEach((k) => b.has(k) || o.add(k));
  return o;
};
const both = (a, b) => {
  const o = new Set();
  a.forEach((k) => b.has(k) && o.add(k));
  return o;
};
const has = (m, x, y) => inb(x, y) && m.has(y * W + x);

/* ---------- tô khối: đáy, mép sáng (trên/trái), mép tối (dưới/phải) ---------- */
function paint(m, base, lite, dark, opt = {}) {
  const cells = [...m].map((k) => [k % W, (k / W) | 0]);
  cells.forEach(([x, y]) => put(x, y, base));
  if (opt.flat) return;
  cells.forEach(([x, y]) => {
    const up = !has(m, x, y - 1),
      lf = !has(m, x - 1, y),
      dn = !has(m, x, y + 1),
      rt = !has(m, x + 1, y);
    if (dn || rt) put(x, y, dark);
    else if (up || (lf && has(m, x + 1, y) && has(m, x + 2, y))) put(x, y, lite);
  });
}
const dot = (x, y, c) => put(x, y, c);
const line = (pts, c, t = 0.45) => stroke(pts, t).forEach((k) => put(k % W, (k / W) | 0, c));
const fill = (m, c) => m.forEach((k) => put(k % W, (k / W) | 0, c));

/* bảng màu: o viền, d sâu, D tối, j khớp, m thân, l sáng, k mép sáng, c đồng (phản chiếu ấm), r đỏ sáng, R đỏ tối */
const BOTH = (f) => (pts) => f(pts);

/* ============ 1. KHE ĐỎ SAU VAI (lộ ra giữa vai và ngực, như trong ảnh) ============ */
const glowL = poly([
  [8, 22],
  [14, 21],
  [15, 30],
  [9, 33],
]);
fill(union(glowL, mirror(glowL)), 'R');

/* ============ 2. CỔ ============ */
const neck = box(17, 15, 22, 21);
paint(neck, 'j', 'm', 'd');
fill(box(19, 16, 20, 20), 'd');
dot(19, 17, 'r');
dot(20, 17, 'r');
dot(19, 19, 'R');
dot(20, 19, 'R');
line(
  [
    [17, 16],
    [17, 20],
  ],
  'l',
);
line(
  [
    [22, 16],
    [22, 20],
  ],
  'l',
);

/* ============ 3. THÂN ============ */
const torso = poly(
  sym([
    [11, 21],
    [20, 21],
    [20, 37],
    [14.5, 37],
    [12, 31],
  ]),
);
paint(torso, 'D', 'j', 'd');
// hai tấm kính đen hình tam giác ở ngực trên (ảnh 1)
const glassL = poly([
  [14, 22.5],
  [19, 22.5],
  [19, 28],
  [16, 28],
]);
fill(union(glassL, mirror(glassL)), 'd');
line(
  [
    [14, 22.5],
    [19, 22.5],
  ],
  'j',
  0.3,
);
line(
  [
    [26, 22.5],
    [21, 22.5],
  ],
  'j',
  0.3,
);
// dải chéo từ vai vào giữa ngực (dải đồng bóng trong ảnh 1 và 2)
const bandL = poly([
  [8, 22],
  [12, 21.5],
  [19, 30],
  [18, 33],
  [14, 31],
  [9, 26],
]);
paint(union(bandL, mirror(bandL)), 'm', 'c', 'd');
line(
  [
    [10, 24],
    [16, 30.5],
  ],
  'D',
  0.3,
);
line(
  [
    [30, 24],
    [24, 30.5],
  ],
  'D',
  0.3,
);
// sống lưng giữa có đèn đỏ
const spine = box(18, 22, 21, 37);
paint(spine, 'd', 'j', 'o');
fill(box(19, 23, 20, 36), 'D');
[24, 31, 34].forEach((y) => dot(19, y, 'r'));
dot(20, 26, 'R');
dot(20, 30, 'R');
dot(20, 35, 'R');
fill(box(19, 27, 20, 28), 'r');
// bụng: các đốt hẹp dần, kẽ đỏ tối
for (let y = 31; y <= 36; y += 2) {
  const w = 6 - ((y - 31) >> 1);
  fill(box(20 - w, y, 19 + w, y), 'j');
  fill(box(20 - w, y + 1, 19 + w, y + 1), 'd');
}
line(
  [
    [16, 32],
    [18, 32],
  ],
  'R',
  0.2,
);
line(
  [
    [22, 32],
    [24, 32],
  ],
  'R',
  0.2,
);
// đai lưng và tấm hông
const belt = box(11, 38, 28, 39);
paint(belt, 'm', 'l', 'd');
fill(box(17, 38, 22, 39), 'D');
line(
  [
    [18, 38.5],
    [21, 38.5],
  ],
  'R',
  0.3,
);
const hipL = poly([
  [8.5, 37.5],
  [14, 37.5],
  [15, 44],
  [10.5, 45],
]);
paint(union(hipL, mirror(hipL)), 'm', 'l', 'd');
// đĩa tròn ở hông (ảnh nhìn từ sau) và khe ngang dưới đĩa
const disc = ell(11.8, 41.2, 1.9, 2.1);
paint(union(disc, mirror(disc)), 'j', 'l', 'd');
dot(11, 41, 'D');
dot(28, 41, 'D');
line(
  [
    [10, 43.6],
    [14.5, 43.6],
  ],
  'D',
  0.3,
);
line(
  [
    [25.5, 43.6],
    [30, 43.6],
  ],
  'D',
  0.3,
);

/* ============ 4. CHÂN ============ */
function leg(side) {
  const f = side < 0 ? (p) => p : (p) => p.map(([x, y]) => [2 * MID - x, y]);
  const M = side < 0 ? (m) => m : mirror;
  // đùi: giáp to, thon dần xuống gối, chia ô bằng khe tối
  const thigh = M(
    poly([
      [11, 40],
      [19, 41],
      [19, 51],
      [13.5, 52.5],
      [11.5, 46],
    ]),
  );
  paint(thigh, 'm', 'l', 'd');
  fill(M(box(12, 42, 12, 47)), 'l');
  fill(M(box(14, 42, 15, 49)), 'D');
  line(
    f([
      [15, 43],
      [15, 48],
    ]),
    'R',
    0.3,
  );
  fill(M(box(17, 42, 18, 48)), 'j');
  line(
    f([
      [11.5, 46.5],
      [18.5, 46.5],
    ]),
    'D',
    0.3,
  );
  // đầu gối đỏ
  const knee = M(ell(15, 53.2, 3.6, 2.2));
  paint(knee, 'j', 'm', 'd');
  fill(M(box(14, 52, 15, 53)), 'r');
  // cẳng chân: tấm dài có khe thoát khí
  const shin = M(
    poly([
      [12, 55.5],
      [18.8, 55.5],
      [18.8, 60],
      [11, 60],
    ]),
  );
  paint(shin, 'm', 'l', 'd');
  fill(M(box(14, 56, 14, 59)), 'D');
  fill(M(box(16, 56, 16, 59)), 'D');
  // bàn chân có vuốt ba ngón
  const foot = M(
    poly([
      [8.5, 60.5],
      [19, 60.5],
      [19, 63.7],
      [8.5, 63.7],
    ]),
  );
  paint(foot, 'j', 'm', 'd');
  [10, 12, 14].forEach((x) => dot(side < 0 ? x : 2 * MID - 1 - x, 63, 'o'));
}
leg(-1);
leg(1);
fill(box(19, 40, 20, 59), 'o');

/* ============ 5. TAY ============ */
function arm(side) {
  const M = side < 0 ? (m) => m : mirror;
  const X = (x) => (side < 0 ? x : 39 - x);
  // cánh tay trên: ống dày, vân dọc
  const up = M(
    poly([
      [2.5, 27],
      [9, 28],
      [8.5, 37],
      [3, 37.5],
    ]),
  );
  paint(up, 'm', 'l', 'd');
  fill(M(box(5, 30, 5, 35)), 'D');
  fill(M(box(7, 29, 7, 35)), 'j');
  // khuỷu
  const el = M(ell(5.8, 38.6, 3.9, 2.1));
  paint(el, 'j', 'm', 'd');
  dot(X(5), 38, 'r');
  // cẳng tay có khe đỏ ở giữa
  const fa = M(
    poly([
      [1.5, 40.5],
      [9, 40.5],
      [8, 48.5],
      [2.5, 49],
    ]),
  );
  paint(fa, 'm', 'l', 'd');
  fill(M(box(4, 42, 5, 46)), 'D');
  line(
    side < 0
      ? [
          [4.5, 42.8],
          [4.5, 45.4],
        ]
      : [
          [35.5, 42.8],
          [35.5, 45.4],
        ],
    'r',
    0.3,
  );
  fill(M(box(7, 42, 7, 46)), 'j');
  // nắm đấm: khớp ngón là các vạch tối
  const fist = M(
    poly([
      [1.5, 49.5],
      [8.5, 49.5],
      [8, 54.5],
      [2.5, 55],
    ]),
  );
  paint(fist, 'j', 'm', 'd');
  [3, 5, 7].forEach((x) =>
    line(
      [
        [X(x), 50.7],
        [X(x), 53.3],
      ],
      'D',
      0.3,
    ),
  );
}
arm(-1);
arm(1);

/* ============ 6. VAI ============ */
function pauldron(side) {
  const M = side < 0 ? (m) => m : mirror;
  // chỏm vai tròn
  const dome = M(ell(7.2, 25.4, 7.2, 5.4));
  paint(dome, 'm', 'l', 'd');
  // vòng cung thứ hai bên trong, tạo cảm giác ống cuốn như trong ảnh
  fill(M(arc(7.4, 27, 4.6, 3.6, 180, 330, 0.45)), 'D');
  fill(M(arc(7.4, 26.2, 4.6, 3.6, 190, 320, 0.3)), 'c');
  // lõi đỏ lộ ra phía trong vai
  fill(M(box(11, 27, 13, 29)), 'R');
  line(
    side < 0
      ? [
          [11, 27.5],
          [12, 30],
        ]
      : [
          [28, 27.5],
          [27, 30],
        ],
    'r',
    0.3,
  );
}
pauldron(-1);
pauldron(1);
// vòng đỏ ở vai trái (ảnh concept)
fill(ring(6.5, 25, 1.2, 2.2), 'r');
dot(6, 24, 'R');

/* ============ 7. ĐẦU ============ */
// cáp mảnh vòng ra ngoài má (1 điểm ảnh, không viền dày)
const cabL = [
  [13.4, 3],
  [10.9, 5],
  [10, 8.5],
  [10.8, 12],
  [13.6, 15],
];
const cabR = cabL.map(([x, y]) => [2 * MID - x, y]);
line(cabL, 'j', 0.4);
line(cabR, 'j', 0.4);
line(
  [
    [10.4, 6.6],
    [10.1, 9.6],
  ],
  'l',
  0.2,
);
line(
  [
    [29.6, 6.6],
    [29.9, 9.6],
  ],
  'l',
  0.2,
);
// đĩa tai
const earL = ell(11.8, 10.6, 1.6, 2.2);
paint(union(earL, mirror(earL)), 'D', 'j', 'o');
// hộp sọ và mặt nạ thon dần xuống cằm
const skullL = [
  [20, 0],
  [16.2, 0],
  [14, 1.6],
  [13.2, 5],
  [13.4, 8.6],
  [14.8, 11],
  [16.6, 14],
  [18.2, 16.4],
  [20, 17],
];
const head = poly(sym(skullL.slice(0, skullL.length - 1)));
paint(head, 'm', 'l', 'd');
line(
  [
    [16, 3],
    [24, 3],
  ],
  'j',
  0.25,
);
line(
  [
    [20, 0.5],
    [20, 6],
  ],
  'j',
  0.25,
);
// dải mắt tối
const brow = poly([
  [13.6, 6],
  [26.4, 6],
  [26, 9.4],
  [24, 10.4],
  [16, 10.4],
  [14, 9.4],
]);
paint(brow, 'D', 'j', 'o');
line(
  [
    [14.4, 6.6],
    [18.8, 8.6],
  ],
  'o',
  0.45,
);
line(
  [
    [25.6, 6.6],
    [21.2, 8.6],
  ],
  'o',
  0.45,
);
// sống mũi và mặt nạ hàm có lưới miệng
fill(box(19, 10, 20, 12), 'j');
fill(box(16, 12, 23, 12), 'j');
fill(box(17, 13, 22, 13), 'D');
fill(box(18, 14, 21, 14), 'd');
[16, 18, 21, 23].forEach((x) => dot(x, 12, 'l'));
fill(box(19, 15, 20, 15), 'j');
// vết nứt đỏ trên sọ
line(
  [
    [17, 1.5],
    [17.8, 3],
    [16.2, 4.4],
    [16.8, 5.8],
  ],
  'R',
  0.3,
);
line(
  [
    [23, 1.5],
    [22.2, 3],
    [23.8, 4.2],
    [23.2, 5.8],
  ],
  'R',
  0.3,
);
dot(17, 3, 'r');
dot(22, 3, 'r');
dot(16, 5, 'r');
dot(23, 5, 'r');
// ổ mắt tối và quầng đỏ mờ quanh mắt
fill(box(14, 7, 18, 9), 'D');
fill(box(21, 7, 25, 9), 'D');
dot(14, 8, 'R');
dot(18, 8, 'R');
dot(21, 8, 'R');
dot(25, 8, 'R');

/* ============ 8. VIỀN NGOÀI ============ */
const filled = (x, y) => inb(x, y) && G[y][x] !== '.';
const edge = [];
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++)
    if (G[y][x] === '.' && (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)))
      edge.push([x, y]);
edge.forEach(([x, y]) => put(x, y, 'o'));

const rows = G.map((r) => r.join(''));
module.exports = { rows, W, H };

if (require.main === module) {
  const a = process.argv;
  const body = rows.map((r) => "    '" + r + "',").join('\n');
  if (a.includes('--rows')) console.log(body);
  if (a.includes('--write')) {
    // dán lại rows vào src/characters/ultron.ts
    const fs = require('fs'),
      f = require('path').join(__dirname, '..', 'src', 'characters', 'ultron.ts');
    const t = fs.readFileSync(f, 'utf8');
    // mọi ký tự trong rows phải có màu trong pal của ultron.ts (thiếu thì điểm ảnh đó trong suốt trong app)
    const palBlock = (/ {2}pal: \{([\s\S]*?)\n {2}\},/.exec(t) || [])[1] || '';
    const keys = new Set([...palBlock.matchAll(/^\s*(\w):/gm)].map((m) => m[1]));
    const missing = [...new Set(rows.join(''))].filter((ch) => ch !== '.' && !keys.has(ch));
    if (missing.length) throw new Error('pal trong ultron.ts thiếu màu: ' + missing.join(', '));
    const n = t.replace(/ {2}rows: \[\n[\s\S]*?\n {2}\],\n\}\);/, '  rows: [\n' + body + '\n  ],\n});');
    if (n === t && !t.includes(body)) throw new Error('không tìm thấy khối rows trong ' + f);
    fs.writeFileSync(f, n);
    console.log('đã ghi rows vào', f);
  }
  const i = a.indexOf('--png');
  if (i > 0) {
    const pal = {
      o: '#0b0c10',
      d: '#1d2026',
      D: '#2b3038',
      j: '#434a54',
      m: '#6f7882',
      l: '#98a1ab',
      k: '#c9d0d6',
      c: '#9b8a76',
      r: '#ff3b3b',
      R: '#7d1219',
    };
    const { createCanvas } = require(process.env.CANVAS_MOD || '@napi-rs/canvas');
    const sc = +(a[a.indexOf('--scale') + 1] || 12);
    const c = createCanvas(W * sc, H * sc),
      q = c.getContext('2d');
    q.fillStyle = '#2a2d36';
    q.fillRect(0, 0, c.width, c.height);
    rows.forEach((r, y) =>
      [...r].forEach((ch, x) => {
        if (pal[ch]) {
          q.fillStyle = pal[ch];
          q.fillRect(x * sc, y * sc, sc, sc);
        }
      }),
    );
    q.fillStyle = '#ff2d2d';
    [15, 22].forEach((x) => q.fillRect(x * sc, 7 * sc, 3 * sc, 2 * sc));
    require('fs').writeFileSync(a[i + 1], c.toBuffer('image/png'));
  }
}
