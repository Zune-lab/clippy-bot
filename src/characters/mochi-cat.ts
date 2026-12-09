/* ===== Nhân vật tùy chỉnh: Mochi (mèo cam đội táo, quàng khăn len) =====
   Mỗi file trong thư mục characters/ là một nhân vật. Muốn thêm nhân vật mới:
     1. Chép file này thành ten-moi.js rồi sửa id, name, alias, pal, rows, eyes.
     2. Thêm 'ten-moi.js' vào danh sách trong characters/index.js.
   Đổi nhân vật trong app: gõ "đổi ava", "đổi sang mochi", "đổi sang mèo cam", "danh sách ava"
   hoặc bấm nút đổi nhân vật như trước. */
CLIPPY_CHARS.push({
  id: 'mochi',                       // chữ thường, số, gạch ngang; không trùng nhân vật khác
  name: 'Mochi',                     // tên hiện trong app
  alias: ['mèo cam', 'mèo táo', 'mèo con'],  // gõ tên nào cũng đổi được (không cần dấu)
  hello: 'Meo! Mochi đây, mình ngồi canh lịch cho bạn nhé.',  // câu nói khi vừa đổi sang
  s: 4,                              // mỗi điểm ảnh = 4 điểm màn hình (nhân vật to khoảng 96 x 112)
  run: 130,                          // tốc độ khi đích ở xa (px/giây), đủ nhanh để chuyển sang dáng phi
  pal: {                             // mỗi ký tự trong rows ứng với một màu; '.' là trong suốt
    o: '#5b3320',                    // viền
    b: '#f4b66d', d: '#dd8a3a', w: '#fff3df', p: '#f28b9b', i: '#f7b3b0',
    a: '#d8353d', A: '#a82430', h: '#ff8a80', t: '#6a4727', g: '#4d9a47',
    s: '#9a6a47', z: '#7a4f35', S: '#5a3826'
  },
  // Mắt vẽ bằng code nên biết liếc theo chuột và chớp: x = cột bắt đầu của từng mắt, y = hàng, w/h = cỡ tròng
  eyes: { x: [6, 15], y: 10, w: 3, h: 4, iris: '#9cc4f1', pupil: '#2b1c2e', pw: 1, ph: 2, hi: '#ffffff', lid: '#5b3320' },
  ava: [2, 2, 20, 18],               // vùng cắt làm ảnh đại diện nhỏ: x, y, rộng, cao (tối đa 24 x 24)
  rows: [
    '..........otggo.........',
    '...oo....ootogo....oo...',
    '..obbo..oAAAAAAo..obbo..',
    '..obbbooAhaaaaaAoobbbo..',
    '.obbibboAhaaaaaAobbibbo.',
    '.obbiibbAaaaaaaAbbiibbo.',
    '.obbbiibbAaaaaAbbiibbbo.',
    '..oooobbbbAAAAbbbboooo..',
    '...obbbbbbdbbdbbbbbbo...',
    '..obbbbbbbdbbdbbbbbbbo..',
    '.obbbbbbbbbbbbbbbbbbbbo.',
    '.obbbbbbbbbbbbbbbbbbbbo.',
    '.obbbbbbbbbbbbbbbbbbbbo.',
    '.oddbbbbbbbbbbbbbbbbddo.',
    '.obbbbbbbwwppwwbbbbbbbo.',
    '.oddbbbbwwwoowwwbbbbddo.',
    '..obbbbbbwowwowbbbbbbo..',
    '...oobbbbwwwwwwbbbboo...',
    '....oozzsszzsszzssoo....',
    '...ozzsszzsszzsszzsso...',
    '..ozsszzsszzsszzsszzso..',
    '..oszzsszzsszzsszzsszo..',
    '...osszzsSSSSSSSSSSzo...',
    '...ozzsszbwwwwbbbboo....',
    '...osszzsbwwwwbbbbo.....',
    '...ozzsszbbbbbbbbbo.....',
    '...osszzswwbbwwbbbo.....',
    '...oSSSSSwwbbwwbbbo.....'
  ]
});
