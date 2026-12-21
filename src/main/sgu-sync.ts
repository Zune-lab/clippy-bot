import { randomUUID } from 'node:crypto';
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

// Thêm việc vào kế hoạch ngày
export async function sguAddPlan(
  rows: {
    plan_date: string;
    title: string;
    start_min: number;
    end_min: number;
    priority: string;
    color: string;
  }[],
  series = false,
): Promise<void> {
  const s = await login();
  if (!s) throw new Error('Chưa có tài khoản SGU: điền vào sgu.json (menu khay → Điền tài khoản SGU)');
  const series_id = series ? randomUUID() : undefined; // cần cột series_id (supabase/planner_repeat_setup.sql của app lịch)
  const body = rows.map((r) => ({ ...r, user_id: s.user, ...(series_id ? { series_id } : {}) }));
  await call('/rest/v1/daily_plans', 'POST', body, s.token);
}

// Sửa / xóa ĐÚNG MỘT việc của chính tài khoản đang đăng nhập (lọc cả id lẫn user_id); trả về số dòng bị đổi để người gọi kiểm tra
const rowPath = (id: string, user: string) =>
  '/rest/v1/daily_plans?id=eq.' + encodeURIComponent(id) + '&user_id=eq.' + encodeURIComponent(user);

export async function sguUpdatePlan(id: string, patch: Record<string, unknown>): Promise<number> {
  const s = await login();
  if (!s) throw new Error('Chưa có tài khoản SGU: điền vào sgu.json (menu khay → Điền tài khoản SGU)');
  const rows = await call(rowPath(id, s.user), 'PATCH', patch, s.token);
  return Array.isArray(rows) ? rows.length : 0;
}

export async function sguDeletePlan(id: string): Promise<number> {
  const s = await login();
  if (!s) throw new Error('Chưa có tài khoản SGU: điền vào sgu.json (menu khay → Điền tài khoản SGU)');
  const rows = await call(rowPath(id, s.user), 'DELETE', undefined, s.token);
  return Array.isArray(rows) ? rows.length : 0;
}
