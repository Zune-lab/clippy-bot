// Đồng bộ 2 chiều với Kế Hoạch Ngày (bảng daily_plans của SGU Workspace).
// Tài khoản đọc từ <userData>/sgu.json: { "email": "...", "password": "..." }; lần chạy đầu mật khẩu được mã hóa lại.
import { app, safeStorage } from 'electron';
import * as fs from 'fs';
import * as path from 'path';
import { merge, type Base, type Ev, type LocalOp, type Row, type Snap } from './sgu-merge';

const URL_ = 'https://sbefenwjwqoloeyvelmq.supabase.co';
const KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNiZWZlbndqd3FvbG9leXZlbG1xIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA0MjI5NDgsImV4cCI6MjEwNTk5ODk0OH0.Fqo5APCtMm_1KIx34QGhcmp1KzMNMmiEh21S6diTOco'; // anon key công khai; quyền thật do RLS quyết định
const EVERY = 20000; // bao lâu kéo thay đổi từ app một lần

const file = (name: string) => path.join(app.getPath('userData'), name);
const readJson = (name: string): any => {
  try {
    return JSON.parse(fs.readFileSync(file(name), 'utf8'));
  } catch (_) {
    return null;
  }
};
const writeJson = (name: string, v: unknown) => {
  fs.writeFileSync(file(name + '.tmp'), JSON.stringify(v));
  fs.renameSync(file(name + '.tmp'), file(name)); // ghi xong mới thay, tắt máy giữa chừng không hỏng file
};

export const status: { text: string; onChange?: () => void } = { text: 'SGU: chưa đăng nhập' };

function account(): { email: string; password: string } | null {
  const a = readJson('sgu.json');
  if (!a?.email) return null;
  if (a.password) {
    if (safeStorage.isEncryptionAvailable())
      writeJson('sgu.json', {
        email: a.email,
        secret: safeStorage.encryptString(a.password).toString('base64'),
      });
    return { email: a.email, password: a.password };
  }
  if (!a.secret) return null;
  return { email: a.email, password: safeStorage.decryptString(Buffer.from(a.secret, 'base64')) };
}

let session: { token: string; user: string; until: number } | null = null;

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
  if (r.status === 401) session = null; // hết phiên: lượt sau đăng nhập lại
  if (!r.ok) throw new Error(method + ' ' + r.status + ' ' + (await r.text()).slice(0, 200));
  return r.status === 204 ? null : r.json();
}

async function login() {
  if (session && session.until > Date.now()) return session;
  const acc = account();
  if (!acc) return null;
  const s = await call('/auth/v1/token?grant_type=password', 'POST', acc);
  return (session = {
    token: s.access_token,
    user: s.user.id,
    until: Date.now() + (s.expires_in - 60) * 1000,
  });
}

// Đọc 1 đường dẫn REST (chỉ GET) bằng phiên đăng nhập hiện có
export async function sguGet(p: string): Promise<any> {
  const s = await login();
  if (!s) throw new Error('Chưa có tài khoản SGU: tạo sgu.json trong thư mục dữ liệu của bot');
  return call(p, 'GET', undefined, s.token);
}

const fields = (s: Snap) => {
  const d = new Date(s.ts);
  const p = (n: number) => String(n).padStart(2, '0');
  const start = d.getHours() * 60 + d.getMinutes();
  return {
    plan_date: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`,
    title: s.title,
    start_min: start,
    end_min: Math.min(1440, start + s.dur),
  };
};

async function sync(evs: Ev[], send: (ops: LocalOp[]) => void): Promise<void> {
  const s = await login();
  if (!s) return;
  const map = readJson('sgu-map.json');
  // đổi tài khoản thì bỏ bảng ghép cũ; bảng của bản trước chưa có thời lượng thì coi là 60 phút
  const old: Base = map?.user === s.user ? map.base : map && !map.user ? map : {};
  for (const b of Object.values(old)) b.dur ||= 60;

  // lấy việc từ hôm qua trở đi, cộng thêm các dòng đang ghép (để biết dòng nào đã bị xóa thật)
  const since = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  const ids = Object.values(old).map((b) => b.row);
  const or = ids.length ? `or=(plan_date.gte.${since},id.in.(${ids.join(',')}))` : `plan_date=gte.${since}`;
  const rows: Row[] = await call(
    `/rest/v1/daily_plans?select=id,plan_date,title,start_min,end_min,is_done&${or}&order=plan_date&limit=1000`,
    'GET',
    undefined,
    s.token,
  );

  const { base, toLocal, toRemote } = merge(evs, rows, old, Date.now());
  const keep = () => writeJson('sgu-map.json', { user: s.user, base });
  // việc chưa đẩy được vẫn phải giữ bản ghép cũ
  for (const o of toRemote) if (old[o.id]) base[o.id] = old[o.id];
  keep();
  for (const o of toRemote) {
    if (o.op === 'insert') {
      const body = { ...fields(o.snap), user_id: s.user, color: '#FFAE63', priority: 'normal' };
      const [row] = await call('/rest/v1/daily_plans', 'POST', body, s.token);
      base[o.id] = { ...o.snap, row: row.id };
    } else if (o.op === 'update') {
      const body = { ...fields(o.snap), push_notified: false, push_alarm_notified: false };
      await call('/rest/v1/daily_plans?id=eq.' + o.row, 'PATCH', body, s.token);
      base[o.id] = { ...o.snap, row: o.row };
    } else {
      await call('/rest/v1/daily_plans?id=eq.' + o.row, 'DELETE', undefined, s.token);
      delete base[o.id];
    }
    keep();
  }
  if (toLocal.length) send(toLocal);
}

let latest: Ev[] | null = null;
let reply: (ops: LocalOp[]) => void = () => {};
let chain: Promise<void> = Promise.resolve();
let timer: NodeJS.Timeout | null = null;
let queued = false;

function run(): Promise<void> {
  if (queued) return chain; // đã có một lượt đang chờ, nó sẽ đọc bản mới nhất
  queued = true;
  if (timer) clearTimeout(timer);
  chain = chain.then(async () => {
    queued = false;
    const seen = latest!;
    try {
      // lịch bot đổi trong lúc đang gọi mạng thì bỏ kết quả cũ, lượt sau tính lại
      await sync(seen, (ops) => seen === latest && reply(ops));
      if (session) status.text = 'SGU: đồng bộ lúc ' + new Date().toLocaleTimeString('vi-VN');
    } catch (err) {
      status.text = 'SGU: lỗi đồng bộ, đang thử lại';
      console.error('[SGU]', (err as Error).message);
    }
    status.onChange?.();
    if (!queued) timer = setTimeout(run, EVERY);
  });
  return chain;
}

export function syncCalendar(evs: Ev[], send: (ops: LocalOp[]) => void): Promise<void> {
  latest = evs;
  reply = send;
  return run();
}
