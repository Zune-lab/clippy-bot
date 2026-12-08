/* mochi-walk.js: khung di NGANG cho Mochi (nhin tu ben canh, huong sang phai).
   Ve lai kieu chibi (dau to, than ngan, chan map) cho cung ty le voi ban nhin thang trong mochi-cat.js.
   Dung yen / go phim van dung ban nhin thang. */
(function () {
  var W = 24, SPRITE_H = 26;     // cao 26 hang, chan cham day anh nhu ban nhin thang (28 hang, bo khan o duoi)
  var FLIP = false;              // doi thanh true neu meo di lui (bi nguoc huong)
  var FR = {};

  // [x, chuoi] theo tung hang. BODY ve truoc, HEAD de len tren, SCARF de len nua, chan ve xen ke.
  var BODY = {
    // duoi cong len phia sau
    5: [[0, 'oo']], 6: [[0, 'obo']], 7: [[0, 'obo']], 8: [[0, 'odo']], 9: [[0, 'obo']], 10: [[1, 'obo']],
    11: [[2, 'o' + 'bbdbb']],
    12: [[1, 'o' + 'bbbbbbb']],
    13: [[1, 'o' + 'bdbbdbb']],
    14: [[1, 'o' + 'bbbbbbbbbbbbbb' + 'o']],
    15: [[1, 'o' + 'bdbbdbbdbbdbbb' + 'o']],
    16: [[1, 'o' + 'bbbbbbbbbbbbbb' + 'o']],
    17: [[1, 'o' + 'bbdbbdbbdbbdbb' + 'o']],
    18: [[1, 'o' + 'bbbbbbbbbbbbbb' + 'o']],
    19: [[1, 'o' + 'bbb' + 'wwwwwwwwww' + 'bo']],
    20: [[1, 'o' + 'bb' + 'wwwwwwwwwwww' + 'o']],
    21: [[2, 'o'.repeat(14)]]
  };
  var HEAD = [
    [[14, 'otgo']],
    [[13, 'oahaaAo']],
    [[10, 'oo'], [13, 'oaaaaAo'], [21, 'oo']],
    [[9, 'obbo'], [14, 'oAAAo'], [20, 'obbo']],
    [[8, 'obiib'], [13, 'oooooo'], [19, 'biibo']],
    [[7, 'o' + 'bbbbdbbdbbbbbbb' + 'o']],
    [[7, 'o' + 'b'.repeat(15) + 'o']],
    [[7, 'o' + 'b'.repeat(15) + 'o']],
    [[7, 'o' + 'b'.repeat(15) + 'o']],
    [[7, 'o' + 'b'.repeat(12) + 'wwp' + 'o']],
    [[7, 'o' + 'b'.repeat(10) + 'wwwww' + 'o']],
    [[8, 'o' + 'b'.repeat(8) + 'wwwwww' + 'o']],
    [[9, 'o'.repeat(13)]]
  ];
  var SCARF = [
    [[7, 'oszszszszszso']],
    [[7, 'ozSzSzSzSzSzo']],
    [[8, 'ozszszszszo'], [8, 'o']],
    [[9, 'ozszo']],
    [[9, 'oSSSo']]
  ];
  // [dx cap A, nhac cap A, dx cap B, nhac cap B]; cap A = chan truoc gan + chan sau xa, cap B = nguoc lai
  var PH = [[-1, 0, 1, 0], [0, 1, 0, 0], [1, 0, -1, 0], [0, 0, 0, 1]];

  function frame(p, C) {
    if (FR[p]) return FR[p];
    var pal = C.pal, cv = document.createElement('canvas');
    cv.width = C.w; cv.height = C.h;
    var q = cv.getContext('2d'), Y0 = C.h - SPRITE_H, bob = (p & 1) ? -1 : 0, d = PH[p];
    function dot(ch, x, y) { if (ch === '.' || !pal[ch]) return; q.fillStyle = pal[ch]; q.fillRect(x, y, 1, 1); }
    function put(segs, y) { segs.forEach(function (s) { for (var i = 0; i < s[1].length; i++) if (s[0] + i < W) dot(s[1][i], s[0] + i, y); }); }
    function leg(x, lift, far) {
      var y, c = far ? 'd' : 'b';
      for (y = 22 - lift; y <= 24 - lift; y++) { dot('o', x, Y0 + y); dot(c, x + 1, Y0 + y); dot(c, x + 2, Y0 + y); dot('o', x + 3, Y0 + y); }
      dot('o', x, Y0 + 25 - lift); dot('w', x + 1, Y0 + 25 - lift); dot('w', x + 2, Y0 + 25 - lift); dot('o', x + 3, Y0 + 25 - lift);
    }
    var y;
    leg(2 + d[0], d[1], true);      // chan sau xa
    leg(11 + d[2], d[3], true);     // chan truoc xa
    for (y in BODY) put(BODY[y], Y0 + (+y) + bob);
    HEAD.forEach(function (r, i) { put(r, Y0 + i + bob); });
    SCARF.forEach(function (r, i) { put(r, Y0 + 12 + i + bob); });
    leg(5 + d[2], d[3], false);     // chan sau gan
    leg(13 + d[0], d[1], false);    // chan truoc gan
    return (FR[p] = cv);
  }

  // mat ve bang code de van chop va nhin duoc: tong 3 x 3 diem anh, nhin ve phia truoc
  function eye(q, C, ey, blink) {
    if (blink) { q.fillStyle = C.pal.o; q.fillRect(17, ey + 1, 3, 1); return; }
    q.fillStyle = '#9cc4f1'; q.fillRect(17, ey, 3, 3);
    q.fillStyle = '#2b1c2e'; q.fillRect(19, ey + 1, 1, 2);
    q.fillStyle = '#ffffff'; q.fillRect(17, ey, 1, 1);
  }
  window.__mochiFrame = frame; window.__mochiEye = eye;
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
      eye(q, C, ey, blink);
      q.restore();
    };
    setInterval(function () { if (!document.hidden && Math.abs(vx) > 2) window.paint(); }, 70);
  });
})();