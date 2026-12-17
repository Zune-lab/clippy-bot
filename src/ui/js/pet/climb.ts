/* Vịn mép thanh tác vụ rồi trèo lên (và tụt xuống). Làm theo nguyên tắc hoạt hình pixel: từng khung rời rạc,
   lấy đà trước khi kéo người, giữ khung chính lâu hơn, nhún khi tiếp đất, mọi độ dời là bội số của 1 điểm ảnh sprite. */
import { $, el } from '../core/util';
import { A, clip } from '../core/state';
import { MC } from '../character/sprites';
import { cur } from '../character/render';

// [phần thân còn khuất dưới mép (0..1), nghiêng (độ), scaleX, scaleY, thời gian giữ (ms), độ dời dọc (px, âm = lên)]
type Frame = [number, number, number, number, number, number?];
const UP: Frame[] = [
  [1, 0, 1, 1, 220], // hai tay bám mép
  [0.74, 0, 1, 1, 380], // ló đầu nhìn
  [0.84, 0, 1.06, 0.95, 140], // lấy đà
  [0.55, -5, 0.96, 1.05, 110], // kéo người lên
  [0.4, -3, 1, 1, 130],
  [0.3, 9, 1, 1, 200], // gác chân qua mép
  [0.12, 6, 1, 1, 130],
  [0, 0, 1.14, 0.86, 110], // đáp xuống, nhún
  [0, 0, 0.95, 1.06, 90],
  [0, 0, 1, 1, 3000], // đứng chơi trên mép một lúc
  [0.2, 0, 1.05, 0.95, 110], // rồi tụt xuống núp, chỉ ló đầu (khung cuối giữ nguyên)
  [0.38, 0, 1, 1, 110],
  [0.5, 0, 1, 1, 0],
];
/* nhảy xuống vào trong thanh: MỘT cú duy nhất (bật lên, khựng, rơi, bẹp xuống rồi đứng). d = độ sâu cần rơi (px) */
const DOWN = (d: number): Frame[] => [
  [0, 0, 0.92, 1.1, 90, -16],
  [0, 0, 1, 1, 130, -20],
  [0, 0, 0.92, 1.1, 80, d * 0.5],
  [0, 0, 1.2, 0.8, 130, d],
  [0, 0, 1, 1, 0, d],
];

let timer = 0,
  hands: HTMLElement[] = [];
export const climbing = () => !!timer || hands.length > 0; // đang trèo, đứng trên mép hoặc đang núp

function handColor(): string {
  if (cur === 'me') return MC.s;
  try {
    // nhân vật khác: lấy màu xuất hiện nhiều nhất (bỏ màu tối của viền)
    const d = clip.getContext('2d')!.getImageData(0, 0, clip.width, clip.height).data,
      n = new Map<string, number>();
    for (let i = 0; i < d.length; i += 4)
      if (d[i + 3] && d[i] + d[i + 1] + d[i + 2] > 180) {
        const k = 'rgb(' + d[i] + ',' + d[i + 1] + ',' + d[i + 2] + ')';
        n.set(k, (n.get(k) || 0) + 1);
      }
    return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] || MC.s;
  } catch (_) {
    return MC.s;
  }
}

export function stopClimb() {
  clearTimeout(timer);
  timer = 0;
  hands.forEach((h) => h.remove());
  hands = [];
  clip.style.translate =
    clip.style.rotate =
    clip.style.scale =
    clip.style.clipPath =
    clip.style.transition =
      '';
  $('stage').style.transition = '';
}

/* chạy chuỗi khung; stage phải đang đứng ở mép trên thanh tác vụ */
export function climb(up: boolean, done?: () => void, drop = 0) {
  stopClimb();
  $('stage').style.transition = 'none';
  const H = parseFloat(clip.style.height) || 46,
    W = parseFloat(clip.style.width) || 34,
    px = Math.max(1, Math.round(W / clip.width)),
    color = handColor();
  hands = [0.12, 0.68].map((x) => {
    const h = el('i');
    h.className = 'grip';
    h.style.cssText = `left:${Math.round(W * x)}px;width:${px * 6}px;height:${px * 4}px;background:${color};border-width:${px}px`;
    A.appendChild(h);
    return h;
  });
  const list = up ? UP : DOWN(drop);
  let i = 0;
  const step = () => {
    const [hide, rot, sx, sy, ms, lift = 0] = list[i++];
    const cut = Math.round((hide * H) / px) * px;
    // chuyển mượt sang khung mới thay vì nhảy cóc (tối đa 120ms, khung giữ lâu vẫn giữ)
    const t = Math.min(ms || 90, 120) + 'ms linear';
    clip.style.transition = `translate ${t}, rotate ${t}, scale ${t}, clip-path ${t}`;
    clip.style.translate = '0 ' + (cut + Math.round(lift)) + 'px';
    clip.style.clipPath = cut ? `inset(-30px -30px ${cut}px -30px)` : '';
    clip.style.rotate = rot + 'deg';
    clip.style.scale = sx + ' ' + sy;
    hands.forEach((h) => (h.hidden = !up || hide < 0.1));
    if (i < list.length) timer = window.setTimeout(step, ms);
    else if (up)
      timer = 0; // giữ nguyên tư thế núp cho tới khi rời thanh tác vụ
    else {
      // đưa sân khấu xuống đúng chỗ vừa đáp KHI transition còn tắt, nếu không nó trượt xuống lần nữa (nhảy 2 lần)
      done?.();
      void $('stage').offsetHeight;
      stopClimb();
      puffs(W);
    }
  };
  step();
}

/* bụi hai bên chân lúc đáp */
function puffs(W: number) {
  for (const side of [-1, 1]) {
    const d = el('i');
    d.className = 'dust';
    d.style.left = Math.round(W / 2 + side * W * 0.4) + 'px';
    d.style.setProperty('--dx', side * 16 + 'px');
    A.appendChild(d);
    setTimeout(() => d.remove(), 520);
  }
}
