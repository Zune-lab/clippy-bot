/* Khung chat: các bước, thẻ, nút chọn, thanh trạng thái, mở/đóng */
import { $, el, hideEl, ls, showEl } from '../core/util';
import { A, B, chat, cmd, pet, store } from '../core/state';
import { late } from '../core/late';
import { CH } from '../character/sprites';
import { cur } from '../character/render';
import { drawAva } from '../themes/engine';
/* ---- agent panel: feed of steps and cards (not chat bubbles) ---- */
const push = (n) => {
  const L = $('log');
  L.append(n);
  while (L.children.length > 60) L.firstChild.remove();
  L.scrollTop = 1e6;
  return n;
};
export const addYou = (t) => push(el('div', 'you', t));
export const addSay = (t) => push(el('div', 'say', t));
export function addStep(l) {
  const d = el('div', 'step'),
    i = el('i'),
    s = el('span', '', l);
  d.append(i, s);
  push(d);
  return {
    done(t?) {
      d.classList.add('ok');
      if (t) s.textContent = t;
    },
    fail(t) {
      d.classList.add('bad');
      s.textContent = t;
    },
  };
}
export function addAsk(q, yes, no, typed?: (v: string) => void) {
  return new Promise((res) => {
    const d = el('div', 'ask'),
      r = el('div', 'row2'),
      y = el('button', 'b1', yes),
      n = el('button', '', no);
    y.type = n.type = 'button';
    r.append(y, n);
    d.append(el('div', 'say', q), r);
    push(d);
    const fin = (v) => {
      chat.choiceRes = null;
      d.classList.add('done');
      y.disabled = n.disabled = true;
      updSend();
      res(v);
    };
    y.onclick = () => fin(true);
    n.onclick = () => fin(false);
    // gõ thay vì bấm: "ok", "thôi"... được tính; câu khác là không đồng ý và được trả lại để xử lý
    chat.choiceRes = (s: string) => {
      addYou(s);
      const t = s.trim().toLowerCase();
      const ok = t === yes.toLowerCase() || /^(có|ok|oke|okay|ừ|ừm|đồng ý|được|yes|y|thêm)$/u.test(t);
      if (!ok && t !== no.toLowerCase() && !/^(không|ko|thôi|hủy|huỷ|no|n)$/u.test(t)) typed?.(s);
      fin(ok);
    };
    updSend();
  });
}
export function addChoice(q, opts) {
  return new Promise((res) => {
    const d = el('div', 'ask'),
      r = el('div', 'opts');
    d.append(el('div', 'say', q));
    const fin = (v) => {
      chat.choiceRes = null;
      $('in').placeholder = 'Bảo mình làm gì đó…';
      d.classList.add('done');
      d.querySelectorAll('button').forEach((b) => (b.disabled = true));
      if (v != null) addYou(v);
      updSend();
      res(v);
    };
    opts.forEach((o) => {
      const b = el('button', '', o);
      b.type = 'button';
      b.onclick = () => fin(o);
      r.append(b);
    });
    d.append(r);
    push(d);
    $('in').placeholder = 'Hoặc gõ câu trả lời…';
    chat.choiceRes = fin;
    updSend();
    $('in').focus();
  });
}
export function updSend() {
  const b = chat.busy && aiUp() && !chat.choiceRes;
  $('send').textContent = b ? 'Dừng' : 'Gửi';
  $('send').classList.toggle('stop', b);
}
export function setChips(a) {
  const c = $('sug');
  c.innerHTML = '';
  a.forEach((s) => {
    const b = el('button', '', s);
    b.type = 'button';
    b.onclick = () => late.go(s);
    c.append(b);
  });
}
export const setStatus = (t, w) => {
  $('st').textContent = t;
  cmd.classList.toggle('working', !!w);
};
export const online = () => navigator.onLine !== false;
export const aiUp = () => !!store.ai.key && online() && Date.now() >= chat.aiDown;
export const updBadge = () => {
  const b = $('mb'),
    on = aiUp();
  b.textContent = on
    ? late.prov() === 'gemini'
      ? 'Gemini'
      : 'Claude'
    : (store.ai.key ? (online() ? 'AI lỗi · tự học · ' : 'Offline · tự học · ') : 'Tự học · ') +
      store.learned.length;
  b.className = 'badge' + (on ? ' on' : '');
};
function seedLog() {
  if (store.ai.key) {
    addSay(
      'Mình đây. Cứ nói việc cần làm, mình tự lo: tạo cả loạt việc, dời lịch, tìm giờ rảnh, nhắc trước.',
    );
    setChips(['Tóm tắt tuần này', 'Mình nên ưu tiên gì', 'Mình muốn nhập thời khóa biểu']);
  } else {
    addSay(
      'Mình đây. Giao việc lịch cho mình, hoặc nói chuyện: câu nào mình chưa biết thì bạn dạy một lần, mình nhớ luôn.',
    );
    setChips(['Hôm nay có gì', 'Mình rảnh lúc nào', 'Bạn học được gì']);
  }
}
export function placeCmd() {
  const g = window.__gnd || 0,
    dw = $('desk').clientWidth,
    w = Math.min(380, dw - 16),
    cx = $('stage').offsetLeft + pet.x + A.offsetWidth / 2,
    l = Math.max(8, Math.min(cx - w / 2, dw - w - 8));
  cmd.style.left = l + 'px';
  cmd.style.bottom = g + A.offsetHeight + 20 + 'px';
  cmd.style.maxHeight = 'calc(100% - ' + (g + A.offsetHeight + 32) + 'px)';
  cmd.style.setProperty('--tx', Math.max(24, Math.min(cx - l, w - 24)) + 'px');
}
export function openCmd() {
  B.classList.remove('on');
  placeCmd();
  $('cn').textContent = CH[cur].name;
  updBadge();
  if (!$('log').children.length) seedLog();
  pet.tx = pet.x;
  pet.waveUntil = Date.now() + 1600;
  showEl(cmd);
  drawAva();
  $('in').focus();
}
export const closeCmd = () => hideEl(cmd);
$('cclose').onclick = closeCmd;
$('cclear').onclick = () => {
  if (chat.busy) return;
  $('log').innerHTML = '';
  store.hist = [];
  ls.set('clippy-hist', store.hist);
  seedLog();
};
