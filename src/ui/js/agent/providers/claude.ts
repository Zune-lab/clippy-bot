/* Gọi Claude (streaming) */
import { store } from '../../core/state';
import { setStatus } from '../panel';
const API = 'https://api.anthropic.com/v1/messages';
export async function streamMsg(body, signal, live, wd, key) {
  const r = await fetch(API, {
    method: 'POST',
    signal,
    headers: {
      'content-type': 'application/json',
      'x-api-key': key || store.ai.key,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({ ...body, stream: true }),
  });
  if (!r.ok) {
    let t = '';
    try {
      t = (await r.text()).slice(0, 140);
    } catch (_) {}
    throw Object.assign(new Error(r.status + ' ' + t), { ra: +r.headers.get('retry-after') || 0 });
  }
  const rd = r.body.getReader(),
    dec = new TextDecoder(),
    blocks = [];
  let buf = '',
    stop = null;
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
      if (ev.type === 'content_block_start') {
        const c = ev.content_block;
        if (c.type === 'server_tool_use') setStatus('Đang tra cứu web…', 1);
        blocks[ev.index] =
          c.type === 'text'
            ? { type: 'text', text: '' }
            : c.type === 'tool_use'
              ? { type: 'tool_use', id: c.id, name: c.name, input: {}, _j: '' }
              : null;
      } else if (ev.type === 'content_block_delta') {
        const c = blocks[ev.index];
        if (!c) continue;
        if (ev.delta.type === 'text_delta' && c.type === 'text') {
          c.text += ev.delta.text;
          live(c.text);
        } else if (ev.delta.type === 'input_json_delta') c._j += ev.delta.partial_json;
      } else if (ev.type === 'content_block_stop') {
        const c = blocks[ev.index];
        if (c && c.type === 'tool_use') {
          try {
            c.input = c._j ? JSON.parse(c._j) : {};
          } catch (_) {
            c.input = {};
          }
          delete c._j;
        }
      } else if (ev.type === 'message_delta' && ev.delta && ev.delta.stop_reason) stop = ev.delta.stop_reason;
      else if (ev.type === 'error') throw new Error((ev.error && ev.error.message) || 'lỗi từ máy chủ');
    }
  }
  return { content: blocks.filter(Boolean), stop_reason: stop };
}
