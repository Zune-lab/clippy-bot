// Nạp các file giao diện đã biên dịch (out/ui/js/...) vào một ngữ cảnh riêng để kiểm thử.
// Các file giao diện là script thường dùng chung biến toàn cục (không export), nên phải nạp bằng vm.
// Chạy `npm run build` trước (npm test tự làm việc này).
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as vm from 'node:vm';

const UI = path.join(__dirname, '..', '..', 'ui', 'js'); // out/test/helpers -> out/ui/js

export function loadUi(files: string[]): vm.Context {
  const ctx = vm.createContext({});
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(UI, f), 'utf8'), ctx, { filename: f });
  return ctx;
}
export const evalIn = <T = unknown>(ctx: vm.Context, expr: string): T => vm.runInContext(expr, ctx) as T;
