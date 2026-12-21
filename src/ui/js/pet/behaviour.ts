/* Hành vi nhân vật: đi lại, nói, nhìn theo chuột, nhập liệu */
import { $, el, hideEl } from '../core/util';
import { A, B, FL, chat, cmd, pet, store } from '../core/state';
import { late } from '../core/late';
import { CH } from '../character/sprites';
import { cur, hooks } from '../character/render';
import { addSay, closeCmd, online, openCmd } from '../agent/panel';
import { go } from '../commands/go';
import { domKeySide } from './key-hand';
import { climbing } from './climb';
/* ---- pet behaviour ---- */
export const W = () => Math.max(0, $('stage').clientWidth - (A.offsetWidth || 80) - 8);
const wake = () => {
  pet.idle = Date.now();
  if (A.classList.contains('sleep')) {
    A.classList.remove('sleep');
    kick();
  }
  phOn();
};
export function say(t, ms = 6000) {
  if (!cmd.hidden) {
    addSay(t);
    wake();
    return;
  }
  B.textContent = t;
  B.classList.add('on');
  clearTimeout(say.t);
  say.t = setTimeout(() => B.classList.remove('on'), ms);
  wake();
}
late.say = say;
export const RM = matchMedia('(prefers-reduced-motion:reduce)');
function puff() {
  if (!CH[cur].sf || RM.matches) return;
  const st = $('stage'),
    d = el('i');
  d.className = 'dust';
  d.style.left = Math.round(pet.x) + ((pet.dir > 0 ? 10 : 83) * (A.offsetWidth || 102)) / 102 + 'px';
  d.style.setProperty('--dx', (pet.dir > 0 ? -14 : 14) + 'px');
  st.insertBefore(d, st.firstChild);
  setTimeout(() => d.remove(), 520);
}
/* hướng lật ngang đang áp lên nhân vật (1 hoặc -1): nhân vật nhìn nghiêng (sf) chỉ lật khi đang đi, còn lại lật theo hướng quay */
const flipX = (walking: boolean) => (CH[cur].sf ? (walking ? pet.dir : 1) : pet.dir);
let lt = '',
  lf = '',
  lb = '';
/* Nhịp vẽ hoạt ảnh đi/gõ cho nhân vật tự động (mochi-walk, auto-motion): chỉ chạy khi đang đi hoặc đang gõ, đứng yên là tự tắt.
   Trước đây mỗi file có một setInterval chạy mãi (25 và 14 lần/giây) kể cả lúc nhân vật ngủ. */
let animT = 0;
function animOn() {
  if (animT) return;
  animT = setInterval(() => {
    if (document.hidden) return;
    if (Math.abs(pet.vx) > 2 || Date.now() - pet.typed < 1500) hooks.paint();
    else {
      clearInterval(animT);
      animT = 0;
    }
  }, 40);
}
/* chuột ở gần thì đứng lại cho dễ bấm (toạ độ lấy từ pointermove, kể cả khi chuột đang xuyên qua cửa sổ) */
let mx = -1e4,
  my = -1e4,
  moved = 0;
const NEAR = 20, // chỉ đứng lại khi con trỏ gần như đang chạm vào nhân vật; 60px thì làm việc gần đáy màn hình là nhân vật đứng im mãi
  HOLD = 1500; // chuột nằm yên quá 1,5 giây thì đi tiếp, không thì nhân vật kẹt cạnh con trỏ mãi
function near() {
  if (Date.now() - moved > HOLD) return false;
  const r = A.getBoundingClientRect();
  return mx > r.left - NEAR && mx < r.right + NEAR && my > r.top - NEAR && my < r.bottom + NEAR;
}
function loop(n) {
  loopR = 0;
  const dt = Math.min(0.1, (n - pet.last) / 1000);
  pet.last = n;
  if (near() || climbing()) {
    pet.tx = pet.x;
    pet.vx = 0;
  }
  const dx = pet.tx - pet.x,
    sl = A.classList.contains('sleep');
  /* eased speed: speeds up, slows near the target, passes through a short stop when turning around; jogs when far */
  const top = Math.abs(dx) > 250 ? CH[cur].run || 85 : 50,
    want = !sl && Math.abs(dx) > 1 ? Math.sign(dx) * Math.min(top, Math.abs(dx) * 3 + 8) : 0;
  pet.vx += (want - pet.vx) * Math.min(1, dt * 9);
  if (!want && Math.abs(pet.vx) < 2) pet.vx = 0;
  pet.x += pet.vx * dt;
  const walking = Math.abs(pet.vx) > 8,
    on = B.classList.contains('on'),
    Wv = walking || on ? W() : 0; /* đọc kích thước trước khi ghi style, tránh ép tính lại bố cục */
  if (pet.vx > 2 || pet.vx < -2) animOn();
  if (walking) {
    pet.dir = pet.vx > 0 ? 1 : -1;
    pet.stepD += Math.abs(pet.vx) * dt;
    const f = Math.floor(pet.stepD / 11) & 3;
    if (f !== pet.wf) {
      pet.wf = f;
      hooks.paint();
      if (!(f & 1)) puff();
    }
  }
  if (walking !== loop.w) {
    loop.w = walking;
    A.classList.toggle('walk', walking);
    hooks.paint();
  }
  const t = 'translateX(' + Math.round(pet.x) + 'px)';
  if (t !== lt) {
    lt = t;
    A.style.transform = t;
  }
  const f = flipX(walking),
    fs = 'scaleX(' + f + ')';
  if (fs !== lf) {
    lf = fs;
    FL.style.transform = fs;
  }
  if (on || walking || on !== loop.o) {
    loop.o = on;
    const b = 'bubble' + (on ? ' on' : '') + (pet.x < 130 ? ' l' : pet.x > Wv - 130 ? ' r' : '');
    if (b !== lb) {
      lb = b;
      B.className = b;
    }
  }
  /* đứng yên thì không cần 60 khung hình/giây: kiểm tra lại mỗi 150ms (chạy xong là đi tiếp ngay) */
  /* đang ngủ thì không đuổi theo đích nữa (trước đây ngủ giữa đường là vòng lặp 60 khung hình/giây chạy mãi); thức dậy thì wake() gọi kick() */
  if (walking || pet.vx || (!sl && Math.abs(pet.tx - pet.x) > 1)) {
    loopR = 1;
    requestAnimationFrame(loop);
  } else
    loopT = setTimeout(
      () => {
        loopT = 0;
        sched();
      },
      sl ? 1500 : 500,
    ); /* đứng yên: chỉ kiểm tra 2 lần/giây (ngủ: 0,7 lần/giây); đổi đích thì kick() đánh thức ngay */
}
let loopR = 1,
  loopT = 0;
function sched() {
  if (!loopR) {
    loopR = 1;
    pet.last = performance.now();
    requestAnimationFrame(loop);
  }
}
export const kick = () => {
  if (loopT) {
    clearTimeout(loopT);
    loopT = 0;
    sched();
  }
};
requestAnimationFrame(loop);
const WEIRD = [
  'Cửa sổ này đã ở đây từ trước khi bạn mở nó.',
  'Bạn có nghe thấy tiếng quạt không?',
  'Hành lang này dài hơn hôm qua.',
  'Mình nhớ có một ngày chưa từng xảy ra.',
];
setInterval(() => {
  if (Date.now() - pet.idle > 25000) {
    A.classList.add('sleep');
    hooks.paint();
    return;
  }
  if (cmd.hidden && Date.now() - pet.typed > 1500) {
    if (Math.random() < 0.55) {
      pet.tx = Math.random() * W();
      kick();
    }
    if (Math.random() < 0.05) say(WEIRD[Math.floor(Math.random() * WEIRD.length)], 5000);
  }
}, 3000);
setInterval(() => {
  if (A.classList.contains('sleep') || document.hidden) return;
  pet.blink = 1;
  hooks.paint();
  setTimeout(() => {
    pet.blink = 0;
    hooks.paint();
  }, 140);
}, 3600);
/* nhịp đổi tư thế đứng (thở): chỉ chạy khi nhân vật thức, ngủ là tắt hẳn, wake() bật lại */
let phT = 0;
function phOn() {
  if (phT) return;
  phT = setInterval(() => {
    if (A.classList.contains('sleep')) {
      clearInterval(phT);
      phT = 0;
      return;
    }
    if (!document.hidden) {
      pet.ph++;
      hooks.paint();
    }
  }, 220);
}
phOn();
let pmE = null,
  pmQ = 0;
addEventListener('pointermove', (e) => {
  wake();
  if (e.clientX !== mx || e.clientY !== my) moved = Date.now();
  mx = e.clientX;
  my = e.clientY;
  pmE = e;
  if (!pmQ) pmQ = requestAnimationFrame(look);
});
function look() {
  pmQ = 0;
  const e = pmE;
  if (!e || Date.now() - pet.typed < 1200) return;
  const r = FL.getBoundingClientRect(),
    dx = e.clientX - (r.left + r.width / 2),
    dy = e.clientY - (r.top + r.height * 0.3),
    k = Math.hypot(dx, dy) || 1,
    nx = Math.round(dx / k),
    ny = Math.round(dy / k);
  if (nx !== pet.eyeX || ny !== pet.eyeY) {
    pet.eyeX = nx;
    pet.eyeY = ny;
    hooks.paint();
  }
}
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeCmd();
    hideEl($('aif'));
    hideEl($('thm'));
    return;
  }
  if (e.key.length > 1 && e.key !== 'Backspace' && e.key !== 'Enter') return;
  wake();
  /* gõ bên nào thì tay bên đó động: nửa trái bàn phím = trái MÀN HÌNH. Nhân vật bị lật ngang (đang quay mặt trái) thì tay trái màn hình là tay phải của hình,
     nên nhân với hướng lật. Phím cách/phím lạ: đổi tay so với lần trước */
  const side = domKeySide(e.code);
  pet.hs = side ? side * flipX(false) : pet.hs ? -pet.hs : 1;
  pet.typed = Date.now();
  pet.tk++;
  pet.tx = pet.x;
  pet.eyeX = 0;
  pet.eyeY = 1;
  hooks.paint();
  animOn();
  A.classList.remove('tap');
  void A.offsetWidth;
  A.classList.add('tap');
});
A.onclick = () => (cmd.hidden ? openCmd() : closeCmd());
A.onkeydown = (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    e.stopPropagation();
    A.click();
  }
};

/* send: no <form>, because sandboxed previews can block form submission */
function submitIn() {
  const v = $('in').value.trim();
  if (!v) return;
  if (chat.choiceRes) {
    $('in').value = '';
    chat.choiceRes(v);
    return;
  }
  if (chat.busy) return;
  $('in').value = '';
  go(v);
}
$('send').onclick = () => {
  if (chat.busy && store.ai.key && online() && !chat.choiceRes) {
    if (chat.ctl) chat.ctl.abort();
    return;
  }
  submitIn();
};
$('in').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) {
    e.preventDefault();
    submitIn();
  }
});

/* thuộc tính phụ gắn vào hàm (không phát sinh mã khi chạy) */
export declare namespace say {
  var t: any;
}
declare namespace loop {
  var w: any;
  var o: any;
}
