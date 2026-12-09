/* Nhân vật “Zune” vẽ bằng code, bảng nhân vật CH và nhân vật tùy chỉnh từ characters/ */
import { el, ls } from '../core/util';
/* ---- pixel character "Zune", drawn procedurally, one frame per pose ---- */
export const MC = {
  H: '#17161f',
  h: '#3d3e4e',
  s: '#f6cfa9',
  d: '#dba982',
  g: '#12121f',
  l: '#e6f3ff',
  e: '#2a2a40',
  n: '#22305c',
  N: '#33447a',
  D: '#161f40',
  c: '#efe4c8',
  p: '#2c2a33',
  P: '#4a4656',
  w: '#f4f4f4',
  x: '#9aa0a8',
  m: '#c2685f',
  b: '#f2a99f',
  k: '#c6cade',
  K: '#9298b5',
  r: '#b08a5e',
  R: '#7a5a3e',
  q: '#f1e7cf',
  u: '#2c2a33',
  U: '#55505f',
  /* phụ kiện (mũ, vương miện, khăn, áo choàng, băng đô): màu mặc định để theme không có accColor vẫn vẽ đúng, và để
     applyTheme (Object.assign(MC, MC0)) xóa màu phụ kiện của theme trước */
  A: '#b9985a',
  a: '#8a6d3b',
  J: '#d94f4f',
};
export const MC0 = Object.assign({}, MC);
export const MW = 34,
  MH = 46,
  MEC = {};
/* kiểu đầu (tóc) của Zune: đổi bằng câu nói “đổi đầu”, “đổi tóc búi”, “đầu trọc”… */
export const HAIRS = {
  short: { name: 'Tóc ngắn', al: ['ngan', 'mac dinh', 'goc'] },
  bald: { name: 'Đầu trọc', al: ['troc', 'khong toc', 'dau tron'] },
  bun: { name: 'Búi tóc', al: ['bui', 'toc bui', 'bui cao'] },
  spiky: { name: 'Tóc nhọn', al: ['nhon', 'toc dung', 'dung'] },
  long: { name: 'Tóc dài', al: ['dai', 'toc xoa', 'xoa'] },
};
const hairSaved = ls.get('clippy-hair', 'short');
export const costume = {
  hood: false,
  acc: null,
  hair: HAIRS[hairSaved] ? hairSaved : 'short',
};
export const OL =
  '#2e1a24'; /* màu viền: nâu mận đậm như base sprite */ /* acc: phụ kiện theo phim: hood, hat, crown, sunglasses, scarf, cape, headband */
/* hood: mũ trùm + cổ stillsuit + đai lưng kiểu Fremen (Dune); false = nhân vật gốc áo polo */
export function me(p, cl, ex, ey) {
  const key = p + cl + ex + ey + costume.hair;
  if (MEC[key]) return MEC[key];
  const c = el('canvas');
  c.width = MW;
  c.height = MH;
  const q = c.getContext('2d');
  const t = p[0],
    f = +p[1] || 0;
  let by = 0,
    lL = 0,
    lR = 0,
    aL = 0,
    aR = 0,
    gL = 0,
    gR = 0,
    oy = 2;
  if (t === 'i') {
    by = [0, 0, 1, 1][f & 3];
    aL = [0, 1, 1, 0][f & 3];
    aR = [0, 0, 1, 1][f & 3];
  }
  if (t === 't') by = (f >> 1) & 1; /* gật đầu theo nhịp gõ */
  /* nhảy mừng: nhấc người lên 2 điểm; có mũ/vương miện thì chỉ nhấc 1 để đỉnh mũ không chạm hàng 0 (mất viền trên) */
  const tall =
    costume.acc === 'hat' || costume.acc === 'crown' || costume.hair === 'bun' || costume.hair === 'spiky';
  if (t === 'c' && f === 0) oy = tall ? 1 : 0;
  const R = (X, Y, W, H, k) => {
    q.fillStyle = MC[k];
    q.fillRect(X, Y + oy, W, H);
  };
  const y = 2 + by;
  if (t !== 's') {
    /* legs and shoes */
    R(11, 28, 10, 4, 'p');
    R(11 + gL, 32, 4, 7 - lL, 'p');
    R(17 + gR, 32, 4, 7 - lR, 'p');
    R(11 + gL, 32, 1, 7 - lL, 'P');
    R(17 + gR, 32, 1, 7 - lR, 'P');
    R(10 + gL, 39 - lL, 6, 3, 'w');
    R(10 + gL, 41 - lL, 6, 1, 'x');
    R(16 + gR, 39 - lR, 6, 3, 'w');
    R(16 + gR, 41 - lR, 6, 1, 'x');
    /* torso */
    if (costume.acc === 'cape') (R(7, y + 16, 18, 12, 'A'), R(7, y + 26, 18, 2, 'a'));
    R(10, y + 17, 12, 11, 'n');
    R(20, y + 19, 2, 9, 'D');
    R(11, y + 19, 1, 6, 'N');
    R(10, y + 27, 12, 1, 'D');
    R(12, y + 17, 8, 1, 'c');
    R(13, y + 18, 6, 1, 'c');
    R(14, y + 17, 4, 1, 'd');
    R(15, y + 19, 2, 6, 'N');
    R(15, y + 20, 1, 1, 'c');
    R(15, y + 22, 1, 1, 'c');
    R(18, y + 21, 2, 2, 'c');
    /* hood back */
    if (costume.hood) {
      R(7, y + 3, 1, 13, 'r');
      R(24, y + 3, 1, 13, 'R');
      R(10, y - 1, 12, 1, 'R');
    }
    /* đầu tròn to kiểu chibi (theo base sprite): tai hai bên, bóng da bên phải và dưới cằm; tóc theo costume.hair */
    R(14, y + 16, 4, 2, 'd');
    const HR = [
      [11, 10],
      [9, 14],
      [8, 16],
      [8, 16],
      [8, 16],
      [8, 16],
      [8, 16],
      [8, 16],
      [8, 16],
      [8, 16],
      [8, 16],
      [8, 16],
      [8, 16],
      [9, 14],
      [10, 12],
      [12, 8],
    ];
    HR.forEach(([x0, w], r) => R(x0, y + r, w, 1, 's'));
    for (let r = 5; r < 14; r++) R(22, y + r, 2, 1, 'd');
    R(10, y + 14, 12, 1, 'd');
    R(12, y + 15, 8, 1, 'd');
    R(7, y + 8, 1, 4, 'd');
    R(24, y + 8, 1, 4, 'd');
    if (costume.hair === 'long') {
      R(7, y + 4, 2, 13, 'H');
      R(23, y + 4, 2, 13, 'H');
    }
    if (costume.hair !== 'bald') {
      /* tóc đen rối của Zune: khối tóc dày, mái chẻ lệch giữa, vài lọn nhọn rủ xuống chạm lông mày, tóc mai che đỉnh tai */
      R(11, y, 10, 1, 'H');
      R(9, y + 1, 14, 1, 'H');
      R(8, y + 2, 16, 3, 'H');
      R(7, y + 3, 1, 2, 'H');
      R(24, y + 3, 1, 2, 'H');
      R(11, y + 1, 4, 1, 'h');
      R(17, y + 2, 3, 1, 'h');
      R(21, y + 3, 2, 1, 'h');
      R(9, y + 3, 2, 1, 'h');
      R(8, y + 5, 6, 1, 'H');
      R(16, y + 5, 8, 1, 'H');
      for (const [x0, w] of [
        [8, 3],
        [11, 3],
        [16, 3],
        [21, 3],
      ])
        R(x0, y + 6, w, 1, 'H');
      for (const [x0, w] of [
        [8, 2],
        [12, 2],
        [17, 2],
        [22, 2],
      ])
        R(x0, y + 7, w, 1, 'H');
      R(8, y + 8, 1, 1, 'H');
      R(23, y + 8, 1, 1, 'H');
      R(13, y + 6, 1, 1, 'h');
    }
    if (costume.hair === 'bun') {
      R(14, y - 2, 4, 2, 'H');
      R(15, y - 2, 2, 1, 'h');
    }
    if (costume.hair === 'spiky') {
      R(10, y - 1, 2, 1, 'H');
      R(14, y - 2, 2, 2, 'H');
      R(18, y - 1, 2, 1, 'H');
    }
    /* kính tròn: viền g, tròng l, đồng tử e */
    for (const X0 of [10, 17]) {
      R(X0 + 1, y + 9, 3, 1, 'g');
      R(X0, y + 10, 5, 2, 'g');
      R(X0 + 1, y + 12, 3, 1, 'g');
      R(X0 + 1, y + 10, 3, 2, 'l');
    }
    R(15, y + 10, 2, 1, 'g');
    R(9, y + 10, 1, 1, 'g');
    R(22, y + 10, 1, 1, 'g');
    if (cl) {
      R(11, y + 11, 3, 1, 'g');
      R(18, y + 11, 3, 1, 'g');
    } else {
      const a = 12 + ex,
        b = 19 + ex;
      if (ey > 0) {
        R(a, y + 11, 1, 1, 'e');
        R(b, y + 11, 1, 1, 'e');
      } else if (ey < 0) {
        /* nhìn lên: đồng tử dịch lên một hàng */
        R(a, y + 9, 1, 2, 'e');
        R(b, y + 9, 1, 2, 'e');
      } else {
        R(a, y + 10, 1, 2, 'e');
        R(b, y + 10, 1, 2, 'e');
      }
    }
    R(11, y + 8, 3, 1, 'H');
    R(18, y + 8, 3, 1, 'H');
    /* hood rim over the forehead, cowl and stillsuit collar */
    if (costume.hood) {
      R(9, y, 14, 1, 'r');
      R(8, y + 1, 16, 1, 'r');
      R(11, y, 5, 1, 'q');
      R(8, y + 2, 16, 1, 'R');
      R(8, y + 16, 16, 2, 'r');
      R(8, y + 17, 16, 1, 'R');
      R(12, y + 16, 8, 2, 'u');
      R(13, y + 16, 1, 2, 'U');
      R(18, y + 16, 1, 2, 'U');
      R(10, y + 24, 12, 1, 'R');
      R(15, y + 24, 2, 1, 'q');
      R(14, y + 18, 1, 1, 'U');
      R(17, y + 18, 1, 1, 'U');
    }
    if (costume.acc === 'hat') {
      R(10, y - 2, 12, 3, 'A');
      R(7, y + 1, 18, 1, 'A');
      R(10, y, 12, 1, 'a');
    }
    if (costume.acc === 'crown') {
      R(10, y - 1, 12, 2, 'A');
      R(10, y - 2, 2, 1, 'A');
      R(15, y - 2, 2, 1, 'A');
      R(20, y - 2, 2, 1, 'A');
      R(15, y - 1, 2, 1, 'J');
    }
    if (costume.acc === 'headband') R(8, y + 3, 16, 1, 'A');
    if (costume.acc === 'scarf') {
      R(9, y + 16, 14, 2, 'A');
      R(9, y + 17, 14, 1, 'a');
      R(17, y + 18, 3, 6, 'A');
    }
    R(15, y + 13, 2, 1, 'd');
    R(11, y + 13, 2, 1, 'b');
    R(19, y + 13, 2, 1, 'b');
    if (t === 'c') R(14, y + 14, 4, 2, 'm');
    else R(14, y + 14, 4, 1, 'm');
    /* arms */
    const down = (X, dy) => {
      R(X, y + 18 + dy, 2, 5, 'n');
      R(X, y + 22 + dy, 2, 1, 'c');
      R(X, y + 23 + dy, 2, 4, 's');
      R(X, y + 27 + dy, 2, 1, 'd');
    };
    if (t === 't') {
      /* bàn phím trước bụng: mặt phím caro, cạnh dày; phím vừa bấm sáng lên.
         Gõ bên nào thì tay bên đó nhấn (p[2] = 'l' | 'r'), tay kia nhấc hờ; mỗi lần bấm tay nhấn chạm phím sâu / nông xen kẽ */
      for (let i = 0; i < 14; i++) {
        R(9 + i, y + 25, 1, 1, i & 1 ? 'k' : 'K');
        R(9 + i, y + 26, 1, 1, i & 1 ? 'K' : 'k');
      }
      R(9, y + 27, 14, 1, 'x');
      R(9, y + 28, 14, 1, 'D');
      const left = p[2] === 'l',
        pl = left ? f & 1 : 2,
        pr = left ? 2 : f & 1; /* 0 = tay đang nhấn xuống phím, 1 = vừa nhấc nhẹ, 2 = tay nhấc lên */
      R(left ? [10, 12, 14, 11][f & 3] : [20, 18, 16, 19][f & 3], y + 25, 2, 1, 'w');
      R(8, y + 18, 2, 5, 'n');
      R(8, y + 22, 2, 1, 'c');
      R(9, y + 23 - pl, 3, 2, 's');
      R(22, y + 18, 2, 5, 'n');
      R(22, y + 22, 2, 1, 'c');
      R(20, y + 23 - pr, 3, 2, 's');
    } else if (t === 'c') {
      R(8, y + 17, 2, 3, 'n');
      R(6, y + 9, 2, 9, 's');
      R(6, y + 8, 3, 2, 's');
      R(22, y + 17, 2, 3, 'n');
      R(24, y + 9, 2, 9, 's');
      R(23, y + 8, 3, 2, 's');
    } else {
      down(8, aL);
      if (t === 'v') {
        R(22, y + 17, 4, 3, 'n');
        R(24 + f, y + 11, 2, 6, 's');
        R(24 + f, y + 9, 3, 2, 's');
      } else if (t === 'h') {
        R(22, y + 18, 2, 3, 'n');
        R(22, y + 14, 2, 4, 's');
        R(19, y + 13, 4, 2, 's');
      } else down(22, aR);
    }
  }
  if (t === 's') {
    /* side view (facing right): 4 frames. near/far leg + arm swing opposite, swinging foot lifts when passing */
    const SW = [
        [4, -4, 0, 0, -4, 0],
        [0, 2, 0, 2, 0, -1],
        [-4, 4, 0, 0, 4, 0],
        [2, 0, 2, 0, 0, -1],
      ][f & 3],
      ys = 2 + SW[5];
    const leg = (dx, lift, hi, kn) => {
      const L = 11 - lift;
      for (let r = 0; r < L; r++) {
        const o = Math.round((dx * r) / (L - 1) + kn * Math.max(0, 1 - Math.abs(r - 5) / 5));
        R(13 + o, 28 + r, 5, 1, hi ? 'p' : 'P'); /* chân xa: quần tối hơn, không dùng màu áo */
        if (hi) R(13 + o, 28 + r, 1, 1, 'P');
      }
      const fx = 13 + dx;
      R(fx - 1, 39 - lift, 7, 3, 'w');
      R(fx - 1, 41 - lift, 7, 1, 'x');
      R(fx + 4, 39 - lift, 2, 1, 'k');
    };
    const arm = (adx, near) => {
      for (let r = 0; r < 10; r++) {
        const o = Math.round((adx * r) / 9) + (adx > 0 && r > 4 ? Math.round((2 * (r - 4)) / 5) : 0),
          k = r < 5 ? (near ? 'n' : 'D') : near ? 's' : 'd';
        R(13 + o, ys + 18 + r, 3, 1, k);
      }
      R(13 + Math.round((adx * 5) / 9), ys + 22, 3, 1, 'c');
    };
    arm(-SW[4], 0);
    leg(SW[1], SW[3], 0, SW[3] ? 2 : 0);
    leg(SW[0], SW[2], 1, SW[2] ? 2 : 0);
    if (costume.acc === 'cape') R(7, ys + 17, 7, 11, 'A');
    R(10, ys + 17, 11, 11, 'n');
    R(10, ys + 19, 1, 8, 'D');
    R(20, ys + 19, 1, 7, 'N');
    R(19, ys + 19, 1, 4, 'c');
    R(19, ys + 24, 1, 1, 'N');
    R(10, ys + 27, 11, 1, 'D');
    R(12, ys + 17, 7, 1, 'c');
    R(14, ys + 15, 4, 2, 'd');
    const hx = f & 1 ? 0 : 1,
      RH = (X, Y, W, H, k) => R(X + hx, Y, W, H, k);
    /* đầu tròn nhìn nghiêng: nền da, tai, tóc theo costume.hair, kính, mũi */
    const SHR = [
      [11, 9],
      [10, 11],
      [9, 13],
      [9, 13],
      [9, 13],
      [9, 13],
      [9, 13],
      [9, 13],
      [9, 13],
      [9, 13],
      [9, 13],
      [9, 13],
      [9, 13],
      [10, 11],
      [11, 9],
      [13, 5],
    ];
    SHR.forEach(([x0, w], r) => RH(x0, ys + r, w, 1, 's'));
    RH(11, ys + 14, 9, 1, 'd');
    RH(13, ys + 15, 5, 1, 'd');
    if (costume.hair === 'long') RH(8, ys + 4, 5, 13, 'H');
    if (costume.hair !== 'bald') {
      RH(11, ys, 9, 1, 'H');
      RH(10, ys + 1, 11, 1, 'H');
      RH(9, ys + 2, 13, 3, 'H');
      RH(8, ys + 3, 1, 2, 'H');
      RH(12, ys + 1, 4, 1, 'h');
      RH(16, ys + 2, 3, 1, 'h');
      RH(9, ys + 5, 12, 1, 'H');
      RH(9, ys + 6, 4, 3, 'H');
      /* mái rủ nhọn phía mặt */
      RH(14, ys + 6, 2, 1, 'H');
      RH(17, ys + 6, 3, 1, 'H');
      RH(14, ys + 7, 1, 1, 'H');
    }
    if (costume.hair === 'bun') {
      RH(8, ys - 2, 4, 3, 'H');
      RH(9, ys - 2, 2, 1, 'h');
    }
    if (costume.hair === 'spiky') {
      RH(10, ys - 1, 2, 1, 'H');
      RH(14, ys - 2, 2, 2, 'H');
      RH(18, ys - 1, 2, 1, 'H');
    }
    RH(12, ys + 8, 3, 3, 'd');
    RH(13, ys + 9, 1, 1, 's');
    RH(18, ys + 7, 3, 1, 'H');
    RH(13, ys + 9, 4, 1, 'g');
    RH(17, ys + 8, 5, 4, 'g');
    RH(18, ys + 9, 3, 2, 'l');
    if (cl) RH(18, ys + 10, 3, 1, 'g');
    else {
      const px = 19 + (ex > 0 ? 1 : ex < 0 ? -1 : 0);
      RH(px, ey < 0 ? ys + 9 : ys + 10, 1, ey > 0 ? 1 : 2, 'e');
    }
    RH(22, ys + 11, 1, 1, 's');
    RH(21, ys + 12, 1, 1, 'd');
    RH(19, ys + 12, 1, 1, 'b');
    RH(20, ys + 13, 1, 1, 'm');
    if (costume.hood) {
      R(8, ys + 3, 2, 3, 'r');
      R(7, ys + 6, 3, 9, 'r');
      R(7, ys + 6, 1, 9, 'R');
      R(8, ys + 15, 2, 1, 'R');
      RH(10, ys, 10, 2, 'r');
      RH(11, ys, 4, 1, 'q');
      RH(10, ys + 2, 10, 1, 'R');
      R(10, ys + 15, 9, 3, 'r');
      R(10, ys + 17, 9, 1, 'R');
      R(13, ys + 15, 5, 2, 'u');
    }
    if (costume.acc === 'hat') {
      RH(10, ys - 2, 10, 3, 'A');
      RH(8, ys + 1, 14, 1, 'A');
    }
    if (costume.acc === 'crown') {
      RH(11, ys - 1, 9, 2, 'A');
      RH(11, ys - 2, 2, 1, 'A');
      RH(15, ys - 2, 2, 1, 'A');
      RH(18, ys - 2, 2, 1, 'A');
    }
    if (costume.acc === 'headband') RH(9, ys + 3, 13, 1, 'A');
    if (costume.acc === 'scarf') {
      R(10, ys + 15, 9, 2, 'A');
      R(10, ys + 16, 9, 1, 'a');
      R(10, ys + 17, 3, 5, 'A');
    }
    arm(SW[4], 1);
  }
  /* auto outline */
  const d = q.getImageData(0, 0, MW, MH),
    a = d.data,
    on = (X, Y) => X >= 0 && Y >= 0 && X < MW && Y < MH && a[(Y * MW + X) * 4 + 3] > 0,
    add = [];
  for (let Y = 0; Y < MH; Y++)
    for (let X = 0; X < MW; X++)
      if (!on(X, Y) && (on(X - 1, Y) || on(X + 1, Y) || on(X, Y - 1) || on(X, Y + 1)))
        add.push((Y * MW + X) * 4);
  add.forEach((i) => {
    a[i] = 0x2e;
    a[i + 1] = 0x1a;
    a[i + 2] = 0x24;
    a[i + 3] = 255;
  });
  q.putImageData(d, 0, 0);
  return (MEC[key] = c);
}
const F = 'o' + 'b'.repeat(14) + 'o',
  MO = 'o' + 'b'.repeat(6) + 'oo' + 'b'.repeat(6) + 'o',
  BD = '.o' + 'b'.repeat(12) + 'o.';
export const CH = {
  me: { name: 'Zune', al: ['minh nhi', 'ban dau', 'mac dinh'], gen: 1, w: MW, h: MH, s: 3, sf: 1 },
  cat: {
    name: 'Mèo',
    al: ['meo hong'],
    sy: 5,
    sx: [3, 9],
    pal: { b: '#fff1f7', d: '#ffb7dc', p: '#ff8fb8' },
    rows: [
      '..oo........oo..',
      '.obbo......obbo.',
      '.obbboooooobbbo.',
      F,
      F,
      F,
      F,
      F,
      'o' + 'b'.repeat(6) + 'pp' + 'b'.repeat(6) + 'o',
      MO,
      BD,
      BD,
      BD,
      '.obbddbbbbddbbo.',
      '.' + 'o'.repeat(14) + '.',
      '.'.repeat(16),
    ],
  },
  ghost: {
    name: 'Ma',
    al: ['ghost'],
    sy: 5,
    sx: [3, 9],
    pal: { b: '#ffffff' },
    rows: [
      '....' + 'o'.repeat(8) + '....',
      '...o' + 'b'.repeat(8) + 'o...',
      '..o' + 'b'.repeat(10) + 'o..',
      BD,
      BD,
      F,
      F,
      F,
      F,
      MO,
      MO,
      F,
      F,
      F,
      'obboobboobboobbo',
      '.oo..oo..oo..oo.',
    ],
  },
  mush: {
    name: 'Nấm',
    al: ['mushroom'],
    sy: 9,
    sx: [4, 8],
    pal: { b: '#ff8fb8', w: '#ffffff', s: '#fff7ee' },
    rows: [
      '....' + 'o'.repeat(8) + '....',
      '..oo' + 'b'.repeat(8) + 'oo..',
      '.obbwwbbbbwwbbo.',
      'obbbwwbbbbbwwbbo',
      F,
      'obbww' + 'b'.repeat(10) + 'o',
      'obbwwbbbbbbwwbbo',
      'o'.repeat(16),
      ...Array(6).fill('...o' + 's'.repeat(8) + 'o...'),
      '...' + 'o'.repeat(10) + '...',
      '.'.repeat(16),
    ],
  },
};
(window.CLIPPY_CHARS || []).forEach((C) => {
  try {
    const r = C && C.rows,
      w = r && r[0] && r[0].length;
    if (
      !C ||
      !/^[a-z0-9-]+$/.test(C.id || '') ||
      CH[C.id] ||
      !Array.isArray(r) ||
      r.length < 4 ||
      r.length > 64 ||
      !w ||
      w > 64 ||
      r.some((s) => typeof s !== 'string' || s.length !== w)
    ) {
      console.warn('Bỏ qua nhân vật tùy chỉnh không hợp lệ:', C && C.id);
      return;
    }
    CH[C.id] = Object.assign({ custom: 1, s: 4 }, C, {
      w,
      h: r.length,
      pal: Object.assign({ o: '#3b2a6e' }, C.pal),
    });
  } catch (e) {
    console.warn('Nhân vật tùy chỉnh lỗi:', e);
  }
});
