import { plain } from '../../core/text';
/* Đoán ý khi gặp câu lạ (gõ sai, viết tắt): gợi ý lệnh gần nhất, người dùng bấm thì mới làm */
const CMDS = [
  'hôm nay học gì',
  'mai học gì',
  'lịch thi',
  'bài tập sắp tới',
  'mình rảnh lúc nào',
  'khóa máy',
  'cho máy sleep',
  'ngủ đông',
  'tắt máy',
  'khởi động lại máy',
  'tắt bot',
];
const SHORT: Record<string, string> = {
  hnay: 'hom nay',
  hn: 'hom nay',
  j: 'gi',
  bt: 'bai tap',
  kdl: 'khoi dong lai',
  slep: 'sleep',
  slp: 'sleep',
};
const expand = (t: string) =>
  plain(t)
    .split(' ')
    .map((w) => (Object.hasOwn(SHORT, w) ? SHORT[w] : w))
    .join(' ');
const KNOWN = CMDS.map((cmd) => [cmd, expand(cmd)]); // chuẩn hóa sẵn một lần
// khoảng cách sửa (thêm, bớt, thay, đảo 2 ký tự liền nhau)
function dist(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}
export function suggest(text: string): string | null {
  const q = expand(text);
  if (q.length < 3 || q.length > 40) return null;
  let best: string | null = null,
    score = 0.72;
  for (const [c, p] of KNOWN) {
    const s = 1 - dist(q, p) / Math.max(q.length, p.length);
    if (s >= score) [best, score] = [c, s];
  }
  return best;
}
