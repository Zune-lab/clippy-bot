/* Tự nhắc trước giờ học và việc trong kế hoạch ngày; mỗi việc nhắc một lần */
import { late } from '../core/late';
import { sguRead } from '../agent/sgu';
import { iso } from '../agent/vi';
import { gag } from './gag';
import { marks, PLAN_LEAD, startOf, takeSnoozed, type Item } from './due';

const done = new Set<string>();
// nút "hoãn" bên app: nhớ sẵn giờ nhắc, vì server xóa dòng ngay sau khi gửi thông báo
const snoozed = new Map<string, number>();
async function loadSnoozed(date: string) {
  const rows = await sguRead('query', {
    table: 'planner_snooze',
    select: 'plan_id,remind_at',
    filters: { plan_date: date },
  });
  if (Array.isArray(rows)) rows.forEach((r) => snoozed.set(r.plan_id, Date.parse(r.remind_at)));
}
// danh sách việc trong ngày chỉ đọc lại mỗi 5 phút (và khi sang ngày mới); mỗi phút chỉ tính lại giờ
let cache: { date: string; at: number; items: Item[] } | null = null;
window.addEventListener('clippy-plans-changed', () => (cache = null));
async function load(date: string): Promise<Item[]> {
  if (cache && cache.date === date && Date.now() - cache.at < 5 * 60_000) return cache.items;
  const [table, plans, extras, settings] = await Promise.all([
    sguRead('timetable', { date, days: 1 }),
    sguRead('query', { table: 'daily_plans', filters: { plan_date: date } }),
    sguRead('query', { table: 'planner_extra_remind', select: 'ref_id,mins' }),
    sguRead('query', { table: 'user_settings', select: 'notif_lead_min' }),
  ]);
  const general = settings?.[0]?.notif_lead_min > 0 ? settings[0].notif_lead_min : PLAN_LEAD;
  const extra = new Map<string, number[]>(
    (Array.isArray(extras) ? extras : []).map((r) => [r.ref_id, r.mins]),
  );
  // chưa có dữ liệu SGU thì im lặng, không làm phiền
  const items: Item[] = [
    ...(table?.error ? [] : table[0].classes).map((c) => ({
      name: c.name,
      start: startOf(c.time),
      room: c.room,
    })),
    ...(Array.isArray(plans) ? plans : [])
      .filter((p) => !p.is_done)
      .map((p) => ({
        id: p.id,
        name: p.title,
        start: p.start_min,
        lead: p.notify_lead_min ?? general,
        extra: extra.get(p.series_id ?? p.id),
      })),
  ];
  cache = { date, at: Date.now(), items };
  return items;
}
async function tick() {
  if (document.hidden || !document.body.classList.contains('electron')) return;
  const d = new Date(),
    date = iso(d);
  await loadSnoozed(date);
  const again = takeSnoozed(snoozed, Date.now());
  if (again.length) cache = null; // đọc lại để không nhắc việc vừa đánh dấu xong
  const items = await load(date);
  const now = d.getHours() * 60 + d.getMinutes();
  const soon = items.filter((i) => {
    const fresh = marks(i, now)
      .map((m) => [date, i.start, i.name, m].join('|'))
      .filter((k) => !done.has(k));
    fresh.forEach((k) => done.add(k));
    return fresh.length > 0;
  });
  const repeat = items.filter((i) => i.id && again.includes(i.id) && !soon.includes(i));
  if (!soon.length && !repeat.length) return;
  gag('scare', true);
  late.say(
    [
      ...repeat.map((i) => 'Nhắc lại: ' + i.name),
      ...soon.map(
        (i) =>
          (i.start > now ? 'Còn ' + (i.start - now) + ' phút: ' : 'Đến giờ: ') +
          i.name +
          (i.room ? ', phòng ' + i.room : ''),
      ),
    ].join('\n'),
    20000,
  );
}
setInterval(() => tick().catch(() => {}), 60_000);
