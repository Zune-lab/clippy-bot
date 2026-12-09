/* Máy tính: không phụ thuộc DOM hay trạng thái nào, để test import trực tiếp */
/* tính biểu thức + - * / ( ) mà không dùng eval */
export function calc(src) {
  const tk =
    src
      .replace(/,/g, '.')
      .replace(/[x×]/g, '*')
      .replace(/[:÷]/g, '/')
      .match(/\d+(?:\.\d+)?|\S/g) || [];
  let i = 0;
  const atom = () => {
    const c = tk[i++];
    if (c === '-') return -atom();
    if (c === '(') {
      const v = sum();
      if (tk[i++] !== ')') throw 0;
      return v;
    }
    if (!/^\d/.test(c || '')) throw 0;
    return +c;
  };
  const prod = () => {
    let v = atom();
    while (tk[i] === '*' || tk[i] === '/') v = tk[i++] === '*' ? v * atom() : v / atom();
    return v;
  };
  const sum = () => {
    let v = prod();
    while (tk[i] === '+' || tk[i] === '-') v = tk[i++] === '+' ? v + prod() : v - prod();
    return v;
  };
  try {
    const v = sum();
    return i === tk.length && Number.isFinite(v) ? Math.round(v * 1e6) / 1e6 : null;
  } catch (_) {
    return null;
  }
}
