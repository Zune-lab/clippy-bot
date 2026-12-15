/* Hỏi main process đọc dữ liệu SGU Workspace (qua cầu nối preload) */
import { uid } from '../core/util';
export const sguRead = (op: string, args: object = {}): Promise<any> =>
  new Promise((resolve) => {
    const id = uid();
    const done = (r: unknown) => {
      window.removeEventListener('clippy-sgu-a', on);
      clearTimeout(t);
      resolve(r);
    };
    const on = (e: Event) => {
      const m = JSON.parse((e as CustomEvent).detail);
      if (m.id === id) done(m.r);
    };
    const t = setTimeout(() => done({ error: 'quá thời gian chờ, thử lại sau' }), 25000);
    window.addEventListener('clippy-sgu-a', on);
    window.dispatchEvent(new CustomEvent('clippy-sgu-q', { detail: JSON.stringify({ id, op, args }) }));
  });
