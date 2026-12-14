/* Đổi nhân vật bằng câu nói */
import { late } from '../core/late';
import { CH, HAIRS, MEC, costume } from '../character/sprites';
import { cur, hooks, resetPose, setPet } from '../character/render';
import { drawAva } from '../themes/engine';
import { ls } from '../core/util';
import { addSay, setChips } from '../agent/panel';
/* ---- đổi nhân vật bằng câu nói: "đổi ava", "đổi sang mochi", "danh sách ava", "về zune" ---- */
export const nz = (s) =>
  String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
late.nz = nz;
const chKeys = (k) => [k, CH[k].name, ...(CH[k].alias || []), ...(CH[k].al || [])].map(nz).filter(Boolean);
/* ---- kiểu đầu của Zune: "đổi đầu", "đổi tóc búi", "đầu trọc", "danh sách đầu" ---- */
const hairKeys = Object.keys(HAIRS);
const hairOf = (t) =>
  hairKeys.find((k) =>
    [k, HAIRS[k].name, ...HAIRS[k].al]
      .map(nz)
      .filter(Boolean)
      .includes(t.replace(/^(?:kieu\s+)?(?:dau|toc)\s+/, '')),
  );
export function setHair(k) {
  if (!CH[cur].gen) setPet('me');
  costume.hair = k;
  ls.set('clippy-hair', k);
  Object.keys(MEC).forEach((m) => delete MEC[m]);
  resetPose();
  hooks.paint();
  drawAva();
}
export function headCmd(q) {
  if (
    /^(?:danh sach|liet ke|xem|cac)\s+(?:kieu\s+)?(?:dau|toc)$|^(?:kieu\s+)?(?:dau|toc)\s+(?:nao|gi)$/.test(q)
  ) {
    addSay(
      'Kiểu đầu của Zune: ' +
        hairKeys.map((k) => HAIRS[k].name + (k === costume.hair ? ' (đang dùng)' : '')).join(', ') +
        '. Nói “đổi đầu” và tên kiểu, ví dụ “đổi tóc búi”.',
    );
    setChips(hairKeys.filter((k) => k !== costume.hair).map((k) => 'Đổi đầu ' + HAIRS[k].name.toLowerCase()));
    return true;
  }
  const m = q.match(
    /^(?:(?:hay|lam on|nho|cho)\s+)*(?:(doi|chuyen|thay|dung|cho)\s+(?:sang\s+|qua\s+|thanh\s+)?)?(?:kieu\s+)?(dau|toc)\s*(.*)$/,
  );
  if (!m) return false;
  const rest = m[3].replace(/(?:\s+(?:di|nhe|nha|giup|voi|nao|khac))+$/, '').trim(),
    more = /(?:^|\s)khac$/.test(m[3]);
  const named = rest ? hairOf(rest) || hairOf(m[2] + ' ' + rest) : null;
  if (!m[1] && !named)
    return false; /* không có động từ thì chỉ nhận khi gọi đúng tên kiểu, ví dụ “đầu trọc” */
  if (named) {
    if (named === costume.hair && CH[cur].gen)
      addSay('Mình đang để ' + HAIRS[named].name.toLowerCase() + ' rồi.');
    else {
      setHair(named);
      addSay('Đổi sang ' + HAIRS[named].name.toLowerCase() + ' nhé.');
    }
  } else if (!rest || more) {
    const nx = hairKeys[(hairKeys.indexOf(costume.hair) + 1) % hairKeys.length];
    setHair(nx);
    addSay('Đổi sang ' + HAIRS[nx].name.toLowerCase() + ' nhé.');
  } else {
    addSay('Mình chưa có kiểu đầu đó. Hiện có: ' + hairKeys.map((k) => HAIRS[k].name).join(', ') + '.');
    return true;
  }
  setChips(['Đổi đầu khác', 'Danh sách đầu']);
  return true;
}
/* AI gọi: đổi nhân vật theo tên, trả về ok=false kèm danh sách tên nếu không có */
export function switchChar(name) {
  const t = nz(name),
    hit = Object.keys(CH)
      .slice()
      .reverse()
      .find((k) => chKeys(k).includes(t));
  const all = Object.keys(CH).map((k) => CH[k].name);
  if (!hit) return { ok: false, name: '', all };
  if (hit !== cur) setPet(hit, 1);
  return { ok: true, name: CH[hit].name, all };
}
export function avaCmd(v) {
  const q = nz(v),
    ks = Object.keys(CH),
    AV = '(?:ava|avatar|nhan vat|skin)';
  if (headCmd(q)) return true;
  const to = (k) => {
    if (k === cur) {
      addSay('Mình đang là ' + CH[k].name + ' rồi.');
      return true;
    }
    setPet(k, 1);
    setChips(['Đổi ava khác', 'Danh sách ava']);
    return true;
  };
  if (
    new RegExp(
      '^(?:(?:hay|lam on|nho)\\s+)*(?:doi|chuyen|thay)\\s+' +
        AV +
        '(?:\\s+(?:khac|di|nhe|nha|tiep|ke|moi))*$|^' +
        AV +
        '\\s+(?:khac|tiep|ke|moi)$',
    ).test(q)
  )
    return to(ks[(ks.indexOf(cur) + 1) % ks.length]);
  if (
    new RegExp(
      '(?:danh sach|liet ke|xem|cac|nhung)\\s+' +
        AV +
        '|^' +
        AV +
        '(?:\\s+(?:nao|gi|co|hien co))?$|' +
        AV +
        '\\s+(?:nao|gi)$',
    ).test(q)
  ) {
    addSay(
      'Nhân vật hiện có: ' +
        ks.map((k) => CH[k].name + (k === cur ? ' (đang dùng)' : '')).join(', ') +
        '. Nói “đổi sang” và tên nhân vật để đổi.',
    );
    setChips(ks.filter((k) => k !== cur).map((k) => 'Đổi sang ' + CH[k].name));
    return true;
  }
  const r = q.replace(/^(?:(?:hay|lam on|nho|cho|oi|nay|e)\s+)+/, ''),
    c = r.match(
      /^(?:doi|chuyen|thay|dung|goi|bat|cho|ve|tro ve|quay ve)\s+(?:sang|qua|thanh|ra|vao)?\s*(.*)$/,
    ),
    pre = r.match(new RegExp('^' + AV + '\\s+(.*)$'));
  let t = c ? c[1] : pre ? pre[1] : null;
  if (t == null) return false;
  t = t
    .replace(new RegExp('^' + AV + '\\s+'), '')
    .replace(/^(?:con|ban|be)\s+/, '')
    .replace(/(?:\s+(?:ra|di|nhe|nha|giup|voi|nao))+$/, '')
    .trim();
  const hit = ks
    .slice()
    .reverse()
    .find((k) => chKeys(k).includes(t));
  if (hit) return to(hit);
  if (new RegExp('(?:^|\\s)' + AV + '(?:\\s|$)').test(q)) {
    addSay('Mình chưa có nhân vật tên đó. Hiện có: ' + ks.map((k) => CH[k].name).join(', ') + '.');
    return true;
  }
  return false;
}
late.avaCmd = avaCmd;
