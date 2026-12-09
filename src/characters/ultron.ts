/* ===== Nhân vật tùy chỉnh: Ultron (Avengers: Age of Ultron, bản Prime) =====
   Sprite 40 x 64 điểm ảnh, vẽ theo 3 ảnh tham chiếu (cận mặt, concept toàn thân, nhìn từ sau): sọ hẹp có vết nứt đỏ,
   mặt nạ thon xuống cằm có lưới miệng, cáp vòng hai bên má, vai tròn to lộ lõi đỏ phía trong, tấm kính đen và dải chéo
   ở ngực, sống lưng giữa có đèn đỏ, bụng đốt hẹp, tấm giáp đùi, gối đỏ, bàn chân có vuốt.
   Phần rows được SINH TỰ ĐỘNG bởi tools/gen-ultron.js (sửa hình khối trong file đó rồi chạy `npm run ultron` để dán lại), đừng sửa tay.
   Mắt đỏ vẽ bằng code nên biết liếc theo chuột và chớp. Đi, gõ phím do auto-motion tự tạo từ rows.
   Đổi sang: "đổi sang ultron", "đổi sang robot". */
CLIPPY_CHARS.push({
  id: 'ultron',
  name: 'Ultron',
  alias: ['robot', 'rô bốt', 'người máy', 'ultron avengers'],
  hello: 'Ultron đây. Không có lịch nào lọt khỏi tầm mắt ta.',
  s: 2, // mỗi điểm ảnh = 2 điểm màn hình (nhân vật cao khoảng 80 x 128)
  run: 95, // robot nặng nên chạy chậm hơn Mochi
  pal: {
    o: '#0b0c10', // viền ngoài
    d: '#1d2026', // sâu nhất
    D: '#2b3038', // khe tối, kính
    j: '#434a54', // khớp, ống dẫn
    m: '#6f7882', // thép xám
    l: '#98a1ab', // mép sáng
    c: '#9b8a76', // ánh đồng ấm trên vai và dải ngực (như ảnh phim)
    k: '#c9d0d6', // điểm sáng
    r: '#ff3b3b', // đỏ sáng: lõi, khe, gối
    R: '#7d1219', // đỏ tối
  },
  // Mắt đỏ: x = cột bắt đầu từng mắt, y = hàng, w/h = cỡ tròng; điểm sáng nhỏ ở giữa là đồng tử
  eyes: {
    x: [15, 22],
    y: 7,
    w: 3,
    h: 2,
    iris: '#ff2d2d',
    pupil: '#ffe3d6',
    pw: 1,
    ph: 1,
    lid: '#7d1219',
  },
  // tay Ultron nằm ngoài đầu/thân/chân: khai báo để auto-motion cho tay vung khi đi, gõ phím bên nào thì tay bên đó nhấc
  motion: { arms: { l: [0, 9], r: [30, 39], elbow: 40, bot: 55 }, headEnd: 17, feetTop: 46, mid: 20 },
  ava: [8, 0, 24, 24], // vùng cắt làm ảnh đại diện: đầu và vai
  rows: [
    '..............oollllllldoo..............',
    '.............ollmmmmmmmmldo.............',
    '............oolmmRmmmmRmmdoo............',
    '...........ojolmmrmmmmrmmdojo...........',
    '..........ojolmmRmmmmmmRmmdojo..........',
    '.........ojoolmmrmmmmmmrmmdoojo.........',
    '.........oloolojjjjjjjjjjodoolo.........',
    '.........oloolDDDDDDDDDDDDdoolo.........',
    '..........ooodRDDDRDDRDDDRdooo..........',
    '.........ojDooDDDDDooDDDDDojDoo.........',
    '.........ojDooolmmmjjmmmdoojDoo.........',
    '.........ooDooodmmmjjmmmdoojDoo.........',
    '..........oooo.oljljjljlo.oooo..........',
    '...........ojo.odDDDDDDdo.ojo...........',
    '............ojo.oddddddo.ojo............',
    '.............o..omdjjddo..o.............',
    '................omjddjdo................',
    '................omjrrjdo................',
    '................omjddjdo................',
    '....oooooo......omjRRjdo......oooooo....',
    '..oollllldoooo..omjddjdo..oooollllldoo..',
    '.ollmmmmmmldRRoooddddddoooRRllmmmmmmldo.',
    'olmmmmcccmmmdRjjjjjjjojjjjRlmmmcccmmmmdo',
    'lmmmcrrrDDcmmdddddjDDoddddlmmcDDDDDcmmmd',
    'lmmcrmRmrmDmmdodddjrDodddolmmDmmmmmDcmmd',
    'lmmDrmmmrmmmmdddddjDDodddclmmmmmmmmmDmmd',
    'dmDmmrrrmmmmmdmdddjDRoddcmlmmmmmmmmmmDmd',
    'olmmmmmmmmmRRRmmddjrrodcmmRRRmmmmmmmmmdo',
    'oddmmmmmmmmrRRDmmdjrrocmmDRrRmmmmmmmmddo',
    '.ooddmmmmmdRRRmmmmjDDommmmRRRdmmmmmddoo.',
    '..olmdddddRRRddmmmjDRommmddRRRdddddmdo..',
    '..olmDmjdRRRdjjjjjjjjjjjjjjdRRRljmDmdo..',
    '..olmDmjdRooojdddddddddddddoooRljmDmdo..',
    '..olmDmjdo..ojDjjjjjjjjjjDdo..oljmDmdo..',
    '..olmDmjdo..odDddddddddddDdo..oljmDmdo..',
    '..olmDmjdo...ojDjjjjjjjjDdo...oljmDmdo..',
    '..oddddddoooooddddddddddddoooooddddddo..',
    '.ommmmmmdlllldoooooooooooolllllmmmmmmdo.',
    '.omjjrjjjdmmmdlllDRRRDDllllmmmdjjjrjjdo.',
    '.oddjjjddlmldddddDDDDDDdddlldmdddjjjddo.',
    'odllllllddlllldoooooooooollldddllllllldo',
    '.olmmmmmdollmmmllldoollllmmmddolmmmmmdo.',
    '.olmrDmjdodllmDDmjjoojjmDDmlddoljmDrmdo.',
    '.olmrDmjdoDllmDDmjjoojjmDDmldDodjmDrmdo.',
    '.olmrDmjoodllmDDmjjoojjmDDmlddoojmDrmdo.',
    '.olmDDmjo.odlmDDmjjoojjmDDmldo.ojmDDmdo.',
    '.olmDDmjo.oDDDDDDDDooDDDDDDDDo.ojmDDmdo.',
    '.olmmmmdo..olmDDmjjoojjmDDmlo..olmmmmdo.',
    '.oddddddo..odmDDmjjoojjmDDmdo..oddddddo.',
    'odmmmmmdo...olDDmmdoolmmDDdo...ommmmmmdo',
    '.omjjjjdo...olmmmddooddmmmdo...omjjjjdo.',
    '.omjjjjdo...ommmdoooooommmdo...omjjjjdo.',
    '.omjjjjdo..omjrrjdoooomjrrjdo..omjjjjdo.',
    '.omjjjjdo.odjjrrjjdoodjjrrjjdo.omjjjjdo.',
    '.oddddddo..oddddddooooddddddo..oddddddo.',
    '..oooooo...olllllldoolllllldo...oooooo..',
    '...........olmDmDmdoolmDmDmdo...........',
    '...........olmDmDmdoolmDmDmdo...........',
    '..........olmmDmDmdoolmDmDmmdo..........',
    '........ooodddDdDddooddDdDdddooo........',
    '.......ommmmmmmmmmdoommmmmmmmmmdo.......',
    '.......omjjjjjjjjjdoomjjjjjjjjjdo.......',
    '.......omjjjjjjjjjdoomjjjjjjjjjdo.......',
    '.......oddodododdddooddddodododdo.......',
  ],
});
