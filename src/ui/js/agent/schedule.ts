/* Bộ não offline trả lời lịch học, lịch thi, bài tập bằng dữ liệu thật của SGU Workspace (chỉ đọc) */
import { p2 } from '../core/util';
import { late } from '../core/late';
import { addStep, setChips } from './panel';
import { sguRead } from './sgu';
import { dm, fold, iso, parseWhen } from './vi';
import { hhmm } from './plan-find';
import { remember } from './follow';

/* các hàm nhận câu gõ có dấu hoặc không dấu */
export const isFreeTime = (q: string) =>
  /(luc|khi|gio) nao.*ranh|ranh (luc|khi|gio|khong)|minh ranh|lich (trong|ranh)|gio (trong|ranh)/.test(
    fold(q),
  );

export const isSchedule = (q: string) =>
  isFreeTime(q) ||
  /lich thi|ky thi|bai tap|deadline|han nop|\bmon\b|hoc gi|khi nao.*hoc|di hoc|buoi hoc|lich hoc|thoi khoa bieu|tkb|^(xem )?lich(\s|$)|\bco gi\b|\bco viec\b|\bviec gi\b|\bcon gi\b|sap toi|\btiet gi\b|\bco tiet\b|hoc khong|\bthi gi\b|khi nao thi|may gio thi|\bco thi\b|\bthi khong\b|(hom nay|\bnay\b|\bmai\b|tuan|thu [2-7]|\bt[2-7]\b|chu nhat|toi nay|chieu nay|sang nay|tiep theo).*(lam gi|lich gi|phong nao)|^(viec|ke hoach|lich)( cua (minh|toi))? (hom nay|nay|mai|ngay mai|tuan nay|tuan sau)$|\bcon viec\b|may gio (di )?hoc|hoc (o )?phong nao/.test(
    fold(q),
  );

export async function schedule(raw: string) {
  const q = ' ' + fold(raw) + ' ';
  const chips = () => setChips(['Hôm nay học gì', 'Mai học gì', 'Lịch thi', 'Bài tập sắp tới']);
  if (/lich thi|ky thi|thi gi|thi khi nao|khi nao thi|may gio thi|co thi|thi khong/.test(q)) {
    remember('');
    const st = addStep('Đọc lịch thi');
    const r = await sguRead('exams', {});
    if (r.error) return fail(st, r.error);
    const mine = await examPlans(); // việc có chữ "thi" mà người dùng tự thêm (thi lái xe…), không nằm trong lịch thi của trường
    st.done(
      r.length
        ? r.length + ' kỳ thi' + (mine.length ? ', ' + mine.length + ' việc' : '')
        : mine.length
          ? mine.length + ' việc đã thêm'
          : 'Không có kỳ thi nào sắp tới',
    );
    chips();
    const own = mine.length ? '\n\nViệc thi bạn đã thêm:\n' + mine.join('\n') : '';
    return late.say(
      r.length
        ? 'Lịch thi sắp tới:\n' +
            r
              .slice(0, 8)
              .map(
                (x) =>
                  x.subject +
                  ': ' +
                  (x.date ? dm(String(x.date)) : '?') +
                  (x.time ? ' lúc ' + x.time : '') +
                  (x.room ? ', phòng ' + x.room : ''),
              )
              .join('\n') +
            own
        : mine.length
          ? 'Trường chưa có kỳ thi nào sắp tới.' + own
          : 'Bạn chưa có kỳ thi nào sắp tới.',
      15000,
    );
  }
  if (/bai tap|deadline|han nop|nop bai/.test(q)) {
    remember('');
    const st = addStep('Đọc bài tập');
    const r = await sguRead('tasks', { type: 'task' });
    if (r.error) return fail(st, r.error);
    st.done(r.length ? r.length + ' việc chưa xong' : 'Không còn việc nào');
    chips();
    return late.say(
      r.length
        ? 'Việc chưa xong:\n' +
            r
              .slice(0, 8)
              .map(
                (x) =>
                  x.content +
                  (x.subject ? ' (' + x.subject + ')' : '') +
                  (x.due ? ', hạn ' + dm(String(x.due)) : ''),
              )
              .join('\n')
        : 'Bạn không còn bài tập nào chưa xong.',
      15000,
    );
  }
  if (
    /(gan nhat|tiep theo|ke tiep|sap toi).*(mon|hoc|buoi|tiet)|(mon|hoc|buoi|lich|tiet).*(gan nhat|tiep theo|ke tiep|sap toi)|(khi|hom|ngay) nao.*(hoc|co mon|co tiet)/.test(
      q,
    )
  ) {
    chips();
    return nextClass();
  }
  const when = parseWhen((re) => q.match(re));
  const d = when.d,
    lab = when.lab;
  if (when.bad) return late.say('Ngày bạn nói không có trên lịch, bạn xem lại nhé.'); // 31/02
  remember(isFreeTime(q) ? 'minh ranh luc nao' : 'hoc gi');
  if (isFreeTime(q)) {
    chips();
    return freeTime(d, lab);
  }
  const days = when.week || (/ tuan /.test(q) && !when.weekday) ? 7 : 1;
  const st = addStep('Đọc thời khóa biểu');
  const r = await sguRead('timetable', { date: iso(d), days });
  if (r.error) return fail(st, r.error);
  const n = r.reduce((s, x) => s + x.classes.length, 0);
  // việc trong kế hoạch ngày: luôn kèm khi xem cả tuần; hỏi một ngày thì chỉ kèm khi không hỏi riêng về môn học
  const wantPlans = days > 1 || !/\b(mon|hoc|tiet)\b/.test(q);
  const plans: string[][] = wantPlans ? await dayPlans(r.map((x) => x.date)) : r.map(() => []);
  const m = plans.reduce((s, l) => s + l.length, 0);
  st.done(
    n
      ? n + ' buổi' + (m ? ', ' + m + ' việc' : '')
      : m
        ? 'Không có buổi học, ' + m + ' việc'
        : 'Không có buổi nào',
  );
  chips();
  if (days === 1) {
    const x = r[0];
    const extra = plans[0].length ? '\n\nViệc trong ngày:\n' + plans[0].join('\n') : '';
    return late.say(
      x.classes.length
        ? 'Bạn học ' + lab + ' (' + x.weekday + ' ' + dm(x.date) + ')\n\n' + cards(x.classes) + extra
        : 'Bạn không có môn nào ' + lab + ' (' + x.weekday + ' ' + dm(x.date) + ').' + extra,
      15000,
    );
  }
  return late.say(weekText(r, plans), 20000);
}
const MAX_PER_DAY = 4; // quá số này thì gộp "… và N việc nữa" để khung chat không dài ra

/* xem cả tuần: ngày có môn/việc thì có tiêu đề + gạch đầu dòng, các ngày trống gộp thành một dòng cuối */
function weekText(r: any[], plans: string[][]) {
  const blocks: string[] = [];
  const empty: number[] = [];
  r.forEach((x, i) => {
    const items: string[] = [...x.classes.map((c: any) => c.name), ...plans[i]];
    if (!items.length) return void empty.push(i);
    const head = x.weekday + ' ' + dm(x.date);
    const shown = items.slice(0, MAX_PER_DAY).map((t) => '• ' + t);
    if (items.length > MAX_PER_DAY) shown.push('… và ' + (items.length - MAX_PER_DAY) + ' mục nữa');
    blocks.push(head + ' (' + items.length + ')\n' + shown.join('\n'));
  });
  if (empty.length) {
    const runs: number[][] = [];
    for (const i of empty) {
      const last = runs[runs.length - 1];
      if (last && i === last[last.length - 1] + 1) last.push(i);
      else runs.push([i]);
    }
    const lab = (i: number) => r[i].weekday + ' ' + dm(r[i].date);
    blocks.push(
      'Trống: ' +
        runs
          .map((g) => (g.length > 2 ? lab(g[0]) + ' → ' + lab(g[g.length - 1]) : g.map(lab).join(', ')))
          .join('; '),
    );
  }
  return blocks.join('\n\n');
}
/* giờ trống 07:00 – 22:00, trừ giờ học và việc trong kế hoạch ngày; chỉ kể khoảng từ 30 phút */
async function freeTime(d: Date, lab: string) {
  const st = addStep('Tìm giờ rảnh');
  const date = iso(d);
  const [r, plans] = await Promise.all([
    sguRead('timetable', { date, days: 1 }),
    sguRead('query', { table: 'daily_plans', filters: { plan_date: date } }),
  ]);
  if (r.error) return fail(st, r.error);
  if (plans.error) return fail(st, plans.error);
  const busy: number[][] = plans.map((p) => [p.start_min, p.end_min]);
  for (const c of r[0].classes) {
    const m = [...String(c.time).matchAll(/(\d{1,2})[:h](\d{2})/g)].map((x) => +x[1] * 60 + +x[2]);
    if (m.length > 1) busy.push([m[0], m[m.length - 1]]);
  }
  const hm = (n: number) => p2(Math.floor(n / 60)) + ':' + p2(n % 60);
  const free: string[] = [];
  const now = new Date();
  let from = date === iso(now) ? Math.max(7 * 60, now.getHours() * 60 + now.getMinutes()) : 7 * 60;
  for (const [a, b] of [...busy.sort((x, y) => x[0] - y[0]), [22 * 60, 22 * 60]]) {
    const to = Math.min(a, 22 * 60);
    if (to - from >= 30) free.push(hm(from) + ' – ' + hm(to));
    from = Math.max(from, b);
  }
  st.done(free.length + ' khoảng trống');
  const day = lab + ' (' + r[0].weekday + ' ' + dm(date) + ')';
  return late.say(
    free.length
      ? 'Bạn rảnh ' + day + ':\n' + free.join('\n')
      : from >= 22 * 60 && date === iso(now) && now.getHours() >= 22
        ? 'Hôm nay qua 22:00 rồi, mình chỉ tính giờ rảnh tới đó.'
        : 'Kín lịch ' + day + ' rồi.',
    15000,
  );
}
/* việc đã thêm có chữ "thi" trong 90 ngày tới, để trả lời "mấy giờ thi lái xe" */
async function examPlans(): Promise<string[]> {
  const from = new Date(),
    to = new Date();
  to.setDate(to.getDate() + 90);
  const r = await sguRead('query', {
    table: 'daily_plans',
    between: { plan_date: [iso(from), iso(to)] },
    order: 'plan_date',
    limit: 300,
  });
  if (!Array.isArray(r)) return [];
  return r
    .filter((p) => /(?<![a-z])thi(?![a-z])/.test(fold(String(p.title))))
    .slice(0, 5)
    .map(
      (p) => dm(String(p.plan_date)) + ', ' + hhmm(p.start_min) + ' – ' + hhmm(p.end_min) + '  ' + p.title,
    );
}
// đọc cả khoảng ngày bằng một lần gọi thay vì mỗi ngày một lần
async function dayPlans(dates: string[]): Promise<string[][]> {
  const r = await sguRead('query', {
    table: 'daily_plans',
    between: { plan_date: [dates[0], dates[dates.length - 1]] },
    limit: 300,
  });
  const all: any[] = Array.isArray(r) ? r : [];
  return dates.map((date) =>
    all
      .filter((p) => p.plan_date === date)
      .sort((a, b) => a.start_min - b.start_min)
      .map((p) => hhmm(p.start_min) + ' – ' + hhmm(p.end_min) + '  ' + p.title + (p.is_done ? ' ✓' : '')),
  );
}
/* buổi học gần nhất: hôm nay chỉ tính buổi chưa tan; đọc mỗi lần 14 ngày, tối đa 20 tuần */
async function nextClass() {
  const st = addStep('Tìm buổi học gần nhất');
  const now = new Date();
  const hhmm = p2(now.getHours()) + ':' + p2(now.getMinutes());
  for (let k = 0; k < 10; k++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k * 14);
    const r = await sguRead('timetable', { date: iso(d), days: 14 });
    if (r.error) return fail(st, r.error);
    for (const x of r) {
      const left = x.date === iso(now) ? x.classes.filter((c) => endOf(c.time) > hhmm) : x.classes;
      if (!left.length) continue;
      st.done(x.weekday + ' ' + dm(x.date));
      return late.say(
        'Buổi gần nhất: ' + x.weekday + ' ' + dm(x.date) + ' (' + until(x.date) + ')\n\n' + cards(left),
        15000,
      );
    }
  }
  st.done('Không có buổi nào');
  return late.say(
    'Mình không thấy buổi học nào trong 20 tuần tới. Bạn xem lại SGU Workspace đã có lịch kỳ mới chưa nhé.',
  );
}
// "07:00 – 08:40" -> "08:40"; không đọc được giờ thì coi như chưa tan
const endOf = (t: string) => {
  const m = [...String(t).matchAll(/(\d{1,2})[:h](\d{2})/g)].pop();
  return m ? p2(+m[1]) + ':' + m[2] : '24:00';
};
/* mỗi môn một khối: tên, các giờ trong ngày, phòng (cùng môn cùng phòng thì gộp) */
function cards(list) {
  const m = new Map<string, { c: any; times: string[] }>();
  for (const c of list) {
    const k = c.name + '|' + (c.room || '');
    if (!m.has(k)) m.set(k, { c, times: [] });
    m.get(k)!.times.push(c.time);
  }
  return [...m.values()]
    .map(({ c, times }) => c.name + '\n' + times.join('  ·  ') + (c.room ? '\nPhòng ' + c.room : ''))
    .join('\n\n');
}
function until(date: string) {
  const [y, m, d] = date.split('-').map(Number),
    now = new Date();
  const n = Math.round(
    (Date.UTC(y, m - 1, d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5,
  );
  return n <= 0 ? 'hôm nay' : n === 1 ? 'ngày mai' : 'còn ' + n + ' ngày';
}
function fail(st, msg: string) {
  st.fail(msg);
  return late.say('Mình chưa đọc được dữ liệu SGU: ' + msg);
}
