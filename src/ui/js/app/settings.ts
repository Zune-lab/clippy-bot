/* Thanh tác vụ, cài đặt AI, nhận cài đặt từ app Electron */
import { $, hm, ls, p2 } from '../core/util';
import { cal, chat, cmd, pet, save, store } from '../core/state';
import { CH } from '../character/sprites';
import { cur, dockGround, setPet } from '../character/render';
import { hideEl, render, showEl } from '../calendar/panel';
import { closeCmd, placeCmd, updBadge, updSend } from '../agent/panel';
import { PROV } from '../agent/providers/config';
import { go } from '../commands/go';
import { W, kick, say } from '../pet/behaviour';
/* ---- taskbar + settings ---- */
const tick = () => {
  const d = new Date();
  $('clock').textContent = hm(d) + '  ' + p2(d.getDate()) + '/' + p2(d.getMonth() + 1);
};
tick();
export const updAI = () => {
  $('aibtn').textContent = 'AI: ' + (store.ai.key ? 'bật' : 'tắt');
  updBadge();
  updSend();
};
const fillAI = () => {
  const pv = $('prov').value,
    P = PROV[pv];
  $('keylab').textContent = 'Khóa API ' + P.name;
  $('key').placeholder = P.ph;
  $('mdllab').textContent = 'Mô hình (để trống dùng ' + P.def + ')';
  $('ainote').textContent = P.note;
  $('mdl').value = (store.ai.models && store.ai.models[pv]) || '';
  $('key').value = '';
};
$('prov').onchange = fillAI;
$('aibtn').onclick = () => {
  const f = $('aif');
  if (f.hidden) {
    closeCmd();
    showEl(f);
    $('prov').value = store.ai.provider || 'gemini';
    fillAI();
    $('key').focus();
  } else hideEl(f);
};
$('aisave').onclick = () => {
  const pv = $('prov').value,
    k = $('key').value.trim();
  store.ai.keys = store.ai.keys || {};
  store.ai.models = store.ai.models || {};
  if (k) store.ai.keys[pv] = k;
  store.ai.models[pv] = $('mdl').value.trim();
  store.ai.provider = pv;
  store.ai.key = store.ai.keys[pv] || '';
  store.ai.model = store.ai.models[pv] || '';
  ls.set('clippy-ai', store.ai);
  hideEl($('aif'));
  updAI();
  try {
    Notification.requestPermission();
  } catch (_) {}
  say(
    store.ai.key
      ? 'AI ' + PROV[pv].name + ' đã bật. Giao việc cho mình thoải mái nhé.'
      : 'Bạn chưa nhập khóa ' + PROV[pv].name + ' nên mình vẫn dùng cách hiểu cơ bản.',
  );
};
$('aioff').onclick = () => {
  store.ai = {};
  try {
    localStorage.removeItem('clippy-ai');
  } catch (_) {}
  hideEl($('aif'));
  updAI();
  say('Đã tắt AI và xóa khóa.');
};
$('key').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.isComposing) $('aisave').click();
});
$('pet').onclick = () => {
  const ks = Object.keys(CH);
  setPet(ks[(ks.indexOf(cur) + 1) % ks.length], 1);
};

/* desktop app hook: main process calls this with {size:'s'|'m'|'l', zone:'right'|'left'|'all', docked:bool, ground:px}
   docked = a window is maximized, so the pet shrinks and stands inside the taskbar instead of over the page */
window.applyAppSettings = function (o) {
  o = o || {};
  if ('docked' in o) window.__dock = !!o.docked;
  if ('ground' in o) window.__gbase = o.ground || 0;
  if (o.size) window.__sz = o.size;
  window.__gnd = window.__dock ? dockGround() : window.__gbase || 0;
  document.documentElement.style.setProperty('--ground', window.__gnd + 'px');
  if (o.size || 'docked' in o) setPet(cur);
  if (o.zone) {
    const st = $('stage');
    if (o.zone === 'right') {
      st.style.left = 'auto';
      st.style.right = '0';
      st.style.width = 'min(460px,100%)';
    } else if (o.zone === 'left') {
      st.style.left = '0';
      st.style.right = 'auto';
      st.style.width = 'min(460px,100%)';
    } else {
      st.style.left = '0';
      st.style.right = '0';
      st.style.width = '';
    }
  }
  pet.x = Math.min(pet.x, W());
  pet.tx = Math.min(pet.tx, W());
  kick();
  if (!cmd.hidden) placeCmd();
};

/* reminders + repeating events */
setInterval(() => {
  const n = Date.now();
  let ch = 0;
  store.evs.forEach((e) => {
    if (e.repeat && e.ts < n) {
      while (e.ts < n) e.ts += (e.repeat === 'weekly' ? 7 : 1) * 864e5;
      e.done = 0;
      ch = 1;
    }
    if (!e.done && e.ts - (e.remind == null ? 10 : e.remind) * 6e4 <= n && e.ts > n - 36e5) {
      e.done = 1;
      save();
      pet.tx = pet.x;
      say('Sắp tới giờ: ' + e.title + ' lúc ' + hm(e.ts) + '.', 12000);
      try {
        if (Notification.permission === 'granted') new Notification(e.title, { body: 'Lúc ' + hm(e.ts) });
      } catch (_) {}
    }
  });
  if (ch) {
    store.evs.sort((p, q) => p.ts - q.ts);
    save();
    if (!cal.hidden) render();
  }
}, 20000);

window.addEventListener('offline', () => {
  updBadge();
  updSend();
  if (store.ai.key) say('Mất mạng rồi. Mình chuyển sang tự học tới khi có mạng lại.', 5000);
});
window.addEventListener('online', () => {
  go.off = 0;
  chat.aiDown = 0;
  updBadge();
  updSend();
  if (store.ai.key) say('Có mạng lại rồi, AI hoạt động lại nhé.', 4000);
});
