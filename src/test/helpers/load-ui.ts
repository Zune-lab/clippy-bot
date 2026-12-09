// Nạp một module giao diện đã build (out/ui/js/<đường dẫn>.js, bản CommonJS từng file) để test trực tiếp.
// Chỉ nạp được module thuần (không đụng DOM/trạng thái lúc nạp), ví dụ calendar/parser và commands/calc.
// Phần còn lại của giao diện được kiểm bằng smoke.test.ts. Chạy `npm run build` trước (npm test tự làm việc này).
import * as path from 'node:path';

const UI = path.join(__dirname, '..', '..', 'ui', 'js'); // out/test/helpers -> out/ui/js

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const loadUi = <T = any>(rel: string): T => require(path.join(UI, rel));
