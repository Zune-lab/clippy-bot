// Mở nguyên clippy-app.html (bản đã build trong out/) bằng jsdom và chạy các script như Electron sẽ chạy.
// jsdom không có canvas, matchMedia, localStorage cho file:// nên giả lập tối thiểu ở đây.
// Mục đích: bắt lỗi thiếu biến, sai thứ tự nạp, hỏng luồng chính sau khi đổi cách tổ chức mã. Không thay cho việc xem bằng mắt.
import * as fs from 'node:fs';
import * as path from 'node:path';
import { JSDOM, VirtualConsole } from 'jsdom';

export interface App {
  win: any;
  errors: string[];
  canvasCalls: Record<string, number>;
  close(): void;
}

const fakeCtx = (canvas: any, calls: Record<string, number>) =>
  new Proxy({ canvas } as any, {
    get(t, k) {
      if (typeof k !== 'string') return undefined;
      if (k in t) return t[k];
      return (...a: any[]) => {
        calls[k] = (calls[k] || 0) + 1;
        if (k === 'getImageData' || k === 'createImageData') {
          const w = Math.max(0, a.length >= 4 ? a[2] : a[0]),
            h = Math.max(0, a.length >= 4 ? a[3] : a[1]);
          return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h };
        }
        if (k === 'measureText') return { width: 0 };
        return undefined;
      };
    },
    set(t, k, v) {
      t[k as string] = v;
      return true;
    },
  });

export async function bootApp(): Promise<App> {
  const errors: string[] = [];
  const canvasCalls: Record<string, number> = {};
  const vc = new VirtualConsole();
  vc.on('jsdomError', (e: any) => errors.push(String((e && (e.detail || e.stack || e.message)) || e)));
  const file = path.join(__dirname, '..', '..', 'clippy-app.html'); // out/test/helpers -> out/clippy-app.html
  const dom = await JSDOM.fromFile(file, {
    runScripts: 'dangerously',
    resources: 'usable',
    pretendToBeVisual: true,
    virtualConsole: vc,
    beforeParse(win: any) {
      win.addEventListener('error', (ev: any) =>
        errors.push(String((ev.error && ev.error.stack) || ev.message)),
      );
      const mem = new Map<string, string>();
      Object.defineProperty(win, 'localStorage', {
        configurable: true,
        value: {
          getItem: (k: string) => (mem.has(k) ? mem.get(k)! : null),
          setItem: (k: string, v: string) => void mem.set(k, String(v)),
          removeItem: (k: string) => void mem.delete(k),
          clear: () => mem.clear(),
        },
      });
      win.matchMedia = () => ({
        matches: false,
        addEventListener() {},
        removeEventListener() {},
        addListener() {},
        removeListener() {},
      });
      win.HTMLCanvasElement.prototype.getContext = function () {
        return (this.__ctx ||= fakeCtx(this, canvasCalls));
      };
      win.HTMLCanvasElement.prototype.toDataURL = () => 'data:image/png;base64,';
      win.requestIdleCallback ||= (f: any) => setTimeout(f, 0);
      // Dữ liệu phim nạp các part-N.js bằng document.write('<script src=...>'), jsdom không chạy được kiểu này
      // nên tự đọc file và chạy tại chỗ (đúng thứ tự như trình duyệt: ngay sau script đang chạy).
      win.document.write = (html: string) => {
        for (const m of String(html).matchAll(/<script src="([^"]+)"/g))
          win.eval(fs.readFileSync(path.join(path.dirname(file), m[1]), 'utf8'));
      };
    },
  });
  const win: any = dom.window;
  await new Promise<void>((r) =>
    win.document.readyState === 'complete' ? r() : win.addEventListener('load', () => r()),
  );
  return { win, errors, canvasCalls, close: () => win.close() };
}

export const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
