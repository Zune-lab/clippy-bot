/* Bộ não offline trả lời lịch học, lịch thi, bài tập bằng dữ liệu thật của SGU Workspace (chỉ đọc) */
import { p2 } from '../core/util';
import { late } from '../core/late';
import { addStep, setChips } from './panel';
import { sguRead } from './sgu';

const iso = (d: Date) => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const dm = (s: string) => s.slice(8, 10) + '/' + s.slice(5, 7);

export const isSchedule = (q: string) =>
  /lịch thi|kỳ thi|bài tập|deadline|hạn nộp|\bmôn\b|học gì|khi nào.*học|đi học|buổi học|lịch học|thời khóa biểu|tkb|^(xem )?lịch(\s|$)|có gì|có việc|việc gì|còn gì|sắp tới/u.test(
    q,
  );

export async function schedule(q: string) {
  const chips = () => setChips(['Hôm nay học gì', 'Mai học gì', 'Lịch thi', 'Bài tập sắp tới']);
  if (/lịch thi|kỳ thi|thi gì|thi khi nào/u.test(q)) {
    const st = addStep('Đọc lịch thi');
    const r = await sguRead('exams', {});
    if (r.error) return fail(st, r.error);
    st.done(r.length ? r.length + ' kỳ thi' : 'Không có kỳ thi nào sắp tới');
    chips();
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
              .join('\n')
        : 'Bạn chưa có kỳ thi nào sắp tới.',
      15000,
    );
  }
  if (/bài tập|deadline|hạn nộp/u.test(q)) {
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
    /(gần nhất|tiếp theo|kế tiếp|sắp tới).*(môn|học|buổi)|(môn|học|buổi|lịch).*(gần nhất|tiếp theo|kế tiếp|sắp tới)|khi nào.*(học|có môn)/u.test(
      q,
    )
  ) {
    chips();
    return nextClass();
  }
  const d = new Date();
  let lab = 'hôm nay';
  const w = q.match(/thứ\s*([2-7])|chủ nhật/u);
  const on = q.match(/(\d{1,2})\/(\d{1,2})/);
  if (on) {
    d.setMonth(+on[2] - 1, +on[1]);
    lab = 'ngày đó';
  } else if (/ngày kia|\bmốt\b/u.test(q)) {
    d.setDate(d.getDate() + 2);
    lab = 'ngày kia';
  } else if (/tuần (sau|tới)/u.test(q) && !w) {
    d.setDate(d.getDate() + 7 - ((d.getDay() + 6) % 7)); // thứ 2 tuần sau
    lab = 'thứ 2 tuần sau';
  } else if (/\bmai\b/u.test(q)) {
    d.setDate(d.getDate() + 1);
    lab = 'ngày mai';
  } else if (w) {
    d.setDate(d.getDate() + (((((w[1] ? +w[1] - 1 : 0) - d.getDay()) % 7) + 7) % 7));
    lab = w[0];
    if (/tuần (sau|tới)/u.test(q)) {
      const t = new Date(); // thứ đó của TUẦN SAU: tính từ thứ 2 tuần sau
      d.setTime(t.getTime());
      d.setDate(t.getDate() + 7 - ((t.getDay() + 6) % 7) + (w[1] ? +w[1] - 2 : 6));
      lab += ' tuần sau';
    }
  }
  const days = /tuần/u.test(q) && !w ? 7 : 1;
  const st = addStep('Đọc thời khóa biểu');
  const r = await sguRead('timetable', { date: iso(d), days });
  if (r.error) return fail(st, r.error);
  const n = r.reduce((s, x) => s + x.classes.length, 0);
  st.done(n ? n + ' buổi' : 'Không có buổi nào');
  chips();
  if (days === 1) {
    const x = r[0];
    // "mai có gì": kèm cả việc trong kế hoạch ngày (hỏi riêng về môn thì không cần)
    let extra = '';
    if (!/môn|học/u.test(q)) {
      const plans = await sguRead('query', { table: 'daily_plans', filters: { plan_date: x.date } });
      if (Array.isArray(plans) && plans.length)
        extra =
          '\n\nViệc trong ngày:\n' +
          plans
            .sort((a, b) => a.start_min - b.start_min)
            .map((p) => p2(Math.floor(p.start_min / 60)) + ':' + p2(p.start_min % 60) + '  ' + p.title)
            .join('\n');
    }
    return late.say(
      x.classes.length
        ? 'Bạn học ' + lab + ' (' + x.weekday + ' ' + dm(x.date) + ')\n\n' + cards(x.classes)
        : 'Bạn không có môn nào ' + lab + ' (' + x.weekday + ' ' + dm(x.date) + ').' + extra,
      15000,
    );
  }
  return late.say(
    r
      .map(
        (x) =>
          x.weekday +
          ' ' +
          dm(x.date) +
          ': ' +
          (x.classes.length ? x.classes.map((c) => c.name).join(', ') : 'trống'),
      )
      .join('\n'),
    20000,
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
