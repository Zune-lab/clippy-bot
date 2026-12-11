/* ===== Nhân vật tùy chỉnh: Hollow Sovereign (vua máy gothic, bản gốc) =====
   Sprite 56 x 64 điểm ảnh, thu nhỏ từ bức vẽ 4K "Hollow Sovereign" (tools/sentinel): vương miện tia sừng vàng quanh mũ trụ,
   kính chữ T màu tím, vai giáp có gai vàng, lồng ngực hở xương sườn với lõi tím trong khung vàng, đai vàng, áo choàng rách,
   đại kiếm chống xuống đất ở giữa hai chân.
   Kính chữ T vẽ bằng code (ô mắt rộng 12 x 1): đồng tử sáng trượt trái phải theo chuột và chớp tắt. Đi, gõ phím do auto-motion tạo từ rows.
   Đổi sang: "đổi sang hollow sovereign", "đổi sang vua máy", "đổi sang robot tím". */
CLIPPY_CHARS.push({
  id: 'hollow-sovereign',
  name: 'Hollow Sovereign',
  alias: ['vua may', 'robot tim', 'robot vua', 'sovereign', 'robot hollow'],
  hello: 'Hollow Sovereign đây. Mọi lịch hẹn đều quỳ dưới chân ta.',
  s: 2, // mỗi điểm ảnh = 2 điểm màn hình (nhân vật cao khoảng 112 x 128)
  run: 90, // giáp nặng nên chạy chậm hơn Ultron
  pal: {
    o: '#050408', // viền ngoài
    m: '#14111c', // thép đen: ổ kính, ngực
    l: '#231f30', // thép tối
    k: '#3a3450', // thép xám tối
    j: '#5a526e', // thép xám
    i: '#8a829f', // thép sáng (mép sáng)
    h: '#c4bdd9', // bạc: lưỡi kiếm
    C: '#150c24', // áo choàng tối
    c: '#2c1844', // áo choàng tím
    A: '#d9ab50', // vàng: sừng, đai, viền vai
    a: '#7a5521', // vàng sẫm
    v: '#b569ff', // tím sáng: kính chữ T, lõi
    V: '#f3dcff', // tím trắng: tâm lõi
  },
  // Kính chữ T: thanh ngang 12 điểm; đồng tử 4 điểm sáng hơn trượt trong thanh khi liếc
  eyes: { x: [22], y: 11, w: 12, h: 1, iris: '#b569ff', pupil: '#f3dcff', pw: 4, ph: 1, lid: '#3a1a66' },
  // tay nằm ngoài đầu/thân/chân: khai báo để auto-motion cho tay vung khi đi, gõ phím bên nào thì tay bên đó nhấc
  motion: { arms: { l: [4, 10], r: [45, 51], elbow: 42, bot: 50 }, headEnd: 24, feetTop: 59, mid: 28 },
  ava: [16, 0, 24, 24], // vùng cắt làm ảnh đại diện: mũ trụ và vương miện
  rows: [
    '.............oAo..........oAAo..........oAo.............',
    '.............oAAoo........oAAo........ooAAo.............',
    '..............oAAAo......oAAAAo......oAAAo..............',
    '...............oAAAo.....oAAAAo.....oAAAo...............',
    '.........oo.....ooAAoo..ooAAAAoo..ooAAoo.....oo.........',
    '........oAAoo.....oAAAooijkkkkjkooAAAo.....ooAAo........',
    '........oAAAAoo....okkkjjjkkkkjjjkkko....ooAAAAo........',
    '.........ooAAAAoo...oijjjjkkkkjjjjko...ooAAAAoo.........',
    '...........ooAAAAoooijjjjjkkkkjjjjjkoooAAAAoo...........',
    '.............ooAAAAijjjjjjjjjjjjjjjjkAAAAoo.............',
    '........ooo....ooAAijmmmmmmmmmmmmmmjkAAoo....ooo........',
    '.......oAAAooooooooijmvvvvVVVVvvvvmjkooooooooAAAo.......',
    '.......oAAAAAAAAAooijmmmmmmvvmmmmmmjkooAAAAAAAAAo.......',
    '........oooAAAAAAAAijkkkkmmvvmmkkkkjkAAAAAAAAooo........',
    '...........ooooooAAijkkkkmmvvmmkkkkjkAAoooooo...........',
    '...o.............ooijkkkkmmvvmmkkkkjkoo.............o...',
    '..oAo.............oijllljmmvvmmjllljko.............oAo..',
    '..oAAo.............oillljmmvvmmjlllko.............oAAo..',
    '...oAo..............oijjjmmvvmmjjjko..............oAo...',
    '...oAAo..............oijjmmmmmmjjko..............oAAo...',
    '....oAAo..............oijjmmmmjjko..............oAAo....',
    '.....oAo.............oooijjAAjjkooo.............oAo.....',
    '.....oAAoooooooo....oAAAAijaajkAAAAo....ooooooooAAo.....',
    '......oAoijjjjjkooooolllkkkAAkkkllloooooijjjjjkoAo......',
    '....ooAAAAAAAAAjcjjjjlllkkkAAkkkllljjjjcjAAAAAAAAAoo....',
    '...oijjjjjjjjjjjjjjjjjjjjjjAAjjjjjjjjjjjjjjjjjjjjjjko...',
    'ooooijjjjjjjjjjjjjjjmmmmmmlAAlmmmmmmjjjjjjjjjjjjjjjkoooo',
    'AAAAAjjjvVjjjjjjjjjjkkkkkkllllkkkkkkjjjjjjjjjjVvjjjAAAAA',
    'AAAAAjjjjjjjjjjjjjjjmmmmmmllllmmmmmmjjjjjjjjjjjjjjjAAAAA',
    'ooooijjjjjjjjjjjjjjjkkkkAAAAAAAAkkkkjjjjjjjjjjjjjjjkoooo',
    '...oijjjjjjjjjjjjjjjmmmmAllllllAmmmmjjjjjjjjjjjjjjjko...',
    '....oAAAAAAAAAjjjjjjkkkkAlvvvvlAkkkkjjjjjjAAAAAAAAAo....',
    '.....ooijjjjjjjjjjjjmmmmAlvVVvlAmmmmjjjjjjjjjjjjkoo.....',
    '....oooccjjjjjcjjjjjkkkkAlvVVvlAkkkkjjjjjCjjjjjcCooo....',
    '...oiiijjjjcccccjjjjmmmmAlvVVvlAmmmmjjjjcccccjjjjiiko...',
    '...oiiijjjjcccCcjjjjkkkkAlvvvvlAkkkkjjjjccCccjjjjiiko...',
    '...oiiijjjjCccccjjjjmmmmAllllllAmmmmjjjjcccccjjjjiiko...',
    '...oiiijjjjccccCjjjjkkkkAAAAAAAAkkkkjjjjcccCcjjjjiiko...',
    '...oAAAAAAAcCccccjjjmmmmmmllllmmmmmmjjjcCccccAAAAAAAo...',
    '...oiiijjjjcccccCjjjkkkkkkllllkkkkkkjjjcccccCjjjjiiko...',
    '...oiiijjjjccCcccjjjmmmmmmllllmmmmmmjjjccCcccjjjjiiko...',
    '...oiivvvjjccccccjjjjjjjjjjjjjjjjjjjjjjccccccjjvvviko...',
    '...okkkkkkkcccCcccjjjjjjjjjjjjjjjjjjjjccccCcckkkkkkko...',
    '...okkkkkkkCccccccjjjjjjjjjjjjjjjjjjjjcCccccckkkkkkko...',
    '...oAAAAAAAccccCAAAAAAAAAAaaaaAAAAAAAAAAcccCcAAAAAAAo...',
    '...okkkkkkkcCcccAAAAAAAAAAavvaAAAAAAAAAACcccckkkkkkko...',
    '...okkkkkkkcccccAAAAAAAAAAaaaaAAAAAAAAAAccccCkkkkkkko...',
    '...okkkkkkkccCcjjjjjAAAAAAAAAAAAAAAAjjjjjCccckkkkkkko...',
    '...olllllllccccjjjjjAAAAAAAAAAAAAAAAjjjjjcccclllllllo...',
    '...olllllllcccCjjjjjjjAcccihhhcccAjjjjjjjcCcclllllllo...',
    '...olllllllCcccjjjjjjjAcccivvhcccAjjjjjjjcccclllllllo...',
    '...occccCccccccjjjjjjjAcccivvhcccAjjjjjjjccCccccccCco...',
    '..occCccccccCccAAAAAAAAcccivvhcccAAAAAAAAccccccCccccco..',
    '..occccccCcccccAAAAAAAAcccivvhcccAAAAAAAAcccCccccccCco..',
    '..occcCccccccCjjjjjjjjAcccivvhcccAjjjjjjjjccccccCcccco..',
    '..oCccccccCcccjjjjjjjjAcccivvhcccAjjjjjjjjcccCccccccCo..',
    '..occccCccccccjjjjjjjjAcccivvhcccAjjjjjjjjCccccccCccco..',
    '..ocCccccccCccjjjjjjjjAcccivvhcccAjjjjjjjjccccCcccccco..',
    '.occccccCcccccjjjjjjjjAcccivvhcccAjjjjjjjjcCccccccCccco.',
    '.occcCccccccCcjjjjjjjjAcccivvhcccAjjjjjjjjcccccCcccccco.',
    '.oCccccccCcccmkkkkkkkkkmccivvhCcmkkkkkkkkkmcCccccccCcco.',
    '.occccCccccccmmmmmmmmmmmcciiihccmmmmmmmmmmmcccccCccccco.',
    '.oaCccacccaccmmmmmmmmmmmCcahhacCmmmmmmmmmmmccacccaccCao.',
    'oAccAAcCAAccAAAAAmmmmmmmAAchhcAAmmmmmmmAAAAAccAAcCAAccAo',
  ],
});
