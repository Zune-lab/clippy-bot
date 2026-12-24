/* Việc nào đến mốc nhắc (tính theo phút từ 0h), cùng quy tắc với app lịch */
export type Item = {
  id?: string;
  name: string;
  start: number;
  room?: string;
  lead?: number;
  extra?: number[];
};
export const LEAD = 15; // giờ học
export const PLAN_LEAD = 5; // việc trong kế hoạch ngày khi chưa đặt gì (giống app lịch)
// Mốc đang đến hạn của một việc. Mốc chính 0 = chỉ báo đúng giờ; mốc thêm chỉ tính trong 5 phút từ lúc đến hạn
export const marks = (i: Item, now: number) => {
  const left = i.start - now,
    lead = i.lead ?? LEAD;
  if (i.start < 0 || left < 0) return [];
  const main = lead === 0 ? left === 0 : left > 0 && left <= lead;
  const extra = (i.extra ?? []).filter((m) => left > 0 && left <= m && left > m - 5);
  return [...(main ? [lead] : []), ...extra];
};
// "07:00 – 08:40" -> 420; không đọc được giờ thì bỏ qua
export const startOf = (time: string) => {
  const m = String(time).match(/(\d{1,2})[:h](\d{2})/);
  return m ? +m[1] * 60 + +m[2] : -1;
};
// Lần hoãn đã tới giờ (khóa -> mốc ms): lấy ra khỏi danh sách chờ; trễ quá 10 phút (máy ngủ) thì bỏ
export const takeSnoozed = (pending: Map<string, number>, now: number) =>
  [...pending].flatMap(([id, at]) => {
    if (at > now) return [];
    pending.delete(id);
    return now - at <= 10 * 60_000 ? [id] : [];
  });
