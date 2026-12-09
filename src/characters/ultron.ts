/* ===== Nhân vật tùy chỉnh: Ultron (người máy thép xám, mắt đỏ, lõi đỏ ở ngực) =====
   Vẽ bằng điểm ảnh 24 x 40. Viền 'o' đã nằm sẵn trong rows. Mắt đỏ vẽ bằng code nên biết liếc theo chuột và chớp.
   Đi lại, gõ phím do auto-motion.js tự tạo từ rows (đầu / thân / chân / hai tay), không cần file dáng riêng.
   Đổi sang: "đổi sang ultron", "đổi sang robot". */
CLIPPY_CHARS.push({
  id: 'ultron',
  name: 'Ultron',
  alias: ['robot', 'rô bốt', 'người máy', 'ultron avengers'],
  hello: 'Ultron đây. Không có lịch nào lọt khỏi tầm mắt ta.',
  s: 3, // mỗi điểm ảnh = 3 điểm màn hình (nhân vật cao khoảng 72 x 120)
  run: 95, // robot nặng nên chạy chậm hơn Mochi
  pal: {
    o: '#0b0c10', // viền
    m: '#8f979f', // thép xám
    k: '#d3d9df', // mép sáng
    l: '#b9c0c7', // tấm sáng
    d: '#59606a', // bóng
    D: '#2a2f37', // khe tối
    j: '#3d434c', // khớp, ống dẫn
    r: '#ff2f35', // lõi đỏ sáng
    R: '#7b141b', // đỏ tối
  },
  // Mắt đỏ: x = cột bắt đầu từng mắt, y = hàng, w/h = cỡ tròng; điểm sáng nhỏ ở giữa là đồng tử
  eyes: {
    x: [9, 13],
    y: 4,
    w: 2,
    h: 2,
    iris: '#ff2d2d',
    pupil: '#ffe3d6',
    pw: 1,
    ph: 1,
    lid: '#7b141b',
  },
  // tay Ultron nằm ngoài đầu/thân/chân: khai báo để auto-motion cho tay vung khi đi và gõ phím bên nào thì tay bên đó nhấc
  motion: { arms: { l: [0, 6], r: [17, 23], elbow: 26, bot: 36 } },
  ava: [2, 0, 20, 20], // vùng cắt làm ảnh đại diện: đầu và vai
  rows: [
    '..........oooo..........',
    '.........okddko.........',
    '.......ookRddRkoo.......',
    '......ojkRmddmRkjo......',
    '......ojkDDDDDDkjo......',
    '......ojkDDDDDDkjo......',
    '......ojDddDDddDjo......',
    '......ojodmddmdojo......',
    '......ojoklDDlkojo......',
    '.......o.olDDlo.o.......',
    '.........odDDdo.........',
    '.........ojrrjo.........',
    '.....ooooojRRjooooo.....',
    '...ookmkkmmkkmmkkmkoo...',
    '..okkmkmkkmrrmkkmkmkko..',
    '.okRrmmmkkDrrDkkmmmDDko.',
    '.okRRmmmkmDrrDmkmmmmmko.',
    '.okmmmmokmDrrDmkommmmko.',
    '..odddookRlrrlRkoodddo..',
    '.okmmdookRlrrlRkoodmmko.',
    '.okmmdooRkmrrmkRoodmmko.',
    '.okmRdo.okjRRjko.odRmko.',
    '.okmRdooRkdrrdkRoodRmko.',
    '.okmmdo.okjRRjko.odmmko.',
    '.okmmdooRkddddkRoodmmko.',
    '.oDrrDo.okjddjko.oDrrDo.',
    'okmmmdo.oDllllDo.odmmmko',
    'okmRmdookmmDDmmkoodmRmko',
    'okmrRdookmmDDmmkoodRrmko',
    'okddddokmmdoodmmkoddddko',
    'okmmmdokmRdoodRmkodmmmko',
    'okdmDdokmRdoodRmkodDmdko',
    'okmmmdokmmdoodmmkodmmmko',
    'okDmDdokrrDooDrrkodDmDko',
    'odddddookmdoodmkoodddddo',
    'oDDDDDookddooddkooDDDDDo',
    '.ooooo.okddooddko.ooooo.',
    '......ookDdoodDkoo......',
    '.....okDmmdoodmmDko.....',
    '......ooooo..ooooo......',
  ],
});
