/* mochi-walk.js: khung di NGANG 4 chan cho Mochi (nhin tu ben canh, huong sang phai).
   Dung yen / go phim van dung ban nhin thang. */
(function () {
  var W = 24, SPRITE_H = 18;
  var FLIP = false;   // doi thanh true neu meo di lui (bi nguoc huong)
  var FR = {};

  var UP = [
    [[18, 'tg']],
    [[15, 'oahaaao']],
    [[15, 'oaaaaAo']],
    [[14, 'o'], [16, 'oAAAo'], [22, 'o']],
    [[1, 'oo'], [13, 'oi' + 'o'.repeat(7) + 'io']],
    [[0, 'obo'], [13, 'obbbdbdbbbo']],
    [[0, 'obo'], [13, 'o' + 'b'.repeat(9) + 'o']],
    [[1, 'obo'], [13, 'o' + 'b'.repeat(7) + 'wwp']],
    [[2, 'obo'], [4, 'o'.repeat(9)], [13, 'o' + 'b'.repeat(7) + 'wwo']],
    [[3, 'obdbdbdbbbo'], [14, 'o' + 'b'.repeat(5) + 'wwo']],
    [[2, 'obbdbdbbb'], [11, 'ozszszszo'], [20, 'oo']],
    [[2, 'o' + 'b'.repeat(8)], [11, 'oszszszso']],
    [[2, 'o' + 'b'.repeat(4) + 'w'.repeat(4)], [11, 'ozSzSzSzo']],
    [[3, 'o' + 'w'.repeat(10) + 'bbo']]
  ];
  // [dx cap A, nhac cap A, dx cap B, nhac cap B]; cap A = chan truoc gan + chan sau xa, cap B = nguoc lai
  var PH = [[-1, 0, 1, 0], [0, 1, 0, 0], [1, 0, -1, 0], [0, 0, 0, 1]];

  function frame(p, C) {
    if (FR[p]) return FR[p];
    var pal = C.pal, cv = document.createElement('canvas');
    cv.width = C.w; cv.height = C.h;
    var q = cv.getContext('2d'), Y0 = C.h - SPRITE_H, bob = (p & 1) ? -1 : 0, d = PH[p];
    function dot(ch, x, y) { if (ch === '.' || !pal[ch]) return; q.fillStyle = pal[ch]; q.fillRect(x, y, 1, 1); }
    function leg(x, lift, far) {
      var y, c = far ? 'd' : 'b';
      for (y = 13 - lift; y <= 16 - lift; y++) { dot('o', x, Y0 + y); dot(c, x + 1, Y0 + y); }
      dot('o', x, Y0 + 17 - lift); dot('w', x + 1, Y0 + 17 - lift);
    }
    leg(4 + d[0], d[1], true);     // chan sau xa
    leg(12 + d[2], d[3], true);    // chan truoc xa
    var yy, xx, row;
    for (yy = 0; yy < UP.length; yy++) {
      row = new Array(W).fill('.');
      UP[yy].forEach(function (s) { for (var i = 0; i < s[1].length; i++) if (s[0] + i < W) row[s[0] + i] = s[1][i]; });
      for (xx = 0; xx < W; xx++) dot(row[xx], xx, Y0 + yy + bob);
    }
    leg(7 + d[2], d[3], false);    // chan sau gan
    leg(15 + d[0], d[1], false);   // chan truoc gan
    return (FR[p] = cv);
  }

  window.addEventListener('load', function () {
    var inner = window.paint;
    if (typeof inner !== 'function') { console.warn('mochi-walk: khong thay ham paint'); return; }
    window.paint = function () {
      var C = CH[cur];
      if (!C || C.id !== 'mochi' || C.walk === false || !base || RM.matches) return inner();
      if (A.classList.contains('sleep') || Math.abs(vx) <= 2) return inner();
      var p = Math.floor(Date.now() / 140) % 4;
      var k = 'mw|' + p + '|' + blink;
      if (k === pk) return;
      pk = k;
      var q = clip.getContext('2d'), Y0 = C.h - SPRITE_H, bob = (p & 1) ? -1 : 0, ey = Y0 + 6 + bob;
      q.clearRect(0, 0, clip.width, clip.height);
      q.imageSmoothingEnabled = false;
      q.save();
      if (FLIP) { q.translate(clip.width, 0); q.scale(-1, 1); }
      q.drawImage(frame(p, C), 0, 0);
      if (blink) { q.fillStyle = C.pal.o; q.fillRect(19, ey + 1, 2, 1); }
      else { q.fillStyle = '#9cc4f1'; q.fillRect(19, ey, 1, 2); q.fillStyle = '#2b1c2e'; q.fillRect(20, ey, 1, 2); }
      q.restore();
    };
    setInterval(function () { if (!document.hidden && Math.abs(vx) > 2) window.paint(); }, 70);
  });
})();