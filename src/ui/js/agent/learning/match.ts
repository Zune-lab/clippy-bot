/* Tự học trên máy: nhớ ví dụ, so khớp theo ký tự và từ, sửa khi bị chê */
import { sleep } from '../../core/util';
import { learnSave, store } from '../../core/state';
import { late } from '../../core/late';
import { addChoice, addStep, updBadge } from '../panel';
/* ---- on-device learning: remembers examples, matches by similarity, learns from corrections ---- */
const lnorm = (t) =>
  t
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
function lfeat(t) {
  const n = lnorm(t),
    f = new Map(),
    add = (k) => f.set(k, (f.get(k) || 0) + 1),
    g = ' ' + n + ' ';
  for (let i = 0; i < g.length - 2; i++) add(g.slice(i, i + 3));
  n.split(' ').forEach((w) => w && add('w:' + w));
  return f;
}
function lcos(a, b) {
  let d = 0,
    x = 0,
    y = 0;
  a.forEach((v, k) => {
    x += v * v;
    const w = b.get(k);
    if (w) d += v * w;
  });
  b.forEach((v) => {
    y += v * v;
  });
  return x && y ? d / Math.sqrt(x * y) : 0;
}
const LSTOP = new Set(
  'la gi khong ko co cho minh ban em toi tao may va cua the nao sao nhe nha di oi a ha vay thi de nghia'.split(
    ' ',
  ),
);
const lwords = (t) =>
  lnorm(t)
    .split(' ')
    .filter((w) => w && !LSTOP.has(w));
/* so khớp theo ký tự VÀ theo từ: trùng ký tự mà không chung từ nội dung nào thì bị hạ điểm, đỡ trả lời nhầm */
export function learnFind(t) {
  const f = lfeat(t),
    tw = new Set(lwords(t));
  let best = null;
  store.learned.forEach((ex) => {
    const ws = [ex.text, ...(ex.alts || [])];
    const fs =
      ex._fs ||
      (Object.defineProperty(ex, '_fs', { value: ws.map(lfeat), writable: true, configurable: true }),
      ex._fs);
    fs.forEach((g, i) => {
      let sc = lcos(f, g) * (i ? 0.92 : 1);
      if (sc < 0.99 && !lwords(ws[i]).some((w) => tw.has(w))) sc *= 0.4;
      if (!best || sc > best.score) best = { ex, score: sc };
    });
  });
  return best;
}
export function learnAdd(t, o) {
  const n = lnorm(t);
  if (!n) return;
  let ex = store.learned.find((e) => lnorm(e.text) === n);
  if (!ex) {
    ex = { text: t.slice(0, 120), replies: [], n: 0 };
    store.learned.push(ex);
    if (store.learned.length > 300) {
      store.learned.sort((a, b) => b.n - a.n);
      store.learned.length = 300;
    }
  }
  if (o.alias) {
    ex.alias = o.alias.slice(0, 120);
    ex.replies = [];
  }
  if (o.reply) {
    delete ex.alias;
    if (!ex.replies.includes(o.reply)) ex.replies.push(o.reply);
    ex.replies = ex.replies.slice(-5);
  }
  if (o.alts && o.alts.length) {
    ex.alts = [...new Set([...(ex.alts || []), ...o.alts.map((a) => a.slice(0, 60))])].slice(-5);
    if (ex._fs) ex._fs = null;
  }
  learnSave();
  updBadge();
}
export async function learnTaught(t, a) {
  const st = addStep('Học câu mới');
  await sleep(220);
  if (a.startsWith('=')) {
    const al = a.slice(1).trim();
    if (!al) {
      st.fail('Thiếu lệnh sau dấu =');
      return late.say('Gõ “= hôm nay có gì” chẳng hạn, mình sẽ hiểu “' + t + '” là lệnh đó.');
    }
    learnAdd(t, { alias: al });
    st.done('“' + t + '” nghĩa là “' + al + '”');
    late.say('Mình học rồi. Chạy thử luôn nhé.');
    return late.local(al, true);
  }
  learnAdd(t, { reply: a.slice(0, 200) });
  st.done('Đã học “' + t + '”');
  late.say('Mình nhớ rồi. Lần sau bạn nói câu giống vậy, mình sẽ trả lời thế này.');
}
export async function learnTeach(t) {
  const a = await addChoice(
    'Mình nên trả lời “' +
      t +
      '” thế nào? Gõ câu trả lời, hoặc gõ “= lệnh” (ví dụ “= hôm nay có gì”) để dạy mình hiểu nó là một lệnh.',
    ['Bỏ qua'],
  );
  if (a == null || a === 'Bỏ qua') return late.say('Ok, mình bỏ qua.');
  return learnTaught(t, a);
}
