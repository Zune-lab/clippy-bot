import { test } from 'node:test';
import * as assert from 'node:assert';
import { suggest } from '../ui/js/agent/learning/suggest';

test('gợi ý lệnh khi gõ sai hoặc viết tắt, câu lạ thì thôi', () => {
  assert.strictEqual(suggest('tat mayy'), 'tắt máy');
  assert.strictEqual(suggest('hnay hoc j'), 'hôm nay học gì');
  assert.strictEqual(suggest('lcih thi'), 'lịch thi');
  assert.strictEqual(suggest('kể chuyện cười'), null);
});
