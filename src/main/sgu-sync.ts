// Phiên đăng nhập SGU Workspace và đọc dữ liệu (tên file giữ từ bản đồng bộ cũ). Bot chỉ ghi vào kế hoạch ngày (daily_plans) khi người dùng đồng ý:
// thêm (sguAddPlan), sửa một việc (sguUpdatePlan), xóa một việc (sguDeletePlan). Không ghi bảng nào khác.
// Tài khoản đọc từ <userData>/sgu.json: { "email": "...", "password": "..." }; lần chạy đầu mật khẩu được mã hóa lại.
import { app, safeStorage } from 'electron';
import * as fs from 'fs';
import * as path from 'path';

const URL_ = 'https://sbefenwjwqoloeyvelmq.supabase.co';
const KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNiZWZlbndqd3FvbG9leXZlbG1xIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA0MjI5NDgsImV4cCI6MjEwNTk5ODk0OH0.Fqo5APCtMm_1KIx34QGhcmp1KzMNMmiEh21S6diTOco'; // anon key công khai; quyền thật do RLS quyết định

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

export const status: { text: string; onChange?: () => void } = { text: 'SGU: chưa điền tài khoản' };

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

// Tạo sẵn sgu.json (email, mật khẩu để trống) để chỉ việc mở ra điền; trả về đường dẫn file
export function ensureAccountFile(): string {
  if (!fs.existsSync(file('sgu.json'))) writeJson('sgu.json', { email: '', password: '' });
  return file('sgu.json');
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
  const text = await r.text(); // ghi bằng RPC hoặc return=minimal thì thân rỗng
  return text ? JSON.parse(text) : null;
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
  try {
    const s = await login();
    if (!s)
      throw new Error(
        'Chưa có tài khoản SGU: điền email và mật khẩu vào sgu.json (menu khay → Điền tài khoản SGU)',
      );
    const r = await call(p, 'GET', undefined, s.token);
    status.text = 'SGU: đọc lúc ' + new Date().toLocaleTimeString('vi-VN');
    status.onChange?.();
    return r;
  } catch (err) {
    status.text = 'SGU: ' + (err as Error).message.slice(0, 60);
    status.onChange?.();
    throw err;
  }
}

async function authed() {
  const s = await login();
  if (!s) throw new Error('Chưa có tài khoản SGU: điền vào sgu.json (menu khay → Điền tài khoản SGU)');
  return s;
}

// Đọc kế hoạch ngày qua planner_plans() của app lịch: gồm cả các ngày "bung" ra từ việc lặp (bảng plan_series)
export async function sguPlans(range: object, query: string): Promise<any[]> {
  const s = await authed();
  return call('/rest/v1/rpc/planner_plans?' + query, 'POST', range, s.token);
}

type PlanRow = { title: string; start_min: number; end_min: number; priority: string; color: string };

// Thêm một việc đơn
export async function sguAddPlan(row: PlanRow & { plan_date: string }): Promise<void> {
  const s = await authed();
  await call('/rest/v1/daily_plans', 'POST', { ...row, user_id: s.user }, s.token);
}

// Thêm việc lặp: đúng 1 dòng plan_series, giống app lịch
export async function sguAddSeries(
  row: PlanRow & { start_date: string; end_date: string; repeat_rule: string; skip_dates: string[] },
): Promise<void> {
  const s = await authed();
  await call('/rest/v1/plan_series', 'POST', { ...row, user_id: s.user }, s.token);
}

// Sửa / xóa đúng một lần của việc (kể cả ngày bung ra từ chuỗi lặp); hàm trong database lo phần còn lại
export async function sguUpdatePlan(id: string, patch: Record<string, unknown>): Promise<void> {
  const s = await authed();
  await call('/rest/v1/rpc/planner_plan_update', 'POST', { p_id: id, p_patch: patch }, s.token);
}

export async function sguDeletePlan(id: string): Promise<void> {
  const s = await authed();
  await call('/rest/v1/rpc/planner_plan_delete', 'POST', { p_id: id }, s.token);
}
