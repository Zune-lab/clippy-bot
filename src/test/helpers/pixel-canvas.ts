// Canvas giả có điểm ảnh thật (chỉ đủ cho fillRect / clearRect / drawImage / getImageData / putImageData) để test nét vẽ nhân vật.
// Khác boot-app.ts: ở đây đọc lại được màu từng điểm ảnh, nên kiểm được "pixel này màu gì".
export interface PixCanvas {
  width: number;
  height: number;
  data: Uint8ClampedArray;
  style: Record<string, string>;
  getContext: () => any;
}
const hex = (s: string): [number, number, number] => {
  const m = /^#([0-9a-f]{6})$/i.exec(s);
  if (!m) throw new Error('chỉ hỗ trợ màu #rrggbb, nhận: ' + s);
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
export function makePixCanvas(): PixCanvas {
  const c: PixCanvas = {
    width: 0,
    height: 0,
    data: new Uint8ClampedArray(0),
    style: {},
    getContext() {
      if (c.data.length !== c.width * c.height * 4) c.data = new Uint8ClampedArray(c.width * c.height * 4);
      let fs = '#000000';
      const ctx: any = {
        canvas: c,
        get fillStyle() {
          return fs;
        },
        set fillStyle(v: string) {
          fs = v;
        },
        fillRect(x: number, y: number, w: number, h: number) {
          const [r, g, b] = hex(fs);
          for (let j = Math.max(0, y); j < Math.min(c.height, y + h); j++)
            for (let i = Math.max(0, x); i < Math.min(c.width, x + w); i++) {
              const k = (j * c.width + i) * 4;
              c.data[k] = r;
              c.data[k + 1] = g;
              c.data[k + 2] = b;
              c.data[k + 3] = 255;
            }
        },
        clearRect() {
          c.data.fill(0);
        },
        drawImage(src: PixCanvas, ...a: number[]) {
          const [sx, sy, sw, sh, dx, dy] =
            a.length >= 8 ? a : [0, 0, src.width, src.height, a[0] || 0, a[1] || 0];
          for (let j = 0; j < sh; j++)
            for (let i = 0; i < sw; i++) {
              const X = dx + i,
                Y = dy + j,
                s = ((sy + j) * src.width + sx + i) * 4;
              if (X < 0 || Y < 0 || X >= c.width || Y >= c.height || !src.data[s + 3]) continue;
              c.data.set(src.data.subarray(s, s + 4), (Y * c.width + X) * 4);
            }
        },
        getImageData: () => ({ data: c.data, width: c.width, height: c.height }),
        putImageData() {},
        save() {},
        restore() {},
        translate() {},
      };
      return ctx;
    },
  };
  return c;
}
// màu điểm ảnh (x, y) dạng '#rrggbb', hoặc null nếu trong suốt
export function pixelAt(c: PixCanvas, x: number, y: number): string | null {
  const k = (y * c.width + x) * 4;
  if (!c.data[k + 3]) return null;
  return '#' + [0, 1, 2].map((i) => c.data[k + i].toString(16).padStart(2, '0')).join('');
}
