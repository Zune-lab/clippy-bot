// Trộn 3 bên: lịch trong bot (L), dòng trên app (R), bản đã khớp lần trước (B). Hàm thuần, không đụng mạng.
export interface Ev {
  id: string;
  title: string;
  ts: number;
  dur?: number; // phút
  repeat?: string;
}
export interface Row {
  id: string;
  plan_date: string;
  title: string;
  start_min: number;
  end_min: number;
  is_done?: boolean;
}
export interface Snap {
  title: string;
  ts: number;
  dur: number;
}
export type Base = Record<string, Snap & { row: string }>;
export type LocalOp = { op: 'upsert'; ev: Snap & { id: string } } | { op: 'remove'; id: string };
export type RemoteOp =
  | { op: 'insert'; id: string; snap: Snap }
  | { op: 'update'; id: string; row: string; snap: Snap }
  | { op: 'delete'; id: string; row: string };

const PREFIX = 'sgu-'; // việc tạo từ app mang id sgu-<id dòng>

export const snapOfRow = (r: Row): Snap => {
  const [y, m, d] = r.plan_date.split('-').map(Number);
  return {
    title: r.title,
    ts: new Date(y, m - 1, d, 0, r.start_min).getTime(),
    dur: Math.max(1, r.end_min - r.start_min),
  };
};
const snapOfEv = (e: Ev): Snap => ({ title: e.title, ts: e.ts, dur: e.dur || 60 });
// app chỉ lưu tới phút, nên so theo phút
const same = (a: Snap, b: Snap) =>
  a.title === b.title && a.dur === b.dur && Math.floor(a.ts / 6e4) === Math.floor(b.ts / 6e4);

export function merge(local: Ev[], rows: Row[], base: Base, now: number) {
  const next: Base = {};
  const toLocal: LocalOp[] = [];
  const toRemote: RemoteOp[] = [];
  const remote = new Map(rows.map((r) => [r.id, r]));
  const used = new Set<string>();

  for (const e of local) {
    const b = base[e.id];
    const row = b?.row ?? (e.id.startsWith(PREFIX) ? e.id.slice(PREFIX.length) : undefined);
    const L = snapOfEv(e);
    if (!row) {
      if (e.ts > now) toRemote.push({ op: 'insert', id: e.id, snap: L });
      continue;
    }
    used.add(row);
    const r = remote.get(row);
    // việc lặp đã qua giờ rồi nhảy sang kỳ sau: giữ dòng cũ làm lịch sử
    if (b && e.repeat && b.ts <= now && e.ts > now) {
      toRemote.push({ op: 'insert', id: e.id, snap: L });
      continue;
    }
    if (!r) {
      // app đã xóa; nếu bot vừa sửa thì bản sửa thắng
      if (b && !same(L, b) && e.ts > now) toRemote.push({ op: 'insert', id: e.id, snap: L });
      else if (e.ts > now) toLocal.push({ op: 'remove', id: e.id });
      continue;
    }
    const R = snapOfRow(r);
    if (b) next[e.id] = b;
    if (r.is_done) {
      if (!e.repeat) toLocal.push({ op: 'remove', id: e.id }); // đã tích xong bên app thì thôi nhắc
    } else if (same(L, R)) next[e.id] = { ...L, row };
    else if (b && !same(L, b)) toRemote.push({ op: 'update', id: e.id, row, snap: L });
    else toLocal.push({ op: 'upsert', ev: { id: e.id, ...R } });
  }

  // đã xóa trong bot
  for (const [id, b] of Object.entries(base)) {
    if (local.some((e) => e.id === id)) continue;
    used.add(b.row);
    const r = remote.get(b.row);
    if (r && !r.is_done && b.ts > now) {
      next[id] = b; // giữ cho tới khi xóa được
      toRemote.push({ op: 'delete', id, row: b.row });
    }
  }

  // việc mới tạo trên app
  for (const r of rows) {
    if (used.has(r.id) || r.is_done) continue;
    const R = snapOfRow(r);
    if (R.ts > now) toLocal.push({ op: 'upsert', ev: { id: PREFIX + r.id, ...R } });
  }
  return { base: next, toLocal, toRemote };
}
