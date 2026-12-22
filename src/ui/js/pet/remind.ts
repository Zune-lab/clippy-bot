/* Tự nhắc trước giờ học và việc trong kế hoạch ngày; mỗi việc nhắc một lần */
import { late } from '../core/late';
import { sguRead } from '../agent/sgu';
import { iso } from '../agent/vi';
import { gag } from './gag';
import { due, startOf, type Item } from './due';

const done = new Set<string>();
// danh sách việc trong ngày chỉ đọc lại mỗi 5 phút (và khi sang ngày mới); mỗi phút chỉ tính lại giờ
let cache: { date: string; at: number; items: Item[] } | null = null;
async function load(date: string): Promise<Item[]> {
  if (cache && cache.date === date && Date.now() - cache.at < 5 * 60_000) return cache.items;
  const [table, plans] = await Promise.all([
    sguRead('timetable', { date, days: 1 }),
    sguRead('query', { table: 'daily_plans', filters: { plan_date: date } }),
  ]);
  // chưa có dữ liệu SGU thì im lặng, không làm phiền
  const items: Item[] = [
    ...(table?.error ? [] : table[0].classes).map((c) => ({
      name: c.name,
      start: startOf(c.time),
      room: c.room,
    })),
    ...(Array.isArray(plans) ? plans : []).map((p) => ({ name: p.title, start: p.start_min })),
  ];
  cache = { date, at: Date.now(), items };
  return items;
}
async function tick() {
  if (document.hidden || !document.body.classList.contains('electron')) return;
  const d = new Date(),
    date = iso(d);
  const items = await load(date);
  const now = d.getHours() * 60 + d.getMinutes();
  const soon = due(items, now).filter((i) => !done.has(date + i.start + i.name));
  if (!soon.length) return;
  soon.forEach((i) => done.add(date + i.start + i.name));
  gag('scare', true);
  late.say(
    soon
      .map((i) => 'Còn ' + (i.start - now) + ' phút: ' + i.name + (i.room ? ', phòng ' + i.room : ''))
      .join('\n'),
    20000,
  );
}
setInterval(() => tick().catch(() => {}), 60_000);
