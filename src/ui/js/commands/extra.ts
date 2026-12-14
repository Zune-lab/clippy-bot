/* Lệnh nhanh: /lệnh, hẹn giờ, pomodoro, ghi chú, tính toán, mở web/ứng dụng. Chạy cả khi không có AI.
   extraCmd(câu) trả về true nếu đã xử lý. */
import { $, el, ls } from '../core/util';
import { pet } from '../core/state';
import { late } from '../core/late';
import { calc } from './calc';
import { parse, repOf } from '../calendar/parser';
import { addCard } from '../agent/panel';
import { addEv, listFrom, report } from '../agent/core';
const SLASH = {
  '/help': ['xem các lệnh', ''],
  '/lich': ['xem lịch', 'lịch'],
  '/nhac': ['tạo nhắc việc', ''],
  '/hengio': ['hẹn giờ theo phút', 'hẹn giờ'],
  '/pomodoro': ['25 phút học, 5 phút nghỉ', 'pomodoro'],
  '/dung': ['dừng hẹn giờ', 'dừng hẹn giờ'],
  '/ghichu': ['ghi chú nhanh', 'ghi chú'],
  '/tinh': ['máy tính', 'tính'],
  '/mo': ['mở web hoặc ứng dụng', 'mở'],
  '/tim': ['tìm trên Google', 'tìm'],
};
const OPEN_NAMES = {
  youtube: 'youtube',
  yt: 'youtube',
  google: 'google',
  gmail: 'gmail',
  mail: 'gmail',
  facebook: 'facebook',
  fb: 'facebook',
  github: 'github',
  drive: 'drive',
  notepad: 'notepad',
  'máy tính': 'calc',
  calculator: 'calc',
  calc: 'calc',
  paint: 'paint',
  explorer: 'explorer',
  'thư mục': 'explorer',
};
let timer = null; /* {id, end, label} */

function startTimer(min, label, then?) {
  if (timer) clearTimeout(timer.id);
  timer = {
    end: Date.now() + min * 6e4,
    label,
    id: setTimeout(() => {
      timer = null;
      pet.cheerUntil = Date.now() + 4000;
      late.say('Hết giờ: ' + label + '!', 15000);
      if (then) then();
    }, min * 6e4),
  };
}

const SITE_LABELS = {
  youtube: 'YouTube',
  google: 'Google',
  gmail: 'Gmail',
  facebook: 'Facebook',
  github: 'GitHub',
  drive: 'Drive',
  notepad: 'Notepad',
  calc: 'máy tính',
  paint: 'Paint',
  explorer: 'thư mục',
};

const sendOpen = (what, reply = 'Đang mở ' + SITE_LABELS[what] + '.') => {
  if (!document.body.classList.contains('electron'))
    return late.say('Bản xem trong trình duyệt không mở được, hãy dùng app nhé.');
  window.dispatchEvent(new CustomEvent('clippy-open', { detail: what }));
  return late.say(reply);
};

/* Mở trang tìm kiếm và nói rõ đang tìm gì, ở đâu.
   Trên YouTube, "video của", "clip về"... là chữ thừa nên bỏ khỏi từ khóa. */
const sendSearch = (site, words) => {
  let kw = words.trim();
  if (site === 'youtube') kw = kw.replace(/^(?:(?:các|những)\s+)?(?:video|clip)\s+(?:của|về)\s+/iu, '');
  return sendOpen('search:' + site + ':' + kw, 'Đang tìm “' + kw + '” trên ' + SITE_LABELS[site] + '.');
};

export function extraCmd(v) {
  let s = String(v).normalize('NFC').trim(),
    m;
  if (s[0] === '/') {
    const [cmd0, ...rest] = s.split(/\s+/),
      c = cmd0.toLowerCase(),
      arg = rest.join(' ');
    if (c === '/help' || !SLASH[c]) {
      late.say(
        Object.keys(SLASH)
          .map((k) => k + ': ' + SLASH[k][0])
          .join('\n'),
        12000,
      );
      return true;
    }
    if (c === '/nhac') {
      if (!arg) {
        late.say('Ví dụ: /nhac 30 phút nữa uống nước');
        return true;
      }
      const r = parse(arg);
      if (!r) {
        late.say('Mình chưa thấy thời gian. Ví dụ: /nhac mai 8h họp');
        return true;
      }
      const e = addEv({
        title: r.title,
        ts: r.ts,
        repeat: repOf(arg.toLowerCase()),
        remind: r.relative ? 0 : undefined,
      });
      addCard(e);
      report(e, r);
      return true;
    }
    s = (SLASH[c][1] + ' ' + arg).trim();
    if (c === '/lich') {
      const L = listFrom(arg.toLowerCase());
      L.items.slice(0, 5).forEach(addCard);
      late.say(
        L.items.length
          ? 'Bạn có ' + L.items.length + ' việc ' + L.lab + '.'
          : 'Bạn chưa có việc nào ' + L.lab + '.',
      );
      return true;
    }
  }
  const q = s.toLowerCase();

  if ((m = q.match(/^(?:hẹn giờ|đếm ngược|timer)(?:\s+(\d{1,3})\s*(phút|p|giây|s|tiếng|giờ)?)?$/u))) {
    if (!m[1] || !+m[1]) {
      late.say('Hẹn bao lâu? Ví dụ: hẹn giờ 10 phút');
      return true;
    }
    const unit = m[2] || 'phút',
      min = /^(giây|s)$/.test(unit) ? m[1] / 60 : /^(tiếng|giờ)$/.test(unit) ? m[1] * 60 : +m[1];
    startTimer(min, m[1] + ' ' + unit);
    late.say('Bắt đầu đếm ' + m[1] + ' ' + unit + '.');
    return true;
  }
  if (/^(?:bắt đầu\s+)?pomodoro$/u.test(q)) {
    startTimer(25, '25 phút tập trung', () => startTimer(5, '5 phút nghỉ'));
    late.say('Pomodoro: tập trung 25 phút, xong mình cho nghỉ 5 phút.');
    return true;
  }
  if (/^(?:dừng|tắt|hủy|huỷ)\s+(?:hẹn giờ|đếm ngược|timer|pomodoro)$/u.test(q)) {
    if (timer) clearTimeout(timer.id);
    late.say(timer ? 'Đã dừng hẹn giờ.' : 'Đang không hẹn giờ nào.');
    timer = null;
    return true;
  }
  if (/^(?:còn bao lâu|còn mấy phút)\??$/u.test(q) && timer) {
    const left = Math.ceil((timer.end - Date.now()) / 1000);
    late.say('Còn ' + Math.floor(left / 60) + ' phút ' + (left % 60) + ' giây (' + timer.label + ').');
    return true;
  }

  const notes = ls.get('clippy-notes', []);
  if (/^(?:xem\s+)?ghi chú$/u.test(q)) {
    late.say(
      notes.length
        ? notes.map((n, i) => i + 1 + '. ' + n).join('\n')
        : 'Chưa có ghi chú nào. Ví dụ: ghi chú mua pin',
      12000,
    );
    return true;
  }
  if ((m = q.match(/^xóa ghi chú(?:\s+(\d+|hết))?$|^xoá ghi chú(?:\s+(\d+|hết))?$/u))) {
    const a = m[1] || m[2];
    if (a === 'hết') {
      ls.set('clippy-notes', []);
      late.say('Đã xóa hết ghi chú.');
    } else if (notes[a - 1]) {
      notes.splice(a - 1, 1);
      ls.set('clippy-notes', notes);
      late.say('Đã xóa ghi chú ' + a + '.');
    } else late.say('Xóa ghi chú số mấy? Ví dụ: xóa ghi chú 1, hoặc xóa ghi chú hết');
    return true;
  }
  if ((m = s.match(/^ghi chú\s*:?\s+([\s\S]+)$/iu))) {
    notes.push(m[1].slice(0, 200));
    ls.set('clippy-notes', notes.slice(-50));
    late.say('Đã ghi: ' + m[1].slice(0, 200));
    return true;
  }

  if ((m = q.match(/^(?:tính\s+)?([\d\s.,+\-*/x×÷:()]+?)\s*(?:=\s*\??|bằng (?:mấy|bao nhiêu)\??)?$/u))) {
    /* không có chữ "tính" thì phải có phép toán rõ ràng, để "8:30" hay "15/1" không bị coi là phép chia */
    if (/^tính\s/u.test(q) || /\d\s*[+*×]\s*\d|=|bằng/u.test(q)) {
      const r = calc(m[1]);
      if (r !== null) {
        late.say(m[1].trim() + ' = ' + r);
        return true;
      }
    }
  }

  if ((m = q.match(/^(?:mở|vào)\s+(.+)$/u)) && Object.prototype.hasOwnProperty.call(OPEN_NAMES, m[1])) {
    sendOpen(OPEN_NAMES[m[1]]);
    return true;
  }
  if ((m = s.match(/^(?:tìm|search)\s+([\s\S]+?)\s+trên\s+(google|youtube)$/iu))) {
    sendSearch(m[2].toLowerCase(), m[1]);
    return true;
  }
  if ((m = s.match(/^(?:tìm|search)\s+(?:google\s+)?([\s\S]+)$/iu)) && v.trim()[0] === '/') {
    sendSearch('google', m[1]);
    return true;
  }
  return false;
}
late.extraCmd = extraCmd;

/* gõ "/" thì hiện gợi ý lệnh */
if (typeof document !== 'undefined' && document.getElementById) {
  const input = document.getElementById('in') as HTMLInputElement | null;
  if (input)
    input.addEventListener('input', () => {
      const t = input.value.toLowerCase(),
        box = $('sug');
      if (t[0] !== '/') return;
      box.innerHTML = '';
      Object.keys(SLASH)
        .filter((k) => k.startsWith(t))
        .slice(0, 6)
        .forEach((k) => {
          const b = el('button', '', k);
          b.type = 'button';
          b.title = SLASH[k][0];
          b.onclick = () => {
            input.value = k + ' ';
            input.focus();
          };
          box.append(b);
        });
    });
}
