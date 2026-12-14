// Đẩy lịch của bot sang Kế Hoạch Ngày (bảng daily_plans của SGU Workspace). Một chiều: bot -> app.
// Tài khoản đọc từ <userData>/sgu.json: { "email": "...", "password": "..." }. Không có file thì không làm gì.
import { app } from 'electron';
import * as fs from 'fs';
import * as path from 'path';

const URL_ = 'https://sbefenwjwqoloeyvelmq.supabase.co';
const KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNiZWZlbndqd3FvbG9leXZlbG1xIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA0MjI5NDgsImV4cCI6MjEwNTk5ODk0OH0.Fqo5APCtMm_1KIx34QGhcmp1KzMNMmiEh21S6diTOco'; // anon key công khai; quyền thật do RLS quyết định

export interface Ev {
  id: string;
  title: string;
  ts: number;
  repeat?: string;
}
type Sent = Record<string, { row: string; ts: number; title: string }>;

const file = (name: string) => path.join(app.getPath('userData'), name);
const readJson = (name: string): any => {
  try {
    return JSON.parse(fs.readFileSync(file(name), 'utf8'));
  } catch (_) {
    return null;
  }
};

async function call(url: string, method: string, body?: unknown, token?: string): Promise<any> {
  const r = await fetch(URL_ + url, {
    method,
    headers: {
      apikey: KEY,
      Authorization: 'Bearer ' + (token || KEY),
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw new Error(method + ' ' + r.status + ' ' + (await r.text()).slice(0, 200));
  return r.status === 204 ? null : r.json();
}

const fields = (e: Ev) => {
  const d = new Date(e.ts);
  const p = (n: number) => String(n).padStart(2, '0');
  const start = d.getHours() * 60 + d.getMinutes();
  return {
    plan_date: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`,
    title: e.title,
    start_min: start,
    end_min: Math.min(1440, start + 60),
  };
};

async function sync(evs: Ev[]): Promise<void> {
  const acc = readJson('sgu.json');
  if (!acc?.email || !acc?.password) return;
  const sent: Sent = readJson('sgu-map.json') || {};
  const now = Date.now();
  const added = evs.filter((e) => !sent[e.id] && e.ts > now);
  const changed = evs.filter((e) => sent[e.id] && (sent[e.id].ts !== e.ts || sent[e.id].title !== e.title));
  const alive = new Set(evs.map((e) => e.id));
  const gone = Object.keys(sent).filter((id) => !alive.has(id));
  if (!added.length && !changed.length && !gone.length) return;

  const s = await call('/auth/v1/token?grant_type=password', 'POST', {
    email: acc.email,
    password: acc.password,
  });
  const token: string = s.access_token;
  const keep = () => fs.writeFileSync(file('sgu-map.json'), JSON.stringify(sent));
  const insert = async (e: Ev) => {
    const body = { ...fields(e), user_id: s.user.id, color: '#FFAE63', priority: 'normal' };
    const [row] = await call('/rest/v1/daily_plans', 'POST', body, token);
    sent[e.id] = { row: row.id, ts: e.ts, title: e.title };
    keep();
  };

  for (const e of added) await insert(e);
  for (const e of changed) {
    const old = sent[e.id];
    // việc lặp đã qua giờ rồi nhảy sang kỳ sau: giữ dòng cũ làm lịch sử, tạo dòng mới
    if (e.repeat && old.ts <= now && e.ts > now) await insert(e);
    else {
      const body = { ...fields(e), push_notified: false, push_alarm_notified: false };
      await call('/rest/v1/daily_plans?id=eq.' + old.row, 'PATCH', body, token);
      sent[e.id] = { row: old.row, ts: e.ts, title: e.title };
      keep();
    }
  }
  for (const id of gone) {
    // chỉ xóa bên app khi việc chưa tới giờ; việc đã qua thì để lại
    if (sent[id].ts > now)
      await call('/rest/v1/daily_plans?id=eq.' + sent[id].row, 'DELETE', undefined, token);
    delete sent[id];
    keep();
  }
}

let latest: Ev[] | null = null;
let chain: Promise<void> = Promise.resolve();
let retry: NodeJS.Timeout | null = null;

// Xếp hàng để hai lần lưu liền nhau không tạo trùng; mất mạng thì 1 phút sau thử lại
export function syncCalendar(evs: Ev[]): Promise<void> {
  latest = evs;
  if (retry) clearTimeout(retry);
  retry = null;
  chain = chain
    .then(() => sync(latest!))
    .catch((err) => {
      console.error('[SGU]', err.message);
      retry ??= setTimeout(() => syncCalendar(latest!), 60000);
    });
  return chain;
}
