// Phân loại một phím thuộc nửa bàn phím nào, để nhân vật gõ đúng tay: phím bên trái thì tay trái, bên phải thì tay phải.
// Chỉ trả về 'L' | 'R' | '' (không phân biệt được: phím cách, F13+...). KHÔNG trả về hay lưu phím nào.
// Số là mã phím của uiohook-napi (UiohookKey), ghi tên bên cạnh để dễ soát; test đối chiếu lại với UiohookKey thật.
export type KeySide = 'L' | 'R' | '';

const LEFT = [
  1, // Escape
  41, // Backquote
  2,
  3,
  4,
  5,
  6, // 1-5
  15, // Tab
  16,
  17,
  18,
  19,
  20, // Q W E R T
  58, // CapsLock
  30,
  31,
  32,
  33,
  34, // A S D F G
  42, // Shift trái
  44,
  45,
  46,
  47,
  48, // Z X C V B
  29, // Ctrl trái
  56, // Alt trái
  3675, // Meta (Windows) trái
  59,
  60,
  61,
  62,
  63,
  64, // F1-F6
];
const RIGHT = [
  7,
  8,
  9,
  10,
  11, // 6 7 8 9 0
  12,
  13,
  14, // Minus, Equal, Backspace
  21,
  22,
  23,
  24,
  25, // Y U I O P
  26,
  27,
  43, // [ ] \
  35,
  36,
  37,
  38, // H J K L
  39,
  40, // ; '
  28, // Enter
  49,
  50, // N M
  51,
  52,
  53, // , . /
  54, // Shift phải
  3613, // Ctrl phải
  3640, // Alt phải
  3676, // Meta phải
  57419,
  57416,
  57421,
  57424, // mũi tên
  3666,
  3667,
  3655,
  3663,
  3657,
  3665, // Insert Delete Home End PageUp PageDown
  65,
  66,
  67,
  68,
  87,
  88, // F7-F12
  3639,
  70,
  69, // PrintScreen, ScrollLock, NumLock
  55,
  3637, // numpad * /
  71,
  72,
  73,
  74,
  75,
  76,
  77,
  78,
  79,
  80,
  81,
  82,
  83, // numpad 7 8 9 - 4 5 6 + 1 2 3 0 .
  3612, // numpad Enter
];
const SIDE = new Map<number, KeySide>();
LEFT.forEach((c) => SIDE.set(c, 'L'));
RIGHT.forEach((c) => SIDE.set(c, 'R'));

export const keySide = (code: number): KeySide => SIDE.get(code) || '';
