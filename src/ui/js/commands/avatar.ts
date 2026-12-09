/* Đổi nhân vật bằng câu nói */
import { late } from '../core/late';
import { CH } from '../character/sprites';
import { cur, setPet } from '../character/render';
import { addSay, setChips } from '../agent/panel';
/* ---- đổi nhân vật bằng câu nói: "đổi ava", "đổi sang mochi", "danh sách ava", "về mình nhí" ---- */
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
export function avaCmd(v) {
  const q = nz(v),
    ks = Object.keys(CH),
    AV = '(?:ava|avatar|nhan vat|skin)';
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
