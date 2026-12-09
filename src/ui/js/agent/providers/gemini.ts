/* Gọi Gemini (streaming, đổi định dạng công cụ) */
import { store } from '../../core/state';
import { TOOLS } from '../tools';
import { aiModel } from './config';
/* ---- Gemini (Google) ---- */
const gSchema = (o) => {
  if (Array.isArray(o)) return o.map(gSchema);
  if (o && typeof o === 'object') {
    const r = {};
    for (const k in o) r[k] = gSchema(o[k]);
    return r;
  }
  return o;
};
export const GTOOLS = [
  {
    functionDeclarations: TOOLS.map((t) => ({
      name: t.name,
      description: t.description,
      parameters: gSchema(t.input_schema),
    })),
  },
];
export function toGem(msgs) {
  const names = {},
    out = [];
  for (const m of msgs) {
    if (m.role === 'assistant') {
      if (!Array.isArray(m.content)) {
        out.push({ role: 'model', parts: [{ text: String(m.content) }] });
        continue;
      }
      m.content.forEach((c) => {
        if (c.type === 'tool_use') names[c.id] = c.name;
      });
      const parts =
        m._gparts && m._gparts.length
          ? m._gparts
          : m.content
              .map((c) =>
                c.type === 'tool_use'
                  ? { functionCall: { name: c.name, args: c.input || {} } }
                  : { text: c.text || '' },
              )
              .filter((x) => x.functionCall || x.text);
      if (parts.length) out.push({ role: 'model', parts });
    } else if (Array.isArray(m.content)) {
      const parts = m.content
        .filter((c) => c.type === 'tool_result')
        .map((c) => {
          let r;
          try {
            r = JSON.parse(c.content);
          } catch (_) {
            r = { result: c.content };
          }
          if (r === null || typeof r !== 'object' || Array.isArray(r)) r = { result: r };
          return { functionResponse: { name: names[c.tool_use_id] || 'tool', response: r } };
        });
      if (parts.length) out.push({ role: 'user', parts });
    } else out.push({ role: 'user', parts: [{ text: String(m.content) }] });
  }
  return out;
}
export async function streamGem(body, signal, live, wd, model, key) {
  const url =
    'https://generativelanguage.googleapis.com/v1beta/models/' +
    encodeURIComponent(model || aiModel()) +
    ':streamGenerateContent?alt=sse';
  const r = await fetch(url, {
    method: 'POST',
    signal,
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key || store.ai.key },
    body: JSON.stringify(body),
  });
  if (!r.ok) {
    let t = '';
    try {
      t = (await r.text()).slice(0, 160);
    } catch (_) {}
    throw Object.assign(new Error(r.status + ' ' + t), { ra: +r.headers.get('retry-after') || 0 });
  }
  const rd = r.body.getReader(),
    dec = new TextDecoder(),
    raw = [];
  let buf = '',
    text = '',
    fin = null,
    n = 0;
  for (;;) {
    const { done, value } = await rd.read();
    wd && wd.touch();
    if (done) break;
    buf += dec.decode(value, { stream: true }).replace(/\r\n/g, '\n');
    let i;
    while ((i = buf.indexOf('\n\n')) >= 0) {
      const chunk = buf.slice(0, i);
      buf = buf.slice(i + 2);
      const dl = chunk.split('\n').find((l) => l.startsWith('data:'));
      if (!dl) continue;
      let ev;
      try {
        ev = JSON.parse(dl.slice(5));
      } catch (_) {
        continue;
      }
      if (ev.error) throw new Error((ev.error.code || '') + ' ' + (ev.error.message || 'lỗi từ máy chủ'));
      if (ev.promptFeedback && ev.promptFeedback.blockReason)
        throw new Error('400 Nội dung bị chặn: ' + ev.promptFeedback.blockReason);
      const c = ev.candidates && ev.candidates[0];
      if (!c) continue;
      if (c.finishReason) fin = c.finishReason;
      for (const pt of (c.content && c.content.parts) || []) {
        if (pt.thought) continue;
        if (pt.functionCall) {
          raw.push(pt);
          continue;
        }
        if (typeof pt.text === 'string') {
          raw.push(pt);
          if (pt.text) {
            text += pt.text;
            live(text);
          }
        }
      }
    }
  }
  const content = [];
  if (text.trim()) content.push({ type: 'text', text });
  raw
    .filter((x) => x.functionCall)
    .forEach((x) =>
      content.push({
        type: 'tool_use',
        id: x.functionCall.id || 'g' + Date.now().toString(36) + n++,
        name: x.functionCall.name,
        input: x.functionCall.args || {},
      }),
    );
  if (!content.length && fin && fin !== 'STOP') throw new Error('400 AI dừng sớm: ' + fin);
  return {
    content,
    stop_reason: content.some((c) => c.type === 'tool_use') ? 'tool_use' : 'end_turn',
    _gparts: raw,
  };
}
