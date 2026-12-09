/* auto-motion.js: tu nhan biet dau / than / chan cua nhan vat tuy chinh, roi tao chuyen dong di va go phim.
   Tat cho 1 nhan vat: them  motion:false  vao file nhan vat.
   Neu doan sai vung: them  motion:{headEnd:17,feetTop:24,mid:11}  (so hang/cot trong rows).
   Nhan vat co tay rieng (khong nam trong dau/than/chan): them  motion:{arms:{l:[0,6],r:[17,23],elbow:26,bot:36}}
   (l / r = cot dau-cuoi cua tay trai / phai trong rows, elbow = hang khuyu tay, bot = hang cuoi cung cua nam dam).
   Co arms thi: di bo tay vung nguoc chan; go phim thi canh tay o BEN BAN PHIM vua go nhac len roi cham xuong moi lan bam,
   dau gat, mat liec ve ben do. Khong co arms thi chi gat dau. Ben trai/phai tinh theo hinh (pet.hs), khong theo man hinh. */
(function () {
  var INFO = {};

  function analyze(C) {
    var r = C.rows,
      w = C.w,
      h = C.h,
      x,
      y;
    var has = function (s) {
      return /[^.]/.test(s);
    };
    var top = 0;
    while (top < h - 1 && !has(r[top])) top++;
    var bot = h - 1;
    while (bot > top && !has(r[bot])) bot--;
    var E = C.eyes;
    var feetH = Math.max(3, Math.round((bot - top + 1) * 0.16));
    var feetTop = bot - feetH + 1;
    var headEnd = E ? E.y + E.h + 3 : Math.round(top + (bot - top) * 0.6);
    headEnd = Math.min(headEnd, feetTop - 2);
    var minX = w,
      maxX = 0;
    for (y = feetTop; y <= bot; y++) {
      for (x = 0; x < w; x++) {
        if (r[y][x] !== '.') {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
        }
      }
    }
    var mid = maxX > minX ? Math.round((minX + maxX + 1) / 2) : Math.round(w / 2);
    var o = C.motion && typeof C.motion === 'object' ? C.motion : {};
    var a = o.arms,
      arms = null;
    if (a && a.l && a.r && a.l[1] < a.r[0]) {
      arms = {
        l: a.l,
        r: a.r,
        elbow: a.elbow != null ? a.elbow : Math.round(headEnd + (bot - headEnd) * 0.55),
        bot: a.bot != null ? a.bot : bot,
      };
    }
    return {
      arms: arms,
      top: top,
      bot: bot,
      headEnd: o.headEnd != null ? o.headEnd : headEnd,
      feetTop: o.feetTop != null ? o.feetTop : feetTop,
      mid: o.mid != null ? o.mid : mid,
    };
  }

  function info(C) {
    return INFO[C.id] || (INFO[C.id] = analyze(C));
  }
  window.autoMotionInfo = function (id) {
    var C = CLIPPY.CH[id || CLIPPY.cur];
    return C && C.rows ? info(C) : null;
  };

  window.addEventListener('load', function () {
    var orig = CLIPPY.hooks.paint;
    if (typeof orig !== 'function') {
      console.warn('auto-motion: khong thay ham paint');
      return;
    }

    CLIPPY.hooks.paint = function () {
      var C = CLIPPY.CH[CLIPPY.cur];
      if (!C || !C.custom || C.motion === false || !C.eyes || !C.rows || !CLIPPY.base || CLIPPY.RM.matches)
        return orig();
      var sl = CLIPPY.A.classList.contains('sleep');
      var walking = !sl && Math.abs(CLIPPY.pet.vx) > 2;
      var typing = !sl && !walking && Date.now() - CLIPPY.pet.typed < 1500;
      if (!walking && !typing) return orig();

      var f = Math.floor(Date.now() / 140) % 4,
        P = CLIPPY.pet,
        hs = typing ? (P.hs < 0 ? -1 : 1) : 0, // tay dang go (theo huong cua hinh)
        tap = typing ? P.tk & 1 : 0; // moi lan bam doi 1 lan: tay cham phim sau / nong
      var k =
        CLIPPY.cur +
        '|' +
        (walking ? 'w' : 't') +
        f +
        '|' +
        hs +
        tap +
        '|' +
        CLIPPY.pet.blink +
        CLIPPY.pet.eyeX +
        CLIPPY.pet.eyeY;
      if (k === CLIPPY.pk) return;
      CLIPPY.pk = k;

      var I = info(C),
        q = CLIPPY.clip.getContext('2d'),
        w = C.w;
      var hh = I.headEnd + 1,
        ft = I.feetTop;
      if (hh < 1 || ft <= hh || I.mid < 1 || I.mid >= w) return orig();
      var bob = walking && f & 1 ? -1 : 0;
      var nod = typing && f & 2 ? 1 : 0;
      var L = walking && f === 1 ? -1 : 0;
      var R = walking && f === 3 ? -1 : 0;
      var fy = ft - 1,
        fh = I.bot - ft + 2;
      var seg = function (sx, sy, sw, sh, dy) {
        if (sw > 0 && sh > 0) q.drawImage(CLIPPY.base, sx, sy, sw, sh, sx, sy + dy, sw, sh);
      };
      // hai chan, tach tai I.mid; cot x0..x1 cua hang y0..y1
      var feet = function (y0, y1, x0, x1) {
        if (y1 < y0) return;
        seg(x0, y0, I.mid - x0, y1 - y0 + 1, L);
        seg(I.mid, y0, x1 - I.mid + 1, y1 - y0 + 1, R);
      };

      q.clearRect(0, 0, CLIPPY.clip.width, CLIPPY.clip.height);
      q.imageSmoothingEnabled = false;
      var Ar = I.arms;
      if (!Ar) {
        seg(0, hh, w, ft - hh, bob);
        seg(0, 0, w, hh, bob + nod);
        feet(fy, I.bot, 0, w - 1);
      } else {
        var mx0 = Ar.l[1] + 1,
          mx1 = Ar.r[0] - 1,
          lw = Ar.l[1] + 1,
          rw = w - Ar.r[0];
        // tay vung nguoc chan khi di; go phim thi canh tay ben vua go nhac len (cham xuong theo tung phim)
        var aL = walking && f === 3 ? -1 : 0,
          aR = walking && f === 1 ? -1 : 0;
        if (hs < 0) aL = -(2 + tap);
        if (hs > 0) aR = -(2 + tap);
        seg(mx0, hh, mx1 - mx0 + 1, ft - hh, bob);
        seg(0, hh, lw, Ar.elbow - hh, bob);
        seg(Ar.r[0], hh, rw, Ar.elbow - hh, bob);
        seg(0, Ar.elbow, lw, Ar.bot - Ar.elbow + 1, bob + aL);
        seg(Ar.r[0], Ar.elbow, rw, Ar.bot - Ar.elbow + 1, bob + aR);
        seg(0, 0, w, hh, bob + nod);
        feet(fy, Math.min(Ar.bot, I.bot), mx0, mx1);
        feet(Math.max(fy, Ar.bot + 1), I.bot, 0, w - 1);
      }
      q.save();
      q.translate(0, bob + nod);
      CLIPPY.paintEyes(q, C, CLIPPY.pet.blink, typing ? hs : CLIPPY.pet.eyeX, typing ? 1 : CLIPPY.pet.eyeY);
      q.restore();
    };

    // nhip ve khung hinh do animOn() (behaviour.js) lo, chi chay khi dang di hoac go phim
  });
})();
