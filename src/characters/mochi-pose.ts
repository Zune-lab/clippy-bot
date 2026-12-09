/* mochi-pose.js: dáng đứng yên và gõ phím của Mochi (nhìn thẳng), vẽ bằng code, cùng kiểu mochi-walk.js.
     đứng yên: ngồi thở (ngực phồng, đầu nhấp nhẹ), đuôi đung đưa, thỉnh thoảng giật tai, tay đặt hai bên bụng
     gõ phím : ngồi sau bàn phím, gõ bên nào thì tay bên đó nhấn (P.hs), đầu gật, mắt nhìn xuống bàn phím về phía tay đang gõ
   Đang đi thì nhường cho mochi-walk.js. Tắt: thêm  pose:false  vào mochi-cat.js. */
(function () {
  var W = 24,
    H = 28;
  var X = { k: '#d5d9ea', K: '#9aa1bd', L: '#4b5073', y: '#fff6c9' }; // màu thêm cho bàn phím
  var FR = {},
    FRSIG = '';
  var Layer;

  function pal(C) {
    return Object.assign({}, C.pal, X);
  }
  function mir(x) {
    return 23 - x; // đối xứng qua tâm 11.5
  }

  /* ---- các bộ phận dùng chung ---- */
  function earPix(L, hy, tw, left) {
    // tai nhọn: tw = 1 thì giật xuống 1 hàng
    var y0 = 3 + hy + tw,
      rows = [
        [3, 4],
        [3, 5],
        [3, 6],
        [3, 7],
      ],
      i,
      r,
      x;
    for (i = 0; i < rows.length; i++)
      for (x = rows[i][0]; x <= rows[i][1]; x++) L.set(left ? x : mir(x), y0 + i, 'b');
    L.set(left ? 4 : mir(4), y0 + 2, 'i');
    L.set(left ? 4 : mir(4), y0 + 3, 'i');
    L.set(left ? 5 : mir(5), y0 + 3, 'i');
  }

  function head(q, P, o) {
    var hy = o.hy,
      L = new Layer(),
      cy = 11 + hy;
    L.oval(11.5, cy, 9, 6.4, 'b');
    earPix(L, hy + 1, o.twL, true);
    earPix(L, hy + 1, o.twR, false);
    // má: vằn cam hai bên
    [0, 2].forEach(function (d) {
      L.set(3, cy - 1 + d, 'd');
      L.set(4, cy - 1 + d, 'd');
      L.set(20, cy - 1 + d, 'd');
      L.set(19, cy - 1 + d, 'd');
    });
    // vằn trán
    L.set(10, cy - 5, 'd');
    L.set(10, cy - 4, 'd');
    L.set(13, cy - 5, 'd');
    L.set(13, cy - 4, 'd');
    // mõm kem, mũi hồng, miệng chữ w
    L.oval(11.5, cy + 2.4, 3.4, 2, 'w');
    L.set(11, cy + 1, 'p');
    L.set(12, cy + 1, 'p');
    L.set(10, cy + 3, 'o');
    L.set(13, cy + 3, 'o');
    L.set(11, cy + 4, 'o');
    L.set(12, cy + 4, 'o');
    L.draw(q, P);
    // quả táo trên đầu
    var A = new Layer();
    A.oval(11.5, cy - 7, 2.7, 2.3, 'a');
    A.set(10, cy - 8, 'h');
    A.set(11, cy - 10, 't');
    A.set(12, cy - 10, 't');
    A.set(13, cy - 10, 'g');
    A.draw(q, P);
  }

  function eyes(q, P, o) {
    var cy = 11 + o.hy,
      y = cy - 2,
      ex = Math.max(0, Math.min(2, 1 + o.ex)),
      ey = o.ey > 0 ? 1 : 0;
    [6, 15].forEach(function (x) {
      if (o.blink) {
        q.fillStyle = P.o;
        q.fillRect(x, y + 2, 3, 1);
        return;
      }
      if (o.down) {
        // nhìn xuống bàn phím: mí trên sụp, chỉ lộ nửa dưới tròng
        q.fillStyle = P.o;
        q.fillRect(x, y + 1, 3, 1);
        q.fillStyle = '#9cc4f1';
        q.fillRect(x, y + 2, 3, 2);
        q.fillStyle = '#2b1c2e';
        q.fillRect(x + (o.hand ? (o.hand < 0 ? 0 : 2) : 1), y + 2, 1, 2); // liếc về phía tay đang gõ
        return;
      }
      q.fillStyle = '#9cc4f1';
      q.fillRect(x, y, 3, 4);
      q.fillStyle = '#2b1c2e';
      q.fillRect(x + ex, y + 1 + ey, 1, 2); // ex đã kẹp 0..2: trái, giữa, phải
      q.fillStyle = '#fff';
      q.fillRect(x, y, 1, 1);
    });
  }

  function scarf(q, P, o) {
    var L = new Layer(),
      y0 = 17 + o.hy,
      x,
      y;
    for (y = y0; y < y0 + 2; y++) for (x = 6; x <= 17; x++) L.set(x, y, (x + y) & 1 ? 'z' : 's');
    for (y = y0 + 2; y < y0 + 6; y++) for (x = 14; x <= 15; x++) L.set(x, y, (x + y) & 1 ? 'z' : 's');
    for (x = 14; x <= 15; x++) L.set(x, y0 + 6, 'S');
    L.draw(q, P);
  }

  function idleFrame(C, o) {
    var P = pal(C),
      cv = document.createElement('canvas'),
      q;
    cv.width = W;
    cv.height = H;
    q = cv.getContext('2d');
    var b = [0, 0.3, 0.7, 1, 1, 0.7, 0.3, 0][o.i & 7],
      sw = Math.round(1.4 * Math.sin((2 * Math.PI * (o.i & 7)) / 8));
    o.hy = o.sl ? 1 : b >= 0.7 ? -1 : 0;
    // đuôi (sau thân)
    var T = new Layer();
    T.line([16, 25], [20, 25], 2, 'b');
    T.line([20, 24], [21 + sw * 0.5, 20], 2, 'b');
    T.line([21 + sw * 0.5, 20], [20 + sw, 16], 2, 'd');
    T.draw(q, P);
    // chân sau
    var F = new Layer();
    F.oval(8.5, 26.2, 2.8, 1.6, 'b');
    F.oval(14.5, 26.2, 2.8, 1.6, 'b');
    [7, 9, 13, 15].forEach(function (x) {
      F.set(x, 27, 'w');
    });
    F.draw(q, P);
    // thân, bụng kem
    var B = new Layer(),
      ry = 4.6 + 0.8 * b;
    B.oval(11.5, 22 - 0.4 * b, 5 + 0.3 * b, ry, 'b');
    B.oval(11.5, 22.6 - 0.4 * b, 3.1, 3.2, 'w');
    B.draw(q, P);
    scarf(q, P, { hy: 0 });
    // hai tay đặt hai bên bụng, đung đưa theo nhịp thở
    var a = b >= 0.7 ? 0 : 1;
    [5.3, 17.7].forEach(function (x) {
      var A = new Layer();
      A.oval(x, 21.4 + a * 0.5, 1.6, 3, 'b');
      A.set(Math.round(x), 23 + a, 'w');
      A.set(Math.round(x), 24 + a, 'w');
      A.draw(q, P);
    });
    head(q, P, o);
    eyes(q, P, o);
    return cv;
  }

  function typeFrame(C, o) {
    var P = pal(C),
      cv = document.createElement('canvas'),
      q;
    cv.width = W;
    cv.height = H;
    q = cv.getContext('2d');
    var right = o.hand > 0, // tay nào đang nhấn: theo nửa bàn phím vừa gõ (o.hand: -1 trái, 1 phải; hình có lật ngang thì đã tính sẵn)
      tap = o.f & 1, // mỗi lần bấm, tay nhấn chạm phím sâu / nông xen kẽ
      nod = (o.f >> 1) & 1;
    o.hy = 2 + nod;
    o.down = 1;
    // đuôi vẫy theo phím
    var T = new Layer();
    T.line([15, 22], [20, 22], 2, 'b');
    T.line([20, 21], [21 + (right ? 1 : 0), 17], 2, 'b');
    T.line([21 + (right ? 1 : 0), 17], [20 + (right ? 1 : -1), 13], 2, 'd');
    T.draw(q, P);
    // thân ngồi sau bàn phím
    var B = new Layer();
    B.oval(11.5, 22, 4.8, 4.8, 'b');
    B.draw(q, P);
    scarf(q, P, { hy: 1 });
    // hai tay: tay nhấn thì áp xuống phím, tay kia nhấc lên
    [
      { x: 5, down: !right },
      { x: 17, down: right },
    ].forEach(function (h) {
      var A = new Layer(),
        py = h.down ? 23 - tap * 0.6 : 20.5;
      A.line([h.x + 1, 18], [h.x + 1, py - 1], 2, 'b');
      A.oval(h.x + 1.5, py, 2.3, 1.7, 'w');
      A.draw(q, P);
    });
    // bàn phím: mặt phím + thân dày
    var K = new Layer(),
      x,
      y;
    for (y = 24; y <= 25; y++) for (x = 3; x <= 20; x++) K.set(x, y, (x + y) & 1 ? 'k' : 'K');
    for (x = 3; x <= 20; x++) K.set(x, 26, 'L');
    K.draw(q, P);
    // phím vừa bị nhấn sáng lên: nằm dưới tay đang gõ, đổi chỗ theo nhịp
    q.fillStyle = '#fff6c9';
    q.fillRect(right ? [16, 14, 12, 15][o.f & 3] : [6, 8, 10, 7][o.f & 3], 24, 2, 1);
    head(q, P, o);
    eyes(q, P, o);
    return cv;
  }

  /* kiểm thử/xem trước: window.__mochiPose.idle(i, opts) và .type(f) */
  window.__mochiPose = {
    idle: function (C, i, o) {
      o = Object.assign({ i: i, ex: 0, ey: 0, blink: 0, twL: 0, twR: 0, sl: 0 }, o);
      return idleFrame(C, o);
    },
    type: function (C, f, o) {
      o = Object.assign({ f: f, hand: 1, ex: 0, ey: 0, blink: 0, twL: 0, twR: 0 }, o);
      return typeFrame(C, o);
    },
  };

  window.addEventListener('load', function () {
    var inner = CLIPPY.hooks.paint;
    if (typeof inner !== 'function') {
      console.warn('mochi-pose: khong thay ham paint');
      return;
    }
    Layer = window.__mochiLayer;
    if (!Layer) {
      console.warn('mochi-pose: thieu mochi-walk.js');
      return;
    }
    // ảnh đại diện lấy từ khung đứng yên vẽ bằng code, cùng nét với lúc chạy (không dùng sprite tĩnh trong mochi-cat)
    CLIPPY.ava.mochi = function (C) {
      return C.pose === false ? null : idleFrame(C, { i: 0, ex: 0, ey: 0, blink: 0, twL: 0, twR: 0, sl: 0 });
    };
    CLIPPY.redrawAva();
    CLIPPY.hooks.paint = function () {
      var C = CLIPPY.CH[CLIPPY.cur];
      if (!C || C.id !== 'mochi' || C.pose === false || !CLIPPY.base) return inner();
      var P = CLIPPY.pet,
        sl = CLIPPY.A.classList.contains('sleep');
      if (!sl && Math.abs(P.vx) > 2) return inner(); // đang đi: mochi-walk.js lo
      var typing = !sl && Date.now() - P.typed < 1500,
        step = CLIPPY.RM.matches ? 0 : P.ph & 7,
        tw = !sl && step === 5 && (P.ph >> 3) % 3 === 0 ? 1 : 0,
        k = typing
          ? 'mt|' + (P.tk & 3) + '|' + (P.hs < 0 ? 'l' : 'r') + '|' + P.blink
          : 'mi|' + (sl ? 'z' : step + '|' + tw + '|' + P.blink + P.eyeX + P.eyeY);
      if (k === CLIPPY.pk) return;
      CLIPPY.pk = k;
      var sg = window.__mochiPalSig(C.pal);
      if (sg !== FRSIG) {
        FR = {}; // đổi bảng màu thì bỏ khung cũ
        FRSIG = sg;
      }
      var q = CLIPPY.clip.getContext('2d'),
        fk = k + (sl ? 's' : '');
      var cv =
        FR[fk] ||
        (FR[fk] = typing
          ? typeFrame(C, { f: P.tk & 3, hand: P.hs < 0 ? -1 : 1, ex: 0, ey: 1, blink: P.blink })
          : idleFrame(C, {
              i: sl ? 0 : step,
              sl: sl,
              blink: sl ? 1 : P.blink,
              ex: P.eyeX,
              ey: P.eyeY,
              twL: tw,
              twR: 0,
            }));
      q.clearRect(0, 0, CLIPPY.clip.width, CLIPPY.clip.height);
      q.drawImage(cv, 0, 0);
    };
  });
})();
