/* Danh sách chủ đề phim (FILMS) và hàm màu */
import { hsl, rgb2hs } from './palette';
/* ---- ĐỢT 1: chủ đề kiểu "phim". Mỗi chủ đề tự khai báo đủ màu giao diện (ui) và đồ nhân vật (c), không còn suy ra từ một màu gốc ---- */
export const FILMS = [
  {
    id: 'banana',
    name: 'Vàng chuối',
    ui: {
      card: '#fffbe3',
      ink: '#2b2410',
      acc: '#e8b200',
      acc2: '#2b2410',
      soft: '#fbeea0',
      bar: '#2b2410',
      n: ['#ffe14d', '#ffb98a', '#a9d4f5'],
    },
    c: { robe: '#f5c518', suit: '#2f5fa8', boots: '#6b4a24', hair: '#2b2410', eye: '#2d62d8' },
  },
  {
    id: 'neon',
    name: 'Neon mưa',
    ui: {
      card: '#171326',
      ink: '#f0e9ff',
      acc: '#ff2bd6',
      acc2: '#13101f',
      soft: '#241c3d',
      bar: '#0b0816',
      n: ['#ffe66d', '#ff9ecb', '#7fe7ff'],
    },
    c: { robe: '#3a2f66', suit: '#0f0d1a', boots: '#18d6e8', hair: '#ff2bd6', eye: '#00e5ff' },
  },
  {
    id: 'forest',
    name: 'Rừng thần',
    ui: {
      card: '#eef3dc',
      ink: '#1f2a16',
      acc: '#3d6b2e',
      acc2: '#eef3dc',
      soft: '#d9e6b8',
      bar: '#14200f',
      n: ['#f3e27a', '#f4b6a0', '#a8d8c4'],
    },
    c: { robe: '#5f8f4a', suit: '#2d3a24', boots: '#7a5a3a', hair: '#3a2a1c', eye: '#3f9f5f' },
  },
  {
    id: 'deep',
    name: 'Biển sâu',
    ui: {
      card: '#0f2a3a',
      ink: '#e3f6fb',
      acc: '#2fc4c9',
      acc2: '#06202c',
      soft: '#173a4e',
      bar: '#061821',
      n: ['#ffe6a1', '#ffb3a7', '#9fe3f0'],
    },
    c: { robe: '#1f8aa8', suit: '#0c2a38', boots: '#e0a85c', hair: '#0c1830', eye: '#47e0d0' },
  },
  {
    id: 'blossom',
    name: 'Anh đào',
    ui: {
      card: '#fff1f4',
      ink: '#3a1a26',
      acc: '#d8587f',
      acc2: '#fff1f4',
      soft: '#fbd5df',
      bar: '#3a1a26',
      n: ['#ffe9a8', '#ffb4c8', '#c9d8f8'],
    },
    c: { robe: '#f0a0b8', suit: '#5a3346', boots: '#fbf0f2', hair: '#3a2230', eye: '#c05878' },
  },
  {
    id: 'mars',
    name: 'Sa mạc đỏ',
    ui: {
      card: '#2a1410',
      ink: '#ffe6d0',
      acc: '#ff6a1a',
      acc2: '#220e08',
      soft: '#3d1f17',
      bar: '#160a07',
      n: ['#ffd37a', '#ff9f7a', '#e0c4a0'],
    },
    c: { robe: '#c4442a', suit: '#2a1a16', boots: '#d8a050', hair: '#150d0a', eye: '#ffb020' },
  },
  {
    id: 'ice',
    name: 'Băng giá',
    ui: {
      card: '#eaf6ff',
      ink: '#10283a',
      acc: '#2f86c8',
      acc2: '#eaf6ff',
      soft: '#cbe6f7',
      bar: '#0f2a40',
      n: ['#fff3b0', '#ffc8d8', '#b4dcf7'],
    },
    c: { robe: '#bfe3f7', suit: '#355b82', boots: '#e8f4fb', hair: '#e8f0f8', eye: '#2f86c8' },
  },
  {
    id: 'dusk',
    name: 'Hoàng hôn tím',
    ui: {
      card: '#2a1840',
      ink: '#ffe8d6',
      acc: '#ff8a3d',
      acc2: '#22103a',
      soft: '#3d2260',
      bar: '#170b2a',
      n: ['#ffd27a', '#ff9ec0', '#a8b8ff'],
    },
    c: { robe: '#8a4fd0', suit: '#1d1030', boots: '#ff8a3d', hair: '#12091f', eye: '#ffb06a' },
  },
  {
    id: 'wizard',
    name: 'Phù thủy',
    ui: {
      card: '#1d1a2e',
      ink: '#f1e6c6',
      acc: '#d4a437',
      acc2: '#1d1a2e',
      soft: '#2d2848',
      bar: '#100e1c',
      n: ['#f5d98a', '#e8a8a0', '#9fb8e8'],
    },
    c: { robe: '#3a3680', suit: '#14121f', boots: '#8a5a2a', hair: '#1a1428', eye: '#d4a437' },
  },
  {
    id: 'noir',
    name: 'Đen trắng',
    ui: {
      card: '#f2f2f0',
      ink: '#161616',
      acc: '#2b2b2b',
      acc2: '#f2f2f0',
      soft: '#dcdcd8',
      bar: '#0c0c0c',
      n: ['#ffffff', '#d0d0cc', '#a8a8a4'],
    },
    c: {
      robe: '#8a8a88',
      suit: '#3a3a3e',
      boots: '#d8d8d4',
      hair: '#2a2a2a',
      eye: '#8a8a88',
      skin: '#dcdcd6',
    },
  },
  {
    id: 'candy',
    name: 'Kẹo ngọt',
    ui: {
      card: '#fff0fa',
      ink: '#3a2548',
      acc: '#7a5cff',
      acc2: '#ffffff',
      soft: '#f0dcff',
      bar: '#3a2548',
      n: ['#fff3a0', '#ffc0e0', '#b8f0e0'],
    },
    c: { robe: '#7ad8c8', suit: '#7a5cff', boots: '#ffb0d8', hair: '#3a2548', eye: '#7a5cff' },
  },
];
export const FM = {};
FILMS.forEach((f) => (FM[f.id] = f));
export const rgbOf = (hx: string) =>
  [1, 3, 5].map((i) => parseInt(hx.slice(i, i + 2), 16)) as [number, number, number];
export const shade = (hx, d) => {
  const [h, sa, l] = rgb2hs(...rgbOf(hx));
  return hsl(h, sa * 100, l * 100 + d);
};
export const mixHex = (a, b, t) => {
  const A = rgbOf(a),
    B = rgbOf(b);
  return (
    '#' +
    A.map((v, i) =>
      Math.round(v * (1 - t) + B[i] * t)
        .toString(16)
        .padStart(2, '0'),
    ).join('')
  );
};
