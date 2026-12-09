/* Trạng thái toàn app: lịch, AI, lịch sử, các biến của nhân vật */
/* ---- state ---- */
let evs = ls.get('clippy-evs', []);
evs.forEach((e) => {
  e.id = e.id || uid();
});
let ai = ls.get('clippy-ai', {});
if (ai.key && !ai.provider) {
  ai.provider = 'claude';
  ai.keys = { claude: ai.key };
  ai.models = { claude: ai.model || '' };
}
let hist = ls.get('clippy-hist', []),
  facts = ls.get('clippy-facts', []);
let fresh = null,
  pending = null,
  busy = false,
  ctl = null,
  choiceRes = null;
let learned = ls.get('clippy-learn', []);
const learnSave = () => ls.set('clippy-learn', learned);
const save = () => ls.set('clippy-evs', evs);
let vx = 0,
  stepD = 0,
  wf = 0,
  blink = 0,
  tk = 0,
  ph = 0,
  eyeX = 0,
  eyeY = 0,
  cheerUntil = 0,
  waveUntil = 0,
  typed = 0,
  x = 30,
  tx = 30,
  dir = 1,
  idle = Date.now(),
  last = performance.now();
const A = $('actor'),
  FL = $('flip'),
  B = $('bub'),
  cal = $('cal'),
  cmd = $('chat'),
  clip = el('canvas');
FL.append(clip);
