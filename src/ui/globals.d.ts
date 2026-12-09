// Biến toàn cục do dữ liệu (src/ui/data/*.js) và preload tạo ra, không nằm trong file .ts nào.
declare var FILMDB: any;
declare var LOOKS_AI: any;
declare var CLIPPY_CHARS: any[];
/* Hợp đồng cho plugin nhân vật (src/characters/*.ts), do src/ui/js/app/plugin-api.ts tạo ra */
declare var CLIPPY: {
  CH: any;
  A: HTMLElement;
  clip: HTMLCanvasElement;
  RM: MediaQueryList;
  pet: any;
  paintEyes: (...a: any[]) => any;
  hooks: { paint: () => void };
  ava: Record<string, (C: any) => HTMLCanvasElement | null>;
  redrawAva: () => void;
  readonly cur: string;
  readonly base: any;
  pk: string;
};
interface Window {
  CLIPPY_CHARS: any[];
  applyAppSettings?: (s: any) => void;
  [k: string]: any;
}
