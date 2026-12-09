/* mochi-walk.js: dang di va chay nhin ngang cua Mochi (huong sang phai).
   Ve bang code theo nhip chan meo that:
     di  : 4 nhip, tung chan mot: sau gan -> truoc gan -> sau xa -> truoc xa
     chay: phi nuoc dai xoay: 2 chan sau -> duoi lung bay -> 2 chan truoc -> co lung bay
   Dung yen / go phim van dung ban nhin thang trong mochi-cat.js. */
(function () {
  var W = 24,
    H = 28,
    GROUND = 26; // hang 27 danh cho vien duoi ban chan
  var RUN_AT = 62; // nhanh hon toc do nay (px/giay) thi chuyen sang chay
  var N = { walk: 8, run: 8 };
  var CYCLE = { walk: 38, run: 84 }; // quang duong (px man hinh) cho 1 vong buoc
  var GAIT = {
    // thoi diem moi chan cham dat (0..1)
    walk: { duty: 0.65, stride: 5, lift: 2, hn: 0, fn: 0.25, hf: 0.5, ff: 0.75 },
    run: { duty: 0.3, stride: 7, lift: 3, hf: 0, hn: 0.12, fn: 0.5, ff: 0.62 },
  };
  var FR = {},
    FRSIG = '';
  // bộ nhớ đệm khung hình phụ thuộc bảng màu: đổi màu (chủ đề) thì vẽ lại, không dùng khung màu cũ
  function palSig(pal) {
    return Object.keys(pal)
      .map(function (k) {
        return k + pal[k];
      })
      .join();
  }

  function foot(g, t) {
    var p = ((t % 1) + 1) % 1;
    if (p < g.duty) return { x: g.stride * (0.5 - p / g.duty), y: 0, air: 0 }; // chan tru day ra sau
    var u = (p - g.duty) / (1 - g.duty);
    return {
      x: g.stride * (-0.5 + u * u * (3 - 2 * u)),
      y: g.lift * Math.sin(Math.PI * u),
      air: Math.sin(Math.PI * u),
    };
  }

  /* moi lop (chan, than, dau...) co vien rieng roi chong len nhau */
  function Layer() {
    this.m = {};
  }
  Layer.prototype.set = function (x, y, c) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && x < W && y >= 0 && y < H) this.m[x + ',' + y] = c;
  };
  Layer.prototype.oval = function (cx, cy, rx, ry, c) {
    for (var y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (var x = Math.floor(cx - rx); x <= cx + rx; x++)
        if (Math.pow((x - cx) / rx, 2) + Math.pow((y - cy) / ry, 2) <= 1) this.set(x, y, c);
  };
  Layer.prototype.line = function (a, b, w, c) {
    var n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))) * 2 + 1;
    for (var i = 0; i <= n; i++) {
      var x = Math.round(a[0] + ((b[0] - a[0]) * i) / n),
        y = Math.round(a[1] + ((b[1] - a[1]) * i) / n);
      for (var k = 0; k < w; k++) this.set(x + k, y, c);
    }
  };
  Layer.prototype.draw = function (q, pal) {
    var m = this.m,
      k,
      p;
    q.fillStyle = pal.o;
    for (k in m) {
      p = k.split(',').map(Number);
      [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].forEach(function (d) {
        if (!m[p[0] + d[0] + ',' + (p[1] + d[1])]) q.fillRect(p[0] + d[0], p[1] + d[1], 1, 1);
      });
    }
    for (k in m) {
      p = k.split(',').map(Number);
      q.fillStyle = pal[m[k]];
      q.fillRect(p[0], p[1], 1, 1);
    }
  };

  function pose(mode, i) {
    var g = GAIT[mode],
      t = i / N[mode],
      run = mode === 'run';
    var ext = run ? Math.cos(2 * Math.PI * (t - 0.46)) : 0; // +1 duoi dai, -1 co tron
    var air = run && ((t > 0.43 && t < 0.5) || t > 0.9);
    var bob = run
      ? air
        ? -2
        : t > 0.55 && t < 0.8
          ? 1
          : 0
      : Math.round(-0.6 * Math.max(0, Math.cos(4 * Math.PI * t)));
    return {
      g: g,
      t: t,
      run: run,
      ext: ext,
      bob: bob,
      hip: [6.5 - 1.2 * ext, 19 + bob - (run && ext < -0.5 ? 1 : 0)],
      sho: [14 + 0.8 * ext, 19 + bob],
      head: [17 + (run ? 0.5 * ext : 0), (run ? 14 : 13) + bob],
    };
  }

  function leg(q, pal, P, key, hind, far) {
    var f = foot(P.g, P.t - P.g[key]),
      L = new Layer(),
      c = far ? 'd' : 'b';
    var root = hind ? P.hip : P.sho,
      off = far ? 1 : 0;
    var top = [root[0] + off, root[1] + 1];
    var paw = [root[0] + off + f.x + (hind ? 0 : 0.5), GROUND - f.y + Math.min(0, P.bob)];
    var joint = hind
      ? [(top[0] + paw[0]) / 2 - 1.8, paw[1] - 2.5] // khop co chan sau gap ra sau
      : [(top[0] + paw[0]) / 2 - 1.2 * f.air, (top[1] + paw[1]) / 2 + 0.5]; // co tay chi gap khi nhac
    if (hind) {
      L.oval(top[0], top[1] + 0.5, 2, 2, c);
    }
    L.line(top, joint, 2, c);
    L.line(joint, paw, 2, c);
    L.line(paw, [paw[0] + 1, paw[1]], 2, far ? 'i' : 'w');
    L.draw(q, pal);
  }

  function tail(q, pal, P) {
    var L = new Layer(),
      b = [P.hip[0] - 2, P.hip[1] - 2],
      pts,
      s = Math.sin(2 * Math.PI * P.t);
    pts = P.run
      ? [b, [b[0] - 2, b[1] - 1], [b[0] - 4, b[1] - 1 + s]] // duoi bay thang ra sau
      : [b, [b[0] - 2, b[1] - 3], [b[0] - 2 + 0.6 * s, b[1] - 7], [b[0] + 0.8 * s, b[1] - 9]]; // duoi dung, dau cong
    for (var i = 1; i < pts.length; i++) L.line(pts[i - 1], pts[i], 2, i === pts.length - 1 ? 'd' : 'b');
    L.draw(q, pal);
  }

  function body(q, pal, P) {
    var L = new Layer(),
      h = P.hip,
      s = P.sho,
      mx = (h[0] + s[0]) / 2;
    L.oval(h[0], h[1], 3.4, 3.4, 'b');
    L.oval(mx, (h[1] + s[1]) / 2 - (P.ext < -0.5 ? 1 : 0), (s[0] - h[0]) / 2 + 1, 3, 'b'); // lung gu khi co
    L.oval(s[0], s[1], 3, 3.3, 'b');
    for (var k in L.m) {
      var p = k.split(',').map(Number);
      if (p[1] >= h[1] + 2 && p[0] > h[0])
        L.m[k] = 'w'; // bung trang
      else if (p[1] <= h[1] - 1 && (p[0] - Math.round(h[0])) % 3 === 1) L.m[k] = 'd'; // van lung
    }
    L.draw(q, pal);
  }

  function head(q, pal, P) {
    var x = Math.round(P.head[0]),
      y = Math.round(P.head[1]),
      L = new Layer(),
      i;
    L.oval(x, y, 4.6, 3.8, 'b');
    for (i = 0; i < 3; i++) {
      // hai tai nhon, tach khoi qua tao
      L.line([x - 5 + i * 0.4, y - 3 - i], [x - 3 - i * 0.6, y - 3 - i], 1, 'b');
      L.line([x + 3 + i * 0.6, y - 3 - i], [x + 5 - i * 0.4, y - 3 - i], 1, 'b');
    }
    L.set(x - 4, y - 4, 'i');
    L.set(x + 4, y - 4, 'i');
    L.oval(x + 3, y + 2, 2.2, 1.4, 'w');
    L.set(x + 5, y + 1, 'p');
    L.draw(q, pal);
    var scarf = new Layer(),
      flap = P.run ? Math.round(Math.sin(4 * Math.PI * P.t)) : 0;
    scarf.line([x - 4, y + 4], [x + 1, y + 5], 2, 's');
    if (P.run) scarf.line([x - 4, y + 4], [x - 7, y + 3 + flap], 2, 'z');
    else scarf.line([x - 2, y + 5], [x - 2, y + 7], 2, 'z');
    scarf.draw(q, pal);
    var apple = new Layer();
    apple.oval(x, y - 4.5, 1.6, 1.4, 'a');
    apple.set(x - 1, y - 6, 'h');
    apple.set(x, y - 7, 't');
    apple.set(x + 1, y - 7, 'g');
    apple.draw(q, pal);
  }

  function frame(mode, i, C) {
    var key = mode + i,
      sg = palSig(C.pal);
    if (sg !== FRSIG) {
      FR = {};
      FRSIG = sg;
    }
    if (FR[key]) return FR[key];
    var cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    var q = cv.getContext('2d'),
      pal = C.pal,
      P = pose(mode, i);
    leg(q, pal, P, 'hf', true, true);
    leg(q, pal, P, 'ff', false, true);
    tail(q, pal, P);
    body(q, pal, P);
    leg(q, pal, P, 'hn', true, false);
    leg(q, pal, P, 'fn', false, false);
    head(q, pal, P);
    return (FR[key] = cv);
  }

  // mat ve bang code de van chop duoc
  function eye(q, C, mode, i, blink) {
    var P = pose(mode, i),
      x = Math.round(P.head[0]) + 1,
      y = Math.round(P.head[1]) - 1;
    if (blink) {
      q.fillStyle = C.pal.o;
      q.fillRect(x, y + 1, 2, 1);
      return;
    }
    q.fillStyle = '#9cc4f1';
    q.fillRect(x, y, 2, 2);
    q.fillStyle = '#2b1c2e';
    q.fillRect(x + 1, y, 1, 2);
  }

  window.__mochiPalSig = palSig;
  window.__mochiLayer = Layer; // dùng chung với mochi-pose.js (dáng đứng yên và gõ phím)
  window.__mochiFrame = frame;
  window.__mochiEye = eye;
  window.addEventListener('load', function () {
    var inner = CLIPPY.hooks.paint;
    if (typeof inner !== 'function') {
      console.warn('mochi-walk: khong thay ham paint');
      return;
    }
    var dist = 0,
      last = 0;
    CLIPPY.hooks.paint = function () {
      var C = CLIPPY.CH[CLIPPY.cur];
      if (!C || C.id !== 'mochi' || C.walk === false || !CLIPPY.base || CLIPPY.RM.matches) return inner();
      if (CLIPPY.A.classList.contains('sleep') || Math.abs(CLIPPY.pet.vx) <= 2) {
        last = 0;
        return inner();
      }
      var now = performance.now(),
        mode = Math.abs(CLIPPY.pet.vx) > RUN_AT ? 'run' : 'walk';
      // khung hinh tinh theo quang duong da di, de ban chan khong bi truot
      if (last)
        dist = (dist + (Math.abs(CLIPPY.pet.vx) * Math.min(0.1, (now - last) / 1000)) / CYCLE[mode]) % 1;
      last = now;
      var i = Math.floor(dist * N[mode]) % N[mode];
      var k = 'mw|' + mode + i + '|' + CLIPPY.pet.blink;
      if (k === CLIPPY.pk) return;
      CLIPPY.pk = k;
      var q = CLIPPY.clip.getContext('2d');
      q.clearRect(0, 0, CLIPPY.clip.width, CLIPPY.clip.height);
      q.drawImage(frame(mode, i, C), 0, 0);
      eye(q, C, mode, i, CLIPPY.pet.blink);
    };
    // nhip ve khung hinh do animOn() (behaviour.js) lo, chi chay khi dang di
  });
})();
