/* auto-motion.js: tu nhan biet dau / than / chan cua nhan vat tuy chinh, roi tao chuyen dong di va go phim.
   Tat cho 1 nhan vat: them  motion:false  vao file nhan vat.
   Neu doan sai vung: them  motion:{headEnd:17,feetTop:24,mid:11}  (so hang/cot trong rows). */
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
    return {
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

      var f = Math.floor(Date.now() / 140) % 4;
      var k =
        CLIPPY.cur +
        '|' +
        (walking ? 'w' : 't') +
        f +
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

      q.clearRect(0, 0, CLIPPY.clip.width, CLIPPY.clip.height);
      q.imageSmoothingEnabled = false;
      q.drawImage(CLIPPY.base, 0, hh, w, ft - hh, 0, hh + bob, w, ft - hh);
      q.drawImage(CLIPPY.base, 0, 0, w, hh, 0, bob + nod, w, hh);
      q.drawImage(CLIPPY.base, 0, fy, I.mid, fh, 0, fy + L, I.mid, fh);
      q.drawImage(CLIPPY.base, I.mid, fy, w - I.mid, fh, I.mid, fy + R, w - I.mid, fh);
      q.save();
      q.translate(0, bob + nod);
      CLIPPY.paintEyes(q, C, CLIPPY.pet.blink, CLIPPY.pet.eyeX, typing ? 1 : CLIPPY.pet.eyeY);
      q.restore();
    };

    // nhip ve khung hinh do animOn() (behaviour.js) lo, chi chay khi dang di hoac go phim
  });
})();
