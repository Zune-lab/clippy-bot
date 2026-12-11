// Nét vẽ nhân vật: Zune (me() trong sprites), Ultron (dữ liệu sprite), Mochi (bộ nhớ đệm theo bảng màu, ảnh đại diện).
// test/GIAO-DIEN.md ghi smoke test không kiểm hình ảnh; file này kiểm điểm ảnh thật bằng canvas giả có bộ đệm (helpers/pixel-canvas).
import { test, after } from 'node:test';
import * as assert from 'node:assert';
import * as path from 'node:path';
import { makePixCanvas, pixelAt } from './helpers/pixel-canvas';
import { bootApp, wait, type App } from './helpers/boot-app';

// ---- Zune: nạp sprites.js (CommonJS) với document/localStorage giả
const g: any = globalThis;
g.window = g;
const mem: Record<string, string> = {};
g.localStorage = {
  getItem: (k: string) => mem[k] ?? null,
  setItem: (k: string, v: string) => void (mem[k] = String(v)),
};
g.CLIPPY_CHARS = [];
g.document = { createElement: () => makePixCanvas() };
const S = require(path.join(__dirname, '..', 'ui', 'js', 'character', 'sprites.js'));
const find = (c: any, color: string) => {
  const out: [number, number][] = [];
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++) if (pixelAt(c, x, y) === color) out.push([x, y]);
  return out;
};

test('Zune nhìn lên: đồng tử cao hơn nhìn thẳng một hàng, nhìn xuống thấp hơn', () => {
  const e = S.MC.e,
    top = (c: any) => Math.min(...find(c, e).map((p) => p[1]));
  const mid = top(S.me('i0', 0, 0, 0)),
    up = top(S.me('i0', 0, 0, -1)),
    down = top(S.me('i0', 0, 0, 1));
  assert.strictEqual(up, mid - 1, 'nhìn lên cao hơn một hàng');
  assert.ok(down > mid, 'nhìn xuống thấp hơn');
});

test('Zune nhìn lên ở dáng nhìn nghiêng cũng đổi (trước đây giống nhìn thẳng)', () => {
  const e = S.MC.e,
    top = (c: any) => Math.min(...find(c, e).map((p) => p[1]));
  assert.ok(top(S.me('s0', 0, 0, -1)) < top(S.me('s0', 0, 0, 0)));
});

test('Zune đi nghiêng: chân xa là quần (tối hơn), không phải màu áo', () => {
  const c = S.me('s0', 0, 0, 0),
    legRows = ([, y]: number[]) => y >= 34 && y <= 40; // dưới thân, chỉ còn chân
  assert.ok(find(c, S.MC.P).filter(legRows).length > 0, 'có điểm ảnh quần tối ở vùng chân');
  assert.strictEqual(find(c, S.MC.D).filter(legRows).length, 0, 'vùng chân không còn màu áo D');
});

test('Zune không còn dáng "w" (mã chết đã bỏ): dáng lạ vẽ như đứng, không báo lỗi', () => {
  assert.doesNotThrow(() => S.me('w0', 0, 0, 0));
});

test('Zune có mũ hoặc vương miện: dáng nhảy mừng và đi nghiêng giữ viền trên (hàng 0 chỉ có viền)', () => {
  const OUTLINE = S.OL;
  for (const acc of ['hat', 'crown']) {
    S.costume.acc = acc;
    for (const k in S.MEC) delete S.MEC[k];
    for (const pose of ['c0', 'c1', 's1', 's3']) {
      const c = S.me(pose, 0, 0, 0);
      for (let x = 0; x < c.width; x++) {
        const v = pixelAt(c, x, 0);
        assert.ok(v === null || v === OUTLINE, `${acc} ${pose}: hàng 0, cột ${x} là ${v}`);
      }
    }
  }
  S.costume.acc = null;
  for (const k in S.MEC) delete S.MEC[k];
});

test('Phụ kiện có màu mặc định (A, a, J) nên theme không để sót màu cũ', () => {
  ['A', 'a', 'J'].forEach((k) => assert.ok(S.MC0[k], 'MC0.' + k));
});

test('Zune: 5 kiểu đầu đều vẽ được ở mọi dáng, đầu trọc không có tóc phía trên mắt, búi và tóc nhọn giữ viền trên khi nhảy', () => {
  assert.deepStrictEqual(Object.keys(S.HAIRS), ['short', 'bald', 'bun', 'spiky', 'long']);
  const hairRows = (c: any) => find(c, S.MC.H).filter(([, y]) => y < 12); /* hàng 12 = lông mày (2 + 2 + 8) */
  for (const hair of Object.keys(S.HAIRS)) {
    S.costume.hair = hair;
    for (const k in S.MEC) delete S.MEC[k];
    for (const pose of ['i0', 's0', 's2', 't0l', 'c0', 'c1', 'v0', 'h0'])
      assert.doesNotThrow(() => S.me(pose, 0, 0, 0), hair + ' ' + pose);
    assert.strictEqual(
      hairRows(S.me('i0', 0, 0, 0)).length === 0,
      hair === 'bald',
      'tóc phía trên mắt: ' + hair,
    );
    if (hair === 'bun' || hair === 'spiky')
      for (const pose of ['c0', 'c1']) {
        const c = S.me(pose, 0, 0, 0);
        for (let x = 0; x < c.width; x++) {
          const v = pixelAt(c, x, 0);
          assert.ok(v === null || v === S.OL, `${hair} ${pose}: hàng 0, cột ${x} là ${v}`);
        }
      }
  }
  S.costume.hair = 'short';
  for (const k in S.MEC) delete S.MEC[k];
});

test('Zune: tóc đen rối có mái nhọn rủ chạm lông mày (hàng 11), chẻ lệch để hở trán, ở cả dáng thẳng và nghiêng', () => {
  S.costume.hair = 'short';
  for (const k in S.MEC) delete S.MEC[k];
  const H = S.MC.H;
  for (const pose of ['i0', 'c0', 't0l']) {
    const c = S.me(pose, 0, 0, 0),
      oy = pose === 'c0' ? 0 : 2,
      strandRow = 2 + 7 + oy; /* y + 7 */
    const xs = find(c, H)
      .filter(([, y]) => y === strandRow)
      .map(([x]) => x);
    assert.ok(xs.length >= 6, pose + ': có các lọn mái chạm lông mày, thấy ' + xs.length);
    const fore = [...Array(c.width).keys()].filter((x) => pixelAt(c, x, 2 + 5 + oy) === S.MC.s);
    assert.ok(fore.includes(14) && fore.includes(15), pose + ': hở trán giữa mái (x 14..15)');
  }
  const s = S.me('s0', 0, 0, 0);
  assert.ok(find(s, H).filter(([, y]) => y === 2 + 2 + 6).length >= 5, 'nghiêng: mái rủ nhọn phía mặt');
});

test('Gọi nhân vật mặc định là Zune, tên cũ "Mình nhí" vẫn là bí danh', () => {
  assert.strictEqual(S.CH.me.name, 'Zune');
  assert.ok(S.CH.me.al.includes('minh nhi'));
});

test('Zune: đầu tròn rộng 16 điểm có tai hai bên, nhìn nghiêng vẫn có mũi và kính', () => {
  S.costume.hair = 'bald';
  for (const k in S.MEC) delete S.MEC[k];
  const c = S.me('i0', 0, 0, 0),
    row = (y: number) =>
      [...Array(c.width).keys()].filter((x) => pixelAt(c, x, y) !== null && pixelAt(c, x, y) !== S.OL);
  assert.deepStrictEqual([row(4 + 5)[0], row(4 + 5).slice(-1)[0]], [8, 23], 'thân đầu rộng x 8..23');
  assert.ok(row(4 + 9).includes(7) && row(4 + 9).includes(24), 'có tai ở hai bên');
  const s = S.me('s0', 0, 0, 0);
  assert.ok(find(s, S.MC.l).length > 0 && find(s, S.MC.b).length > 0, 'nghiêng: có tròng kính và má hồng');
  S.costume.hair = 'short';
  for (const k in S.MEC) delete S.MEC[k];
});

// ---- Ultron: dữ liệu sprite
let app: App;
const boot = (async () => (app = await bootApp()))();
after(() => app && app.close());

test('Ultron: 40 x 64, chỉ dùng màu trong bảng, bóng đối xứng, mắt nằm trong ổ mắt tối', async () => {
  await boot;
  const C = app.win.CLIPPY.CH.ultron;
  assert.ok(C, 'nhân vật ultron đã đăng ký');
  assert.strictEqual(C.w, 40);
  assert.strictEqual(C.h, 64);
  C.rows.forEach((r: string, y: number) =>
    [...r].forEach((ch, x) => assert.ok(ch === '.' || C.pal[ch], `màu lạ '${ch}' tại ${x},${y}`)),
  );
  C.rows.forEach((r: string, y: number) => {
    for (let x = 0; x < 20; x++)
      assert.strictEqual(r[x] === '.', r[39 - x] === '.', `bóng lệch tại hàng ${y}, cột ${x}`);
  });
  const E = C.eyes;
  E.x.forEach((x: number) => {
    for (let j = 0; j < E.h; j++)
      for (let i = 0; i < E.w; i++)
        assert.ok('DR'.includes(C.rows[E.y + j][x + i]), `ổ mắt ${x + i},${E.y + j}`);
  });
  assert.deepStrictEqual(E.x.map((x: number) => 39 - (x + E.w - 1)).reverse(), E.x, 'hai mắt đối xứng');
});

test('Ultron: vùng tay, khe giữa hai chân và vùng cắt ảnh đại diện hợp lệ', async () => {
  await boot;
  const C = app.win.CLIPPY.CH.ultron,
    A = C.motion.arms;
  assert.ok(A.l[1] < A.r[0], 'tay trái nằm bên trái tay phải');
  assert.ok(A.elbow > C.eyes.y && A.bot < C.h);
  for (let y = C.motion.feetTop; y < C.h - 1; y++)
    assert.ok(C.rows[y][19] !== '.' && C.rows[y][20] !== '.', 'hai chân liền thân đến chân ở hàng ' + y);
  const a = C.ava;
  assert.ok(a[2] <= 24 && a[3] <= 24 && a[0] + a[2] <= C.w && a[1] + a[3] <= C.h);
});

test('Ultron: tay trên, tay dưới, đùi và cẳng chân đều có đủ ở hai bên', async () => {
  await boot;
  const C = app.win.CLIPPY.CH.ultron,
    px = (x: number, y: number) => C.rows[y][x] !== '.';
  [
    [4, 32],
    [35, 32],
    [5, 45],
    [34, 45],
    [5, 52],
    [34, 52],
    [14, 46],
    [25, 46],
    [14, 58],
    [25, 58],
  ].forEach(([x, y]) => assert.ok(px(x, y), `thiếu bộ phận tại ${x},${y}`));
});

test('Đổi kiểu đầu bằng câu nói: "đổi tóc búi", "đầu trọc", "đổi đầu" (kế tiếp), "danh sách đầu"', async () => {
  await boot;
  const doc = app.win.document,
    input = doc.getElementById('in') as HTMLInputElement,
    say = async (t: string) => {
      input.value = t;
      doc.getElementById('send')!.click();
      await wait(250);
    };
  await say('về zune');
  await say('đổi tóc búi');
  assert.strictEqual(JSON.parse(app.win.localStorage.getItem('clippy-hair')), 'bun');
  await say('đầu trọc');
  assert.strictEqual(JSON.parse(app.win.localStorage.getItem('clippy-hair')), 'bald');
  await say('đổi đầu');
  assert.strictEqual(
    JSON.parse(app.win.localStorage.getItem('clippy-hair')),
    'bun',
    'đổi đầu không kèm tên: sang kiểu kế tiếp',
  );
  await say('danh sách đầu');
  assert.strictEqual(
    JSON.parse(app.win.localStorage.getItem('clippy-hair')),
    'bun',
    'chỉ liệt kê, không đổi',
  );
  await say('đổi tóc ngắn');
  assert.strictEqual(JSON.parse(app.win.localStorage.getItem('clippy-hair')), 'short');
  assert.deepStrictEqual(app.errors, []);
});

// ---- Mochi: ảnh đại diện và bộ nhớ đệm theo bảng màu
test('Mochi: ảnh đại diện lấy từ khung đứng yên vẽ bằng code', async () => {
  await boot;
  const doc = app.win.document,
    input = doc.getElementById('in') as HTMLInputElement;
  input.value = 'đổi sang mochi';
  doc.getElementById('send')!.click();
  await wait(250);
  assert.strictEqual(app.win.CLIPPY.cur, 'mochi');
  const f = app.win.CLIPPY.ava.mochi(app.win.CLIPPY.CH.mochi);
  assert.ok(f && f.width === 24 && f.height === 28, 'có khung 24 x 28');
  assert.deepStrictEqual(app.errors, []);
});

test('Mochi: đổi bảng màu thì khung đã lưu được vẽ lại, không dùng màu cũ', async () => {
  await boot;
  const W = app.win.CLIPPY,
    C = W.CH.mochi;
  W.pet.vx = 0;
  W.pet.typed = 0;
  W.pk = '';
  W.hooks.paint();
  const n0 = app.canvasCalls.fillRect || 0;
  W.pk = '';
  W.hooks.paint();
  assert.strictEqual(app.canvasCalls.fillRect || 0, n0, 'cùng bảng màu: dùng lại khung đã lưu');
  const old = C.pal.b;
  C.pal.b = '#00ff00';
  W.pk = '';
  W.hooks.paint();
  assert.ok((app.canvasCalls.fillRect || 0) > n0, 'đổi màu: vẽ lại khung');
  C.pal.b = old;
});

// ---- Hollow Sovereign: vua máy gothic, nhân vật robot riêng trong danh sách
test('Hollow Sovereign: có trong danh sách nhân vật, 56 x 64, chỉ dùng màu trong bảng, kính chữ T nằm trong ổ tím', async () => {
  await boot;
  const W = app.win.CLIPPY,
    C = W.CH['hollow-sovereign'];
  assert.ok(C, 'nhân vật hollow-sovereign đã đăng ký');
  assert.strictEqual(C.w, 56);
  assert.strictEqual(C.h, 64);
  C.rows.forEach((r: string, y: number) =>
    [...r].forEach((ch, x) => assert.ok(ch === '.' || C.pal[ch], `màu lạ '${ch}' tại ${x},${y}`)),
  );
  C.rows.forEach((r: string, y: number) => {
    for (let x = 0; x < 28; x++)
      assert.strictEqual(r[x] === '.', r[55 - x] === '.', `bóng lệch tại hàng ${y}, cột ${x}`);
  });
  const E = C.eyes;
  for (let i = 0; i < E.w; i++)
    assert.ok('vV'.includes(C.rows[E.y][E.x[0] + i]), `kính chữ T tại cột ${E.x[0] + i}`);
  const a = C.ava;
  assert.ok(a[2] <= 24 && a[3] <= 24 && a[0] + a[2] <= C.w && a[1] + a[3] <= C.h, 'vùng ảnh đại diện hợp lệ');
  const A = C.motion.arms;
  assert.ok(A.l[1] < A.r[0] && A.elbow > E.y && A.bot < C.h, 'vùng tay hợp lệ');
  const doc = app.win.document,
    input = doc.getElementById('in') as HTMLInputElement,
    say = async (t: string) => {
      input.value = t;
      doc.getElementById('send')!.click();
      await wait(250);
    };
  await say('danh sách ava');
  assert.ok(doc.body.textContent!.includes('Hollow Sovereign'), 'danh sách ava có Hollow Sovereign');
  await say('đổi sang hollow sovereign');
  assert.strictEqual(W.cur, 'hollow-sovereign');
  await say('về zune');
  assert.strictEqual(W.cur, 'me', 'về zune ra Zune gốc');
  await say('đổi sang robot');
  assert.strictEqual(W.cur, 'ultron', '"robot" vẫn là Ultron');
  assert.deepStrictEqual(app.errors, []);
});
