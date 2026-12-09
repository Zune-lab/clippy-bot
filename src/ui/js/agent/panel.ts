/* Khung chat: các bước, thẻ, nút chọn, thanh trạng thái, mở/đóng */
/* ---- agent panel: feed of steps and cards (not chat bubbles) ---- */
const push = (n) => {
  const L = $('log');
  L.append(n);
  while (L.children.length > 60) L.firstChild.remove();
  L.scrollTop = 1e6;
  return n;
};
const addYou = (t) => push(el('div', 'you', t));
const addSay = (t) => push(el('div', 'say', t));
function addStep(l) {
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
function addCard(e) {
  const d = el('div', 'ecard t' + tone(e.ts));
  d.append(el('div', 'tm', fmt(e.ts)), el('div', 'ti', e.title));
  if (e.repeat) d.append(el('div', 'rp', e.repeat === 'daily' ? 'Lặp lại mỗi ngày' : 'Lặp lại mỗi tuần'));
  return push(d);
}
function addAsk(q, yes, no) {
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
      d.classList.add('done');
      y.disabled = n.disabled = true;
      res(v);
    };
    y.onclick = () => fin(true);
    n.onclick = () => fin(false);
  });
}
function addChoice(q, opts) {
  return new Promise((res) => {
    const d = el('div', 'ask'),
      r = el('div', 'opts');
    d.append(el('div', 'say', q));
    const fin = (v) => {
      choiceRes = null;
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
    choiceRes = fin;
    updSend();
    $('in').focus();
  });
}
function updSend() {
  const b = busy && aiUp() && !choiceRes;
  $('send').textContent = b ? 'Dừng' : 'Gửi';
  $('send').classList.toggle('stop', b);
}
function setChips(a) {
  const c = $('sug');
  c.innerHTML = '';
  a.forEach((s) => {
    const b = el('button', '', s);
    b.type = 'button';
    b.onclick = () => go(s);
    c.append(b);
  });
}
const setStatus = (t, w) => {
  $('st').textContent = t;
  cmd.classList.toggle('working', !!w);
};
const online = () => navigator.onLine !== false;
let aiDown = 0,
  turnTools = 0; /* aiDown: AI vừa lỗi thì tạm dùng chế độ tự học tới mốc giờ này */
const aiUp = () => !!ai.key && online() && Date.now() >= aiDown;
const updBadge = () => {
  const b = $('mb'),
    on = aiUp();
  b.textContent = on
    ? prov() === 'gemini'
      ? 'Gemini'
      : 'Claude'
    : (ai.key ? (online() ? 'AI lỗi · tự học · ' : 'Offline · tự học · ') : 'Tự học · ') + learned.length;
  b.className = 'badge' + (on ? ' on' : '');
};
function seedLog() {
  if (ai.key) {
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
function placeCmd() {
  const g = window.__gnd || 0,
    dw = $('desk').clientWidth,
    w = Math.min(380, dw - 16),
    cx = $('stage').offsetLeft + x + A.offsetWidth / 2,
    l = Math.max(8, Math.min(cx - w / 2, dw - w - 8));
  cmd.style.left = l + 'px';
  cmd.style.bottom = g + A.offsetHeight + 20 + 'px';
  cmd.style.maxHeight = 'calc(100% - ' + (g + A.offsetHeight + 32) + 'px)';
  cmd.style.setProperty('--tx', Math.max(24, Math.min(cx - l, w - 24)) + 'px');
}
function openCmd() {
  B.classList.remove('on');
  placeCmd();
  $('cn').textContent = CH[cur].name;
  updBadge();
  if (!$('log').children.length) seedLog();
  tx = x;
  waveUntil = Date.now() + 1600;
  showEl(cmd);
  drawAva();
  $('in').focus();
}
const closeCmd = () => hideEl(cmd);
$('cclose').onclick = closeCmd;
$('cclear').onclick = () => {
  if (busy) return;
  $('log').innerHTML = '';
  hist = [];
  ls.set('clippy-hist', hist);
  pending = null;
  seedLog();
};
