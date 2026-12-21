import { test } from 'node:test';
import * as assert from 'node:assert';
import { followUp, remember } from '../ui/js/agent/follow';

test('hỏi nối giữ đúng chủ đề, hết hạn hoặc câu khác thì thôi', () => {
  assert.strictEqual(followUp('còn thứ 5?', 0), null);
  remember('hoc gi', 0);
  assert.strictEqual(followUp('còn thứ 5?', 1000), 'hoc gi thu 5');
  assert.strictEqual(followUp('thế ngày mai thì sao', 1000), 'hoc gi ngay mai');
  assert.strictEqual(followUp('mai họp nhóm', 1000), null);
  assert.strictEqual(followUp('còn thứ 5?', 6 * 60_000), null);
  remember('minh ranh luc nao', 0);
  assert.strictEqual(followUp('vậy chủ nhật', 1000), 'minh ranh luc nao chu nhat');
});
