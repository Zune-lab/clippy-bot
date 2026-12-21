/* Việc nào sắp bắt đầu trong 15 phút tới (tính theo phút từ 0h) */
export type Item = { name: string; start: number; room?: string };
export const LEAD = 15;
export const due = (items: Item[], now: number) =>
  items.filter((i) => i.start > now && i.start - now <= LEAD);
// "07:00 – 08:40" -> 420; không đọc được giờ thì bỏ qua
export const startOf = (time: string) => {
  const m = String(time).match(/(\d{1,2})[:h](\d{2})/);
  return m ? +m[1] * 60 + +m[2] : -1;
};
