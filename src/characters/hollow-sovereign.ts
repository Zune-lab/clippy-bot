/* ===== Nhân vật tùy chỉnh: Hollow Sovereign (vua đổ nát, dark fantasy gothic horror, bản gốc) =====
   Sprite 56 x 64 điểm ảnh, dáng cao gầy và cố ý lệch trái phải: vương miện gai vàng xỉn gãy một bên, mũ trụ vỡ lộ sọ,
   hốc mắt rỗng có đốm xanh ma, hàm răng xương nhe ra, vai giáp gai nhọn, ngực hở xương sườn với lõi linh hồn xanh,
   dây rợ gỉ lòng thòng, hai mảnh áo choàng rách để hở đôi chân, đại kiếm cắm giữa và sương đen bốc lên dưới chân.
   Kỹ thuật vẽ: dải màu đổi sắc (bóng ngả tím lạnh, sáng ngả xanh ma, không dùng đen hay trắng tuyền), sáng từ trên trái
   với điểm sáng 1 điểm ở góc, viền chọn lọc theo màu vùng kề, dithering Bayer cho áo choàng và sương.
   Hai mắt vẽ bằng code (mỗi mắt 2 x 1) nên biết liếc theo chuột và chớp. Đi, gõ phím do auto-motion tạo từ rows.
   Đổi sang: "đổi sang hollow sovereign", "đổi sang vua đổ nát", "đổi sang ruined king". */
CLIPPY_CHARS.push({
  id: 'hollow-sovereign',
  name: 'Hollow Sovereign',
  alias: ['vua do nat', 'ruined king', 'vua may', 'sovereign', 'robot hollow'],
  hello: 'Hollow Sovereign đây. Vương quốc đã tàn, nhưng lịch của bạn thì ta vẫn giữ.',
  s: 2, // mỗi điểm ảnh = 2 điểm màn hình (nhân vật cao khoảng 112 x 128)
  run: 90, // giáp nặng nên chạy chậm hơn Ultron
  pal: {
    o: '#07060d', // viền tối nhất (không đen tuyền)
    m: '#0d0c15', // sắt đen: hốc mắt, khoang ngực
    l: '#161420', // sắt tối
    k: '#232033', // sắt tím tối
    j: '#363350', // sắt tím
    i: '#52566c', // sắt xám xanh
    h: '#8a96a4', // điểm sáng: gai, góc, lưỡi kiếm
    z: '#2d5a62', // ánh viền xanh ma từ lõi
    w: '#bdb59f', // xương: sọ, răng, xương sườn
    W: '#6f6a5a', // xương tối
    V: '#3a362e', // xương rất tối
    A: '#8f7438', // vàng xỉn: vương miện, đai
    a: '#4a3a1c', // vàng sẫm
    t: '#4de3bd', // xanh ma: mắt, lõi
    T: '#d8fff1', // xanh trắng: tâm mắt, tâm lõi
    u: '#157a68', // xanh ma tối
    n: '#0c2c2c', // sương đen quanh chân và quầng sáng
    N: '#17504c', // sương xanh
    c: '#1a2434', // áo choàng rách
    C: '#0a0f18', // áo choàng tối
    y: '#2c4a54', // mép áo choàng lạnh
    r: '#4a2a22', // dây rợ gỉ
    R: '#7a3b2a', // máu khô
  },
  // Hai mắt xanh ma trong hốc sọ: x = cột bắt đầu từng mắt, y = hàng, w/h = cỡ tròng (2 x 1); đồng tử 1 điểm sáng liếc trong tròng
  eyes: { x: [23, 31], y: 12, w: 2, h: 1, iris: '#4de3bd', pupil: '#d8fff1', pw: 1, ph: 1, lid: '#0d0c15' },
  // tay nằm ngoài đầu/thân/chân: khai báo để auto-motion cho tay vung khi đi, gõ phím bên nào thì tay bên đó nhấc
  motion: { arms: { l: [5, 16], r: [39, 50], elbow: 38, bot: 46 }, headEnd: 22, feetTop: 59, mid: 28 },
  ava: [16, 0, 24, 24], // vùng cắt làm ảnh đại diện: vương miện và mũ trụ
  rows: [
    '........................a.aAAa..........................',
    '.......................aAaaAAaa.........................',
    '.............a........aaAaaAAaAa.........a..............',
    '............aAaa.....aAaAaaAAaAa.......aaAa.............',
    '.............aAAa....aAaAaaAAaAa.a....aAAa..............',
    '..............aaAaa..aAaAooAAoAoaAa..aAaa...............',
    '................aAAaaaAaAaaAAaAaaAaaaAa.................',
    '.................aaAAaAAAAAAAAAAAAaAAa..................',
    '...........aaaaa...aaAwVwVwwhjjjmkAaa...................',
    '..........aAAAAAaaaaaVVwVwVwijjjjmkaaaaaa...............',
    '...........aaaaaAAAAAwVwVwwwijjjjmkAAAAAAa..............',
    '..............o.aaaaolmmmmmWijmmmmmoaaaaa...............',
    '.............oho..aaoimtTljjjjmTtlmo....................',
    '.............ohoaaAAoimmmmjmmjmmmmko....................',
    '.............ohjAAaaoimmmmjmmmmmmmmko...................',
    '........o....aAAaa..oijjjjjmmjjjjmjzm...o...............',
    '.......oho...ohjo..ohjjmmmmmmmmmmjjko..ohm..............',
    '.......ohjo..ohjo...oikwlwlwlwlwljko...ohzm.............',
    '.......ohjo..ohijo.ohkkWWWWWWWWWWizm...ohjo....o........',
    '........ohjo.ohijoohjoiwlwlwlwlwlzm....ohzm...oho.......',
    '........ohijoohijoohooiwlwlwlwlwlko....ohizm.ohjo.......',
    '........ohijohiiiiijoaAAlmmmmmmmkAa...oohijoohizm.......',
    '.........ohiijiiiiijo.okljjjjjjlmo...ohjiiiijiijo.......',
    '.........oimjjjjjjjikooklllllllllmo.ohjjjjjjjjjzm.......',
    '........ohjjmjkjjjjjjjllmlllmlllmmoohjjjjjjjmjjjzm......',
    '.oo....ohjmjjmjjjjjjjjlmwklmwklmwkljjjjjjjjjmjjjjzm...o.',
    'ohjoo.ohjjmjjjmjkjjjjjjlwwlWwwllwwijkjjjjjjmjjkjjjzmomho',
    '.oohjohjjjjmjjjmjjjjjjjlwwwwwwwwwjjjjjjjjjmjjjjjjjkohzm.',
    '...ohijjkjjjmjjjjjkjjjjlWVlWWlVWjkjjjjkjjjmjjjjjkjjizm..',
    '..oCohkjjjjjmjjjjjjjjjjlwuwuWwwwjkjjjjjjjjjjjjkkkkjzo...',
    '..CcCooikkkkkkjjjjjjkjjlWuuuuuuWjkjjjjjjkkkkkkAAAAzoCo..',
    '..CcC.aAAAAAAAikkkkkkjjluuttttuujkkjkkkkAAAAAAhkkomCcC..',
    '.oCcC..aaCyhkkAAAAAAAjllWutTTtuWkkkmAAAAhjkjjkooCo.CcC..',
    'oCCcC....CycijjjkcColiujwuttttuwjkkmlCccijjjkcCoCo.CcCo.',
    'CcoCC....CycijkjkcColujlWuuuuuuWjkkkmCccijjjkccoCo.CcoCo',
    'CcCCcC...CycijjjkcolkkhlwwwAAwuwjkkkmCccijjjkccCCo.oCCcC',
    'CcCCcC..CyCcijjjkkolmkklWVAAAAVWjkklo.CcijjjkcccCo..CccC',
    'CcCCcC..CyccihhjkloojmkiwwAAAAAwjkkzooocjhhkkCccoCo.CccC',
    'oCCCcC..CychikkkkkojkkkklVkllmVWjkkkkkkkllliiCccCCo.CccC',
    '.CcoCo..ChjjcCcccC.ojkkkkjjjjjjkkkkkklllcccchjjccCo.CcCC',
    '.CcCcC.CyCcchjjccC..ojkkkjjjjjkkkkklloCcchjjcCcccCo.oCCc',
    '.CccC..CyCcccCcccC...ajlljjjjjjlllloo.CccccccCcccCo.CcCc',
    '.CccC..CyCcccCcccC..aAAAAijjjjkAAAAa..CccccccCcccCoCcCCc',
    '.oCcC.CycCcccCcccC.aaAAAAimimiAAAAAaa.CccccccCcccCoCcCCc',
    '.CcCo.CycCcccCcccCaAAAAAAAAAAAAAAAAAAaCccccccCcccCo.C.oC',
    'CcCo..CycCcccCcccaAjAAAAAAAAAAAAAAAAjAaccccccCcccCC...Cc',
    'CcC...CycCcccCcccAjlAAAAAAAAAAAAAAAAklAccccccCcccCcC.CcC',
    'CcC..CycCocccCcccCjkkkklAAAAAAAAjrjkkklccccccCcccCcC.CcC',
    'oCo..CycCCcccCcccckkkkklRhAAAAhRjRjkkklccccccCcccCcC.CcC',
    'CcC..CyccCcccCcccjkkkkklrohAAhkrjrjkkklccccccCcccCccCoCo',
    'CcC.CycccCcccCccccjkkklrhohthkrhrjkkkkklccccCocccCccCCcC',
    '.CcCCycccCcccCccccjkkjlriohjuirirjjkkklcccccoCcccCccCCcC',
    'nCcCCyCcCcCcCCCcCcikkjkRiohijjjkRjjkklCcCcCcCcCcCcCcC.C.',
    '..C.CyccCcccoccccchkjjjjkohjjjhjkrijklCcccccccCcccCccC..',
    'n.n.CyCcCcCcCcCiiikllllkkohtijkllrkkkoCcCcCcCcCcCcCcCo..',
    '.n.CycccCcccCchccojAAAAjlohjuilAAAAjloCcccccccCcccCccC.n',
    'N.nCycCCCcCcCcChkjkkkkkklohijjkkkkkkloCcCcCcCcCcCCCcCCn.',
    '.n.CycocCcccCccccohkkkkloohjjjjkkkklonCcCCccccCcocCcccCn',
    'n.nCycCcCcCcCcCcCoojkkkloohtikojkkklo.CcCcCcCoCcCcCoCcC.',
    '..CycCccCcCcCccccoojkkkloohjuiojkkkloo.CcccccoCcccCoCcCn',
    'nnCyCoCcConoCcCcoklllllllliijjlllllllmo.CcCcCoCcCcCoCcCN',
    '.nCyCnoCcC.CcCcokllllllllliijjlllllllmoNoCcCo.oCcCon.CcC',
    'nnCyCnCcCNnnCcCkllllllllllihhjllllllllmonoCoNnnoConN.nCn',
    '.n.C.n.C.n.nohmjmjmmmmmmmjmiijmmmmmmmmmmonon.n.noN.n.n.n',
  ],
});
