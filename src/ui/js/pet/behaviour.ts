/* Hành vi nhân vật: đi lại, nói, nhìn theo chuột, nhập liệu */
/* ---- pet behaviour ---- */
const W = () => Math.max(0, $('stage').clientWidth - (A.offsetWidth || 80) - 8);
const wake = () => {
  idle = Date.now();
  if (A.classList.contains('sleep')) {
    A.classList.remove('sleep');
    kick();
  }
  phOn();
};
function say(t, ms = 6000) {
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
const RM = matchMedia('(prefers-reduced-motion:reduce)');
function puff() {
  if (!CH[cur].sf || RM.matches) return;
  const st = $('stage'),
    d = el('i');
  d.className = 'dust';
  d.style.left = Math.round(x) + ((dir > 0 ? 10 : 83) * (A.offsetWidth || 102)) / 102 + 'px';
  d.style.setProperty('--dx', (dir > 0 ? -14 : 14) + 'px');
  st.insertBefore(d, st.firstChild);
  setTimeout(() => d.remove(), 520);
}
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
    if (Math.abs(vx) > 2 || Date.now() - typed < 1500) paint();
    else {
      clearInterval(animT);
      animT = 0;
    }
  }, 40);
}
function loop(n) {
  loopR = 0;
  const dt = Math.min(0.1, (n - last) / 1000);
  last = n;
  const dx = tx - x,
    sl = A.classList.contains('sleep');
  /* eased speed: speeds up, slows near the target, passes through a short stop when turning around; jogs when far */
  const top = Math.abs(dx) > 250 ? CH[cur].run || 85 : 50,
    want = !sl && Math.abs(dx) > 1 ? Math.sign(dx) * Math.min(top, Math.abs(dx) * 3 + 8) : 0;
  vx += (want - vx) * Math.min(1, dt * 9);
  if (!want && Math.abs(vx) < 2) vx = 0;
  x += vx * dt;
  const walking = Math.abs(vx) > 8,
    on = B.classList.contains('on'),
    Wv = walking || on ? W() : 0; /* đọc kích thước trước khi ghi style, tránh ép tính lại bố cục */
  if (vx > 2 || vx < -2) animOn();
  if (walking) {
    dir = vx > 0 ? 1 : -1;
    stepD += Math.abs(vx) * dt;
    const f = Math.floor(stepD / 11) & 3;
    if (f !== wf) {
      wf = f;
      paint();
      if (!(f & 1)) puff();
    }
  }
  if (walking !== loop.w) {
    loop.w = walking;
    A.classList.toggle('walk', walking);
    paint();
  }
  const t = 'translateX(' + Math.round(x) + 'px)';
  if (t !== lt) {
    lt = t;
    A.style.transform = t;
  }
  const f = CH[cur].sf ? (walking ? dir : 1) : dir,
    fs = 'scaleX(' + f + ')';
  if (fs !== lf) {
    lf = fs;
    FL.style.transform = fs;
  }
  if (on || walking || on !== loop.o) {
    loop.o = on;
    const b = 'bubble' + (on ? ' on' : '') + (x < 130 ? ' l' : x > Wv - 130 ? ' r' : '');
    if (b !== lb) {
      lb = b;
      B.className = b;
    }
  }
  /* đứng yên thì không cần 60 khung hình/giây: kiểm tra lại mỗi 150ms (chạy xong là đi tiếp ngay) */
  /* đang ngủ thì không đuổi theo đích nữa (trước đây ngủ giữa đường là vòng lặp 60 khung hình/giây chạy mãi); thức dậy thì wake() gọi kick() */
  if (walking || vx || (!sl && Math.abs(tx - x) > 1)) {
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
    last = performance.now();
    requestAnimationFrame(loop);
  }
}
const kick = () => {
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
  if (Date.now() - idle > 25000) {
    A.classList.add('sleep');
    paint();
    return;
  }
  if (cmd.hidden && Date.now() - typed > 1500) {
    if (Math.random() < 0.55) {
      tx = Math.random() * W();
      kick();
    }
    if (Math.random() < 0.05) say(WEIRD[Math.floor(Math.random() * WEIRD.length)], 5000);
  }
}, 3000);
setInterval(() => {
  if (A.classList.contains('sleep') || document.hidden) return;
  blink = 1;
  paint();
  setTimeout(() => {
    blink = 0;
    paint();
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
      ph++;
      paint();
    }
  }, 220);
}
phOn();
let pmE = null,
  pmQ = 0;
addEventListener('pointermove', (e) => {
  wake();
  pmE = e;
  if (!pmQ) pmQ = requestAnimationFrame(look);
});
function look() {
  pmQ = 0;
  const e = pmE;
  if (!e || Date.now() - typed < 1200) return;
  const r = FL.getBoundingClientRect(),
    dx = e.clientX - (r.left + r.width / 2),
    dy = e.clientY - (r.top + r.height * 0.3),
    k = Math.hypot(dx, dy) || 1,
    nx = Math.round(dx / k),
    ny = Math.round(dy / k);
  if (nx !== eyeX || ny !== eyeY) {
    eyeX = nx;
    eyeY = ny;
    paint();
  }
}
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeCmd();
    closeCal();
    hideEl($('aif'));
    hideEl($('thm'));
    return;
  }
  if (e.key.length > 1 && e.key !== 'Backspace' && e.key !== 'Enter') return;
  wake();
  typed = Date.now();
  tk++;
  tx = x;
  eyeX = 0;
  eyeY = 1;
  paint();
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
  if (choiceRes) {
    $('in').value = '';
    choiceRes(v);
    return;
  }
  if (busy) return;
  $('in').value = '';
  go(v);
}
$('send').onclick = () => {
  if (busy && ai.key && online() && !choiceRes) {
    if (ctl) ctl.abort();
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
declare namespace say {
  var t: any;
}
declare namespace loop {
  var w: any;
  var o: any;
}
