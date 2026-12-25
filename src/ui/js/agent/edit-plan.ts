/* Sửa hoặc xóa MỘT việc đã thêm trong kế hoạch ngày của SGU Workspace (bảng daily_plans). Luôn hỏi lại trước khi ghi.
   Môn học, lịch thi, bài tập là dữ liệu của trường: không sửa ở đây. Việc lặp lại chỉ đổi đúng lần được chọn. */
import { gag } from '../pet/gag';
import { late } from '../core/late';
import { addAsk, addChoice, addStep } from './panel';
import { sguRead } from './sgu';
import { dm, fold, iso, parseWhen, wd } from './vi';
import { clashes, parsePlan } from './add-plan';
import { hhmm } from './plan-find';

type Act = 'del' | 'time' | 'name' | 'date';
const label = (p: any, withDate: boolean) =>
  (withDate ? wd(p.plan_date) + ' ' + dm(p.plan_date) + ', ' : '') +
  hhmm(p.start_min) +
  ' – ' +
  hhmm(p.end_min) +
  '  ' +
  p.title;

const LEAD = '(?:(?:toi|minh|can|muon|giup|hay|nho|cho|xin)\\s+){0,3}';
const VERB = '(?:chinh sua|chinh|sua|doi lai|doi|xoa|huy|cap nhat|thay doi|doi|hoan|chuyen)';
/* các cụm tự nó đã là sửa việc, không cần nhắc "lịch/việc/ngày" */
const STRONG = '(?:doi (?:gio|ten|ngay|lich)|chinh (?:gio|ten)|sua (?:gio|ten)|xoa (?:viec|lich))';

/* câu mở đầu bằng "sửa", "chỉnh sửa", "đổi", "xóa", "hủy"... và nhắc tới lịch/việc/ngày (có dấu hay không dấu) */
export function isEditPlan(q: string) {
  const f = fold(q).trim();
  if (
    /da hoc|ghi chu|ghi nho|nhac nho|lenh|bao thuc|mat khau|nhan vat|avatar|giao dien|chu de|mau phim/.test(f)
  )
    return false;
  if (new RegExp('^' + LEAD + STRONG + '(?![a-z])').test(f)) return true;
  if (!new RegExp('^' + LEAD + VERB + '(?![a-z])').test(f)) return false;
  return /(?<![a-z])(lich|viec|ke hoach|buoi|cuoc hen|su kien|ngay|hom nay|mai|kia|thu\s*[2-7]|thu (?:hai|ba|tu|nam|sau|bay)|t[2-7]|chu nhat|cn|cuoi tuan)(?![a-z0-9])|\d{1,2}[/-]\d{1,2}/.test(
    f,
  );
}

const STOP = new Set(
  'toi minh can muon giup hay nho cho xin chinh sua doi lai xoa huy hoan chuyen tat ca toan bo het cac nhung cap nhat thay gio ten lich viec ke hoach buoi cuoc hen su kien ngay nay va voi nhe cai cua vao luc thanh sang qua'.split(
    ' ',
  ),
);

/* câu trả lời gõ tay cho "muốn làm gì với việc này" */
function actOf(t: string): Act | undefined {
  const f = fold(t);
  if (/(?<![a-z])(xoa|huy)(?![a-z])/.test(f)) return 'del';
  if (/(?<![a-z])gio(?![a-z])/.test(f)) return 'time';
  if (/(?<![a-z])ten(?![a-z])/.test(f)) return 'name';
  if (/(?<![a-z])(ngay|lich|sang)(?![a-z])/.test(f)) return 'date';
  return undefined;
}

export async function editPlan(raw: string) {
  const f = ' ' + fold(raw) + ' ';
  let n = f;
  const take = (re: RegExp) => {
    const m = n.match(re);
    if (m) n = n.replace(m[0], ' ');
    return m;
  };
  const move = n.match(/(?<![a-z])(?:sang|qua) (?=(?:ngay|mai|kia|mot|thu|t[2-7]|cn|chu nhat|tuan|cuoi|\d))/);
  const target = move ? n.slice(move.index! + move[0].length) : '';
  if (move) n = n.slice(0, move.index) + ' ';
  const w = parseWhen(take);
  if (w.bad) return late.say('Ngày bạn nói không có trên lịch, bạn xem lại nhé.');
  const today = iso(new Date());
  const day =
    !w.week && (w.lab !== 'hôm nay' || /(?<![a-z])(hom nay|nay)(?![a-z])/.test(f)) ? iso(w.d) : null;
  const words = n
    .replace(/[^a-z0-9 ]/g, ' ')
    .split(/\s+/)
    .filter((x) => x && !STOP.has(x));
  let act: Act | undefined = /(?<![a-z])(xoa|huy)(?![a-z])/.test(f) ? 'del' : undefined;
  if (!act && /(?<![a-z])gio(?![a-z])/.test(f)) act = 'time';
  else if (!act && /(?<![a-z])ten(?![a-z])/.test(f)) act = 'name';
  else if (
    !act &&
    /doi (?:ngay|lich|sang|qua)|(?<![a-z])(?:doi|hoan|chuyen)(?![a-z]).*(?<![a-z])(?:sang|qua)(?![a-z])/.test(
      f,
    )
  )
    act = 'date';

  if (!day && !words.length)
    return late.say(
      'Bạn muốn sửa việc ngày nào? Ví dụ: “sửa thứ 3”, “xóa việc đi chơi” hoặc “đổi giờ họp nhóm”.',
    );
  if (day && day < today) return late.say('Ngày đó đã qua rồi nên mình không sửa hay xóa được.');

  const st = addStep('Tìm việc cần sửa');
  const to = new Date();
  to.setDate(to.getDate() + 90);
  const r = await sguRead(
    'query',
    day
      ? { table: 'daily_plans', filters: { plan_date: day }, order: 'start_min' }
      : { table: 'daily_plans', between: { plan_date: [today, iso(to)] }, order: 'plan_date', limit: 300 },
  );
  if (!Array.isArray(r)) {
    st.fail(r?.error || 'không đọc được');
    return late.say('Mình chưa đọc được kế hoạch ngày: ' + (r?.error || 'thử lại sau nhé.'));
  }
  const match = (p: any) => {
    const t = fold(String(p.title));
    return words.every((x) => new RegExp('(?<![a-z0-9])' + x).test(t));
  };
  let list = r.filter((p: any) => !words.length || match(p));
  if (!list.length && day) list = r; // đã nói ngày mà tên không khớp: cho chọn trong ngày đó
  list = list.sort(
    (a: any, b: any) => String(a.plan_date).localeCompare(String(b.plan_date)) || a.start_min - b.start_min,
  );
  if (!list.length) {
    st.done('Không thấy');
    return late.say(
      day
        ? 'Ngày ' +
            dm(day) +
            ' bạn chưa thêm việc nào để sửa. Môn học và lịch thi là của trường nên mình không sửa được.'
        : 'Mình không thấy việc nào tên “' + words.join(' ') + '” trong 3 tháng tới.',
    );
  }
  st.done(list.length + ' việc');

  const none = () => gag('nope');
  const all = /(?<![a-z])(?:tat ca|toan bo|het|cac viec|nhung viec)(?![a-z])/.test(f);
  if (act === 'del' && all && list.length > 1) {
    const lines = list.map((p: any) => label(p, !day)).join('\n');
    if (!(await addAsk('Xóa ' + list.length + ' việc khỏi SGU Workspace?\n' + lines, 'Xóa hết', 'Thôi')))
      return none();
    const s2 = addStep('Ghi vào SGU Workspace');
    let failed = 0;
    for (const p of list) if ((await sguRead('delete_plan', { id: p.id }))?.error) failed++;
    window.dispatchEvent(new Event('clippy-plans-changed'));
    if (failed) s2.fail(failed + ' việc lỗi');
    else s2.done('Đã xóa');
    return late.say('Đã xóa ' + (list.length - failed) + '/' + list.length + ' việc.');
  }
  let plan = list[0];
  if (list.length > 1) {
    const shown = list.slice(0, 8);
    const names = new Map<string, any>();
    for (const p of shown) {
      let k = label(p, !day);
      while (names.has(k)) k += ' ';
      names.set(k, p);
    }
    const a = await addChoice(
      'Bạn muốn ' +
        (act === 'del' ? 'xóa' : 'sửa') +
        ' việc nào?' +
        (list.length > shown.length ? ' (hiện ' + shown.length + '/' + list.length + ' việc)' : ''),
      [...names.keys(), 'Thôi'],
    );
    if (a == null || a === 'Thôi') return none();
    plan = names.get(String(a));
    if (!plan) return none();
  }
  if (!plan.id) return late.say('Mình chưa đọc được mã của việc này nên chưa sửa được.');

  const head =
    '“' +
    plan.title +
    '” (' +
    wd(plan.plan_date) +
    ' ' +
    dm(plan.plan_date) +
    ', ' +
    hhmm(plan.start_min) +
    ' – ' +
    hhmm(plan.end_min) +
    ')';
  if (!act) {
    const a = await addChoice('Sửa việc ' + head + ':', [
      'Đổi giờ',
      'Đổi ngày',
      'Đổi tên',
      'Xóa việc',
      'Thôi',
    ]);
    act = a == null ? undefined : actOf(String(a));
    if (!act) return none();
  }
  const series = plan.series_id ? '\n(Việc lặp lại: chỉ đổi lần này)' : '';
  const write = async (op: 'update_plan' | 'delete_plan', patch: object, done: string) => {
    const s2 = addStep('Ghi vào SGU Workspace');
    const res = await sguRead(op, { id: plan.id, ...patch });
    if (res?.error) {
      s2.fail(res.error);
      return late.say('Mình chưa ' + (op === 'delete_plan' ? 'xóa' : 'sửa') + ' được: ' + res.error);
    }
    window.dispatchEvent(new Event('clippy-plans-changed'));
    s2.done(op === 'delete_plan' ? 'Đã xóa' : 'Đã sửa');
    return late.say(done);
  };

  if (act === 'del') {
    if (!(await addAsk('Xóa khỏi SGU Workspace?\n' + label(plan, true) + series, 'Xóa', 'Thôi')))
      return none();
    return write('delete_plan', {}, 'Đã xóa “' + plan.title + '”.');
  }

  let patch: { title?: string; date?: string; start_min?: number; end_min?: number } = {};
  let change = '';
  let at = { date: plan.plan_date as string, from: plan.start_min as number, to: plan.end_min as number };
  if (act === 'name') {
    const a = await addChoice('Tên mới của ' + head + '?', ['Thôi']);
    const t = a == null ? '' : String(a).trim().slice(0, 120);
    if (!t || t === 'Thôi') return none();
    patch = { title: t };
    change = 'Tên: ' + plan.title + ' → ' + t;
  } else if (act === 'time') {
    const dur = plan.end_min - plan.start_min;
    const a = await addChoice(
      'Giờ mới của ' + head + '? Ví dụ 9h-10h30, hoặc chỉ 9h để giữ nguyên thời lượng.',
      ['Thôi'],
    );
    if (a == null || a === 'Thôi') return none();
    const t = parsePlan(dm(plan.plan_date) + ' viec ' + String(a));
    if (t.start_min == null) return late.say('Mình chưa đọc được giờ đó. Bạn nói kiểu 9h-10h30 hoặc 9h nhé.');
    const end = t.end_min ?? Math.min(t.start_min + dur, 1440);
    if (end <= t.start_min) return late.say('Giờ bắt đầu phải trước giờ kết thúc, trong cùng một ngày.');
    patch = { start_min: t.start_min, end_min: end };
    at = { ...at, from: t.start_min, to: end };
    change =
      'Giờ: ' +
      hhmm(plan.start_min) +
      ' – ' +
      hhmm(plan.end_min) +
      ' → ' +
      hhmm(t.start_min) +
      ' – ' +
      hhmm(end);
  } else {
    const a =
      target.trim() ||
      (await addChoice('Chuyển ' + head + ' sang ngày nào? Ví dụ mai, thứ 5, 25/12.', ['Thôi']));
    if (a == null || a === 'Thôi') return none();
    const q2 = ' ' + fold(String(a)) + ' ';
    const w2 = parseWhen((re) => q2.match(re));
    if (w2.bad) return late.say('Ngày đó không có trên lịch, bạn xem lại nhé.');
    if (w2.lab === 'hôm nay' && !/(?<![a-z])(hom nay|nay)(?![a-z])/.test(q2))
      return late.say('Mình chưa đọc được ngày đó. Bạn nói kiểu “mai”, “thứ 5” hoặc “25/12” nhé.');
    const nd = iso(w2.d);
    if (nd < today) return late.say('Ngày đó đã qua rồi nên mình không chuyển sang được.');
    if (nd === plan.plan_date) return late.say('Việc này đã ở ngày đó rồi.');
    patch = { date: nd };
    at = { ...at, date: nd };
    change = 'Ngày: ' + wd(plan.plan_date) + ' ' + dm(plan.plan_date) + ' → ' + wd(nd) + ' ' + dm(nd);
  }

  let warn = '';
  if (act !== 'name') {
    const c = await clashes(at.date, at.from, at.to, plan.id);
    warn = c.found.length
      ? '\n\n⚠ Trùng lịch với:\n' + c.found.join('\n')
      : c.failed
        ? '\n\n(Chưa kiểm tra được trùng lịch)'
        : '';
  }
  const yes = warn.startsWith('\n\n⚠') ? 'Vẫn sửa' : 'Sửa';
  if (!(await addAsk('Sửa trong SGU Workspace?\n' + plan.title + '\n' + change + series + warn, yes, 'Thôi')))
    return none();
  return write('update_plan', patch, 'Đã sửa “' + plan.title + '”.');
}
