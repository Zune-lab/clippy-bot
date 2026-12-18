/* Hỏi chi tiết một việc đã thêm: "đưa chi tiết buổi đi chơi", "buổi họp nhóm khi nào", "việc thi lái xe mấy giờ" */
import { p2 } from '../core/util';
import { late } from '../core/late';
import { addStep } from './panel';
import { sguRead } from './sgu';
import { fold, iso } from './vi';

export const hhmm = (m: number) => p2(Math.floor(m / 60)) + ':' + p2(m % 60);
const PRIORITY: Record<string, string> = {
  high: 'Quan trọng',
  normal: 'Bình thường',
  low: 'Không quan trọng lắm',
};
const COLOR_NAME: Record<string, string> = {
  '#8fe3a8': 'Xanh lá',
  '#3fc1a9': 'Xanh ngọc',
  '#6c9bff': 'Xanh dương',
  '#ff7a93': 'Hồng',
  '#ffae63': 'Cam',
  '#b18af5': 'Tím',
  '#f5cc5c': 'Vàng',
  '#e86c6c': 'Đỏ',
};
const STOP =
  /(?<![a-z])(dua|chi tiet|cho|xem|noi dung|thong tin|cua|minh|buoi|viec|lich|su kien|cuoc hen|nao|may gio|khi nao|luc nao|ngay nao|la|gi|vao|luc|hom|nay)(?![a-z])/g;

/* từ khóa tên việc còn lại sau khi bỏ các từ hỏi; rỗng = không phải câu hỏi về một việc cụ thể */
const keywords = (q: string) =>
  fold(q)
    .replace(STOP, ' ')
    .replace(/[^a-z0-9 ]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

export function isPlanDetail(q: string) {
  const f = fold(q);
  if (/bai tap|lich thi|ky thi|\bmon\b|tkb|thoi khoa bieu/.test(f)) return false;
  const explicit = /chi tiet|noi dung|thong tin/.test(f);
  const ask =
    explicit || (/(buoi|viec|cuoc hen|su kien)/.test(f) && /may gio|khi nao|luc nao|ngay nao/.test(f));
  // "buổi học tiếng anh khi nào" là hỏi thời khóa biểu; chỉ "chi tiết buổi học tiếng anh" mới tìm trong việc đã thêm
  if (/(?<![a-z])hoc(?![a-z])/.test(f) && !explicit) return false;
  return ask && keywords(q).filter((w) => w !== 'hoc').length > 0;
}

export async function planDetail(q: string) {
  const words = keywords(q);
  const st = addStep('Tìm việc “' + words.join(' ') + '”');
  const from = new Date();
  from.setDate(from.getDate() - 7);
  const to = new Date();
  to.setDate(to.getDate() + 90);
  const r = await sguRead('query', {
    table: 'daily_plans',
    between: { plan_date: [iso(from), iso(to)] },
    order: 'plan_date',
    limit: 300,
  });
  if (r.error) {
    st.fail(r.error);
    return late.say('Mình chưa đọc được kế hoạch ngày: ' + r.error);
  }
  // từ khóa phải khớp ĐẦU chữ trong tên việc ("an" không khớp "banh"); "học" bị bỏ nếu việc không có chữ học
  const find = (ws: string[]) =>
    r.filter((p: any) => {
      const t = fold(String(p.title));
      return ws.every((w) => new RegExp('(?<![a-z0-9])' + w).test(t));
    });
  let hit = find(words);
  if (!hit.length && words.includes('hoc')) hit = find(words.filter((w) => w !== 'hoc'));
  if (!hit.length) {
    st.done('Không thấy');
    return late.say(
      'Mình không thấy việc nào tên “' +
        words.join(' ') +
        '” từ tuần trước tới 3 tháng tới. Nếu là môn học thì hỏi “mai học gì” nhé.',
    );
  }
  st.done(hit.length + ' việc');
  const series = new Map<string, number>();
  for (const p of hit) if (p.series_id) series.set(p.series_id, (series.get(p.series_id) || 0) + 1);
  const wd = (d: string) =>
    ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'][new Date(d + 'T12:00').getDay()];
  const today = iso(new Date());
  const upcoming = hit.filter((p: any) => p.plan_date >= today);
  const show = (upcoming.length ? upcoming : hit).slice(0, 5);
  const text = show
    .map((p: any) => {
      const lines = [
        p.title,
        wd(p.plan_date) +
          ', ' +
          p.plan_date.slice(8) +
          '/' +
          p.plan_date.slice(5, 7) +
          ', ' +
          hhmm(p.start_min) +
          ' – ' +
          hhmm(p.end_min),
        (PRIORITY[p.priority] || 'Bình thường') +
          (COLOR_NAME[String(p.color).toLowerCase()]
            ? ' · ' + COLOR_NAME[String(p.color).toLowerCase()]
            : ''),
      ];
      if (p.series_id && (series.get(p.series_id) || 0) > 1)
        lines.push('Việc lặp lại (' + series.get(p.series_id) + ' lần trong khoảng này)');
      if (p.is_done) lines.push('Đã xong');
      return lines.join('\n');
    })
    .join('\n\n');
  const more =
    hit.length > show.length ? '\n\n…và ' + (hit.length - show.length) + ' việc khác trùng tên.' : '';
  return late.say(text + more, 20000);
}
