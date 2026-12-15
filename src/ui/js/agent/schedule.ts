/* Bộ não offline trả lời lịch học, lịch thi, bài tập bằng dữ liệu thật của SGU Workspace (chỉ đọc) */
import { p2 } from '../core/util';
import { late } from '../core/late';
import { addStep, setChips } from './panel';
import { sguRead } from './sgu';

const iso = (d: Date) => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const dm = (s: string) => s.slice(8, 10) + '/' + s.slice(5, 7);

export const isSchedule = (q: string) =>
  /lịch thi|kỳ thi|bài tập|deadline|hạn nộp|\bmôn\b|học gì|lịch học|thời khóa biểu|tkb|^(xem )?lịch(\s|$)|có gì|có việc|việc gì|còn gì|sắp tới/u.test(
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
  const d = new Date();
  let lab = 'hôm nay';
  const w = q.match(/thứ\s*([2-7])|chủ nhật/u);
  if (/\bmai\b/u.test(q)) {
    d.setDate(d.getDate() + 1);
    lab = 'ngày mai';
  } else if (w) {
    d.setDate(d.getDate() + (((((w[1] ? +w[1] - 1 : 0) - d.getDay()) % 7) + 7) % 7));
    lab = w[0];
  }
  const days = /tuần/u.test(q) ? 7 : 1;
  const st = addStep('Đọc thời khóa biểu');
  const r = await sguRead('timetable', { date: iso(d), days });
  if (r.error) return fail(st, r.error);
  const n = r.reduce((s, x) => s + x.classes.length, 0);
  st.done(n ? n + ' buổi' : 'Không có buổi nào');
  chips();
  if (days === 1) {
    const x = r[0];
    return late.say(
      x.classes.length
        ? 'Bạn học ' + lab + ' (' + x.weekday + ' ' + dm(x.date) + '):\n' + x.classes.map(line).join('\n')
        : 'Bạn không có môn nào ' + lab + ' (' + x.weekday + ' ' + dm(x.date) + ').',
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
const line = (c) => c.name + ', ' + c.time + (c.room ? ', phòng ' + c.room : '');
function fail(st, msg: string) {
  st.fail(msg);
  return late.say('Mình chưa đọc được dữ liệu SGU: ' + msg);
}
