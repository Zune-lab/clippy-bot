/* Gọi AI bền: hết giờ thì ngắt, thử lại, đổi mô hình, đổi nhà cung cấp; vòng lặp agent */
import { $, ls } from '../core/util';
import { chat, pet, store } from '../core/state';
import { late } from '../core/late';
import { CH } from '../character/sprites';
import { cur } from '../character/render';
import { addCard, addSay, addStep, setStatus } from './panel';
import { brief } from './core';
import { TL, TOOLS, isoLocal, runTool } from './tools';
import { PROV, aiModel, prov } from './providers/config';
import { streamMsg } from './providers/claude';
import { GTOOLS, streamGem, toGem } from './providers/gemini';
/* ---- gọi AI bền: hết giờ thì ngắt, lỗi tạm thời thì thử lại, rồi đổi mô hình nhẹ hơn, rồi đổi nhà cung cấp còn lại (nếu có khóa) ---- */
const ALT = { claude: 'claude-haiku-5-5', gemini: 'gemini-3.5-flash-lite' };
const strip = (ms) => ms.map(({ _gparts, ...m }) => m);
const nap = (ms, sg) =>
  new Promise((ok, no) => {
    const t = setTimeout(ok, ms);
    sg.addEventListener(
      'abort',
      () => {
        clearTimeout(t);
        no(new DOMException('Aborted', 'AbortError'));
      },
      { once: true },
    );
  });
function watchdog(user, first, idle) {
  const ac = new AbortController(),
    onu = () => ac.abort(),
    wd = {
      signal: ac.signal,
      timedOut: false,
      t: 0,
      touch(ms) {
        clearTimeout(wd.t);
        wd.t = setTimeout(() => {
          wd.timedOut = true;
          ac.abort();
        }, ms || idle);
      },
      stop() {
        clearTimeout(wd.t);
        user.removeEventListener('abort', onu);
      },
    };
  if (user.aborted) ac.abort();
  else user.addEventListener('abort', onu);
  wd.touch(first);
  return wd;
}
export const kindOf = (e) => {
  const m = String((e && e.message) || e);
  if (e && e.timeout) return 'timeout';
  if (e && e.name === 'AbortError') return 'abort';
  if (/API key not valid|API_KEY_INVALID|PERMISSION_DENIED|^40[13]\b/.test(m)) return 'auth';
  if (/^(429|5\d\d)\b|overloaded|UNAVAILABLE|RESOURCE_EXHAUSTED/i.test(m)) return 'busy';
  if (/Failed to fetch|NetworkError|Load failed|network|ERR_|terminated|Unexpected end|stream/i.test(m))
    return 'net';
  if (/^40[04]\b/.test(m)) return 'req';
  return 'other';
};
async function callOne(pv, model, key, sys, msgs, signal, live) {
  const wd = watchdog(signal, 45000, 30000);
  try {
    return pv === 'gemini'
      ? await streamGem(
          { systemInstruction: { parts: [{ text: sys }] }, contents: toGem(msgs), tools: GTOOLS },
          wd.signal,
          live,
          wd,
          model,
          key,
        )
      : await streamMsg(
          { model, max_tokens: 1024, system: sys, tools: TOOLS, messages: strip(msgs) },
          wd.signal,
          live,
          wd,
          key,
        );
  } catch (e) {
    if (e && e.name === 'AbortError' && !signal.aborted && wd.timedOut)
      throw Object.assign(new Error('timeout'), { timeout: 1 });
    throw e;
  } finally {
    wd.stop();
  }
}
async function callAI(sys, msgs, signal, live) {
  const pv = prov(),
    other = pv === 'gemini' ? 'claude' : 'gemini',
    plan = [[pv, aiModel(), store.ai.key]];
  if (!store.ai.model && ALT[pv] !== aiModel())
    plan.push([pv, ALT[pv], store.ai.key]); /* người dùng tự chọn mô hình thì không tự đổi */
  const ok = store.ai.keys && store.ai.keys[other];
  if (ok) plan.push([other, (store.ai.models && store.ai.models[other]) || PROV[other].def, ok]);
  let last;
  const bad = new Set();
  for (let p = 0; p < plan.length; p++) {
    const [v, m, k] = plan[p];
    if (bad.has(k)) continue; /* khóa đã bị từ chối thì khỏi thử lại bằng mô hình khác */
    if (p) {
      const st = addStep(
        'Đổi sang ' + PROV[v].name + (v === pv ? ' (' + m + ')' : '') + ' vì lần gọi trước lỗi',
      );
      st.done();
    }
    for (let t = 0; t < (p ? 1 : 3); t++) {
      try {
        return await callOne(v, m, k, sys, msgs, signal, live);
      } catch (e) {
        last = e;
        const kd = kindOf(e);
        if (kd === 'abort') throw e;
        if (kd === 'auth') bad.add(k);
        if (kd === 'auth' || kd === 'req') break; /* thử lại cũng vô ích: sang phương án kế */
        if (t < (p ? 0 : 2)) {
          setStatus(kd === 'busy' ? 'AI đang bận, thử lại…' : 'Mạng chậm, thử lại…', 1);
          await nap(Math.min(15000, (e.ra || 0) * 1000 || 1000 * (t * 2 + 1)), signal);
        }
      }
    }
  }
  throw last;
}
export async function aiAgent(text, signal) {
  store.hist.push({ role: 'user', content: text });
  const up = store.evs
    .filter((e) => e.ts > Date.now() - 36e5)
    .slice(0, 25)
    .map(brief);
  const sys = [
    'Bạn là ' +
      CH[cur].name +
      ', một agent quản lý lịch sống trên màn hình của một sinh viên Việt Nam. Bạn không phải chatbot: hành động trước, nói sau. Dùng công cụ để làm việc thật, rồi báo kết quả bằng 1-2 câu ngắn. Xưng "mình", gọi người dùng là "bạn", không emoji, không markdown, không gạch đầu dòng.',
    'Bây giờ là ' +
      new Date().toLocaleString('vi-VN', {
        weekday: 'long',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }) +
      ' (giờ Việt Nam, ISO ' +
      isoLocal() +
      ').',
    'Cách làm việc:',
    '1. Yêu cầu nhiều việc (thời khóa biểu, kế hoạch ôn thi, một loạt buổi) thì gọi create_events một lần, không gọi từng việc. Lịch học lặp mỗi tuần thì dùng repeat weekly và start là buổi gần nhất sắp tới.',
    '2. Thiếu thông tin quan trọng thì gọi ask_user với 2-4 lựa chọn ngắn. Thông tin nhỏ thì tự quyết (thiếu giờ thì 09:00) và nói rõ trong câu trả lời.',
    '3. Công cụ báo conflicts thì nói rõ trùng với việc nào, gọi find_free_time và đề xuất giờ khác; chỉ tự dời khi người dùng đồng ý.',
    '4. Tính ngày tương đối cẩn thận từ thời điểm hiện tại. Chỉ xóa khi được yêu cầu rõ.',
    '5. Khi được hỏi tóm tắt hoặc nên ưu tiên gì: đọc lịch bằng list_events, nêu 3 đến 5 điểm đáng chú ý nhất (việc gấp, ngày dày đặc, ngày trống), mỗi điểm một câu, kết bằng một đề xuất hành động cụ thể.',
    '6. Biết điều lâu dài về người dùng (môn học, thói quen) thì dùng remember; không ghi thông tin nhạy cảm.',
    up.length ? 'Lịch hiện có: ' + JSON.stringify(up) : 'Lịch hiện đang trống.',
    store.facts.length ? 'Điều đã biết về người dùng: ' + store.facts.join('; ') + '.' : '',
  ]
    .filter(Boolean)
    .join('\n');
  let msgs = store.hist.filter((m) => m && m.role && typeof m.content === 'string').slice(-16);
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  try {
    for (let i = 0; i < 8; i++) {
      let node = null;
      /* chữ về dồn dập: gom lại, mỗi khung hình chỉ cập nhật 1 lần (mỗi lần cập nhật là khung chat đổi kích thước, kính phải tính lại) */
      let pend = null,
        q = 0;
      const flush = () => {
        q = 0;
        if (node && pend != null) {
          node.textContent = pend;
          pend = null;
          $('log').scrollTop = 1e6;
        }
      };
      const live = (t) => {
        if (!node) {
          node = addSay('');
          node.classList.add('live');
          setStatus('Đang viết…', 1);
        }
        pend = t;
        if (!q) q = requestAnimationFrame(flush);
      };
      let d;
      try {
        d = await callAI(sys, msgs, signal, live);
      } finally {
        cancelAnimationFrame(q);
        flush();
      }
      chat.aiDown = 0;
      late.go.off = 0;
      if (node) node.classList.remove('live');
      msgs = [...msgs, { role: 'assistant', content: d.content, _gparts: d._gparts }];
      const uses = d.content.filter((c) => c.type === 'tool_use');
      if (d.stop_reason !== 'tool_use' || !uses.length) {
        const t = d.content
          .filter((c) => c.type === 'text')
          .map((c) => c.text)
          .join(' ')
          .trim();
        if (!node) addSay(t || 'Xong rồi.');
        store.hist.push({ role: 'assistant', content: t || 'Xong rồi.' });
        if (store.hist.length > 40) store.hist.splice(0, store.hist.length - 20);
        ls.set('clippy-hist', store.hist.slice(-20));
        return;
      }
      const out = [];
      for (const u of uses) {
        const inp = u.input || {},
          lab =
            (TL[u.name] || u.name) +
            (u.name === 'create_events'
              ? ' · ' + (Array.isArray(inp.events) ? inp.events.length : 0) + ' việc'
              : inp.title
                ? ' · ' + inp.title
                : '');
        const st = addStep(lab + '…');
        setStatus('Đang làm: ' + (TL[u.name] || u.name), 1);
        const res = await runTool(u.name, inp);
        chat.turnTools++;
        if (res && res.error) st.fail((TL[u.name] || u.name) + ': ' + res.error);
        else st.done(lab);
        if ((u.name === 'create_event' || u.name === 'update_event') && res && res.ok) {
          const e = store.evs.find((v) => v.id === res.id);
          if (e) {
            addCard(e);
            pet.cheerUntil = Date.now() + 1500;
          }
        }
        if (res && Array.isArray(res.created)) {
          res.created.slice(0, 6).forEach((c) => {
            const e = store.evs.find((v) => v.id === c.id);
            if (e) addCard(e);
          });
          if (res.created.length > 6)
            addSay('…và ' + (res.created.length - 6) + ' việc nữa, xem trong lịch.');
          pet.cheerUntil = Date.now() + 1800;
        }
        out.push({ type: 'tool_result', tool_use_id: u.id, content: JSON.stringify(res) });
      }
      msgs.push({ role: 'user', content: out });
      setStatus('Đang suy nghĩ…', 1);
    }
    addSay('Mình làm hơi lâu, bạn thử lại nhé.');
  } catch (e) {
    if (store.hist.length && store.hist[store.hist.length - 1].role === 'user') store.hist.pop();
    throw e;
  }
}
