// Biến toàn cục do dữ liệu (src/ui/data/*.js) và preload tạo ra, không nằm trong file .ts nào.
declare var FILMDB: any;
declare var LOOKS_AI: any;
declare var CLIPPY_CHARS: any[];
interface Window {
  CLIPPY_CHARS: any[];
  applyAppSettings?: (s: any) => void;
  [k: string]: any;
}
