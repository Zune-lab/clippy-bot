/* Trò ngớ ngẩn thay cho câu xã giao: nhân vật diễn, kèm một đạo cụ pixel bay lên.
   Dùng translate/rotate/scale riêng để không đè lên transform lật hướng của nhân vật */
import { $, el, ls } from '../core/util';
import { plain } from '../core/text';
import { late } from '../core/late';
import { A, cmd, pet } from '../core/state';
import { climbing } from './climb';

// mỗi hàng là một dòng điểm ảnh; "." là trong suốt
const PAL: Record<string, string> = {
  k: '#2e1a24',
  r: '#ff5d73',
  d: '#c93a5b',
  y: '#ffd84d',
  o: '#f0a020',
  b: '#7fd3ff',
  B: '#3d9be0',
  g: '#cfd4dc',
  G: '#8d95a3',
  w: '#fff',
};
const PROPS = {
  heart: [
    '..kk...kk..',
    '.krrk.krrk.',
    'krwwrkrrrrk',
    'krwrrrrrrdk',
    'krrrrrrrrdk',
    '.krrrrrrdk.',
    '..krrrrdk..',
    '...krrdk...',
    '....kdk....',
    '.....k.....',
  ],
  fish: [
    '....kkkk.......',
    '.kkbbbbkk...kk.',
    'kbbbbbbbbk.kbk.',
    'kbwkbbbbbbkbbk.',
    'kbkkbbbbbbbbbk.',
    'kbbbbbbBBbkbbk.',
    '.kBBBBBBBk.kBk.',
    '..kkBBBBkk..kk.',
    '....kkkk.......',
  ],
  sweat: [
    '....k....',
    '...kbk...',
    '...kbk...',
    '..kbbbk..',
    '..kbbbk..',
    '.kbwbbbk.',
    '.kwbbbbk.',
    'kbwbbbbBk',
    'kbbbbbbBk',
    'kbbbbbBBk',
    '.kbbBBBk.',
    '..kkkkk..',
  ],
  bulb: [
    '...kkkkk...',
    '..kyyyyyk..',
    '.kywwyyyyk.',
    'kywyyyyyyok',
    'kywyyyyyyok',
    'kyyyyyyyyok',
    '.kyyyyyyok.',
    '..kyyyyok..',
    '...kyyok...',
    '...kgggk...',
    '...kGGGk...',
    '...kgggk...',
    '....kkk....',
  ],
  star: [
    '.....k.....',
    '....kyk....',
    '....kyk....',
    'kkkkyyykkkk',
    'kyywyyyyyok',
    '.kywyyyyok.',
    '..kyyyyok..',
    '..kyyyyok..',
    '.kyyokoyok.',
    '.kyok.kook.',
    '.kkk...kkk.',
  ],
};
export const propSvg = (name: keyof typeof PROPS) => {
  const rows = PROPS[name];
  const px = rows
    .flatMap((r, y) =>
      [...r].map((c, x) =>
        c === '.' ? '' : `<rect x="${x}" y="${y}" width="1" height="1" fill="${PAL[c]}"/>`,
      ),
    )
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${rows[0].length} ${rows.length}" width="${rows[0].length * 3}" height="${rows.length * 3}" shape-rendering="crispEdges">${px}</svg>`;
};

type Gag = { yell?: string; face: string; prop: keyof typeof PROPS; ms: number; move: Keyframe[] };
export const GAGS: Record<string, Gag> = {
  // nhảy cẫng lên rồi bẹp xuống
  hello: {
    face: '👋',
    prop: 'star',
    ms: 800,
    move: [
      { translate: '0 0' },
      { translate: '0 -40px', scale: '.85 1.2' },
      { translate: '0 0', scale: '1.3 .65' },
      { translate: '0 0', scale: '1 1' },
    ],
  },
  // lộn ngược một vòng
  love: {
    face: '💖',
    prop: 'heart',
    ms: 900,
    move: [
      { translate: '0 0', rotate: '0deg' },
      { translate: '0 -55px', rotate: '-180deg' },
      { translate: '0 0', rotate: '-360deg' },
    ],
  },
  // lắc nguầy nguậy
  nope: {
    face: '💦',
    prop: 'sweat',
    ms: 700,
    move: [0, -14, 14, -12, 12, -6, 0].map((x) => ({ translate: x + 'px 0', rotate: x / 2 + 'deg' })),
  },
  // phồng to khoe cơ, xì hơi
  flex: {
    face: '😎',
    prop: 'fish',
    ms: 1100,
    move: [
      { scale: '1 1' },
      { scale: '1.4 1.4' },
      { scale: '1.4 1.4' },
      { scale: '.7 .5' },
      { scale: '1 1' },
    ],
  },
  // tự cốc đầu cho nhớ
  bonk: {
    face: '💡',
    prop: 'bulb',
    ms: 800,
    move: [{ scale: '1 1' }, { scale: '1.35 .55' }, { scale: '.85 1.2' }, { scale: '1 1' }],
  },
  // lăn ra xỉu rồi bật dậy
  faint: {
    face: '😵',
    prop: 'star',
    ms: 1500,
    move: [
      { rotate: '0deg' },
      { rotate: '90deg', offset: 0.25 },
      { rotate: '90deg', offset: 0.75 },
      { rotate: '0deg' },
    ],
  },
};

// trò nhây: chỉ kêu một tiếng cho vui
Object.assign(GAGS, {
  // hắt xì văng ngược ra sau
  sneeze: {
    face: '🤧',
    yell: 'HẮT... XÌIII!',
    prop: 'sweat',
    ms: 1400,
    move: [
      { rotate: '0deg' },
      { rotate: '-12deg', scale: '1.1 1.2', offset: 0.5 },
      { rotate: '-16deg', scale: '1.15 1.25', offset: 0.65 },
      { translate: '0 -14px', rotate: '18deg', scale: '1.3 .6', offset: 0.75 },
      { translate: '0 0' },
    ],
  },
  // tên lửa xịt: bay lên rồi rơi bẹp
  rocket: {
    face: '🚀',
    yell: '3... 2... 1... phụt.',
    prop: 'star',
    ms: 1800,
    move: [
      { translate: '0 0' },
      { translate: '0 4px', scale: '1.3 .7', offset: 0.3 },
      { translate: '0 -80px', scale: '.7 1.4', offset: 0.55 },
      { translate: '0 0', scale: '1.6 .3', offset: 0.75 },
      { translate: '0 0', scale: '1.6 .3', offset: 0.9 },
      { translate: '0 0', scale: '1 1' },
    ],
  },
  // quay như chong chóng rồi choáng
  spin: {
    face: '🌀',
    yell: 'vù vù vù… ọe',
    prop: 'star',
    ms: 1600,
    move: [
      { rotate: '0deg' },
      { rotate: '1440deg', offset: 0.6 },
      { rotate: '1460deg', offset: 0.7 },
      { rotate: '1425deg', offset: 0.85 },
      { rotate: '1440deg' },
    ],
  },
  // giật mình vì cái bóng của chính mình
  scare: {
    face: '😱',
    yell: 'Á! Ai đó?!',
    prop: 'sweat',
    ms: 900,
    move: [0, -50, -30, -34, -28, -32, 0].map((y, i) => ({ translate: (i % 2 ? 6 : -6) + 'px ' + y + 'px' })),
  },
  // tưởng mình là cá mắc cạn
  flop: {
    face: '🐟',
    yell: 'tạch… tạch…',
    prop: 'fish',
    ms: 1600,
    move: [0, 90, 70, 110, 75, 100, 0].map((d, i) => ({
      rotate: d + 'deg',
      translate: '0 ' + (i % 2 ? -18 : 0) + 'px',
    })),
  },
} satisfies Record<string, Gag>);

const FOOT = new Set(['hello', 'flex', 'bonk', 'sneeze']);

export function gag(name: string, idle = false) {
  const g = GAGS[name];
  // tự diễn lúc rảnh thì chỉ hiện bong bóng trên đầu, không ghi vào khung chat
  if (!idle || cmd.hidden) late.say(g.yell ?? g.face, 2500);
  // đang trèo hay núp thì không lộn nhào, kẻo trật khỏi mép cửa sổ
  if (climbing() || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const flip = $('flip');
  // trò co giãn lấy bàn chân làm tâm, để nhân vật không lún xuống dưới màn hình
  const frames = FOOT.has(name) ? g.move.map((k) => ({ ...k, transformOrigin: '50% 100%' })) : g.move;
  const move = flip.animate?.(frames, { duration: g.ms, easing: 'ease-in-out' });
  if (move) {
    flip.classList.add('gagging'); // giấu bóng để nó khỏi lộn theo
    move.onfinish = move.oncancel = () => flip.classList.remove('gagging');
  }
  const p = el('i');
  p.style.cssText = 'position:absolute;top:-20px;right:-20px;pointer-events:none';
  p.innerHTML = propSvg(g.prop);
  $('actor').appendChild(p);
  p.animate?.([{ translate: '0 10px', opacity: 0 }, { opacity: 1 }, { translate: '0 -34px', opacity: 0 }], {
    duration: 1400,
    fill: 'forwards',
  });
  setTimeout(() => p.remove(), 1400);
}
export const randomGag = (idle = false) => {
  const names = Object.keys(GAGS);
  gag(names[Math.floor(Math.random() * names.length)], idle);
};

// "đừng quậy" thì thôi tự diễn (nhớ cả sau khi mở lại), "quậy tiếp" thì diễn lại. Nhắc lịch vẫn chạy
export function quietCmd(text: string) {
  const q = plain(text);
  const off = /^(dung quay|thoi quay|ngoi yen|im di)( nua| di| nha| nhe)*$/.test(q);
  if (!off && !/^(quay tiep|quay lai|cho quay)( di| nha| nhe)*$/.test(q)) return false;
  ls.set('clippy-quiet', off);
  late.say(off ? '🤐' : '😈', 2500);
  return true;
}

// lâu lâu tự diễn (45 đến 150 giây), chỉ khi đang đứng yên, thức và khung chat đóng
function idleLoop() {
  setTimeout(
    () => {
      const busy =
        ls.get('clippy-quiet', false) ||
        climbing() ||
        document.hidden ||
        !cmd.hidden ||
        Math.abs(pet.vx) > 2 ||
        /\b(walk|think|tap)\b/.test(A.className);
      if (!busy) randomGag(true);
      idleLoop();
    },
    45_000 + Math.random() * 105_000,
  );
}
setTimeout(idleLoop);
