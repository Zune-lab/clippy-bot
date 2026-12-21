import { test } from 'node:test';
import * as assert from 'node:assert';
import { due, startOf } from '../ui/js/pet/due';

test('chỉ nhắc việc bắt đầu trong 15 phút tới', () => {
  assert.strictEqual(startOf('07:00 – 08:40'), 420);
  assert.strictEqual(startOf('?'), -1);
  const items = [420, 440, 405].map((start) => ({ name: 'x', start }));
  assert.deepStrictEqual(
    due(items, 410).map((i) => i.start),
    [420],
  );
});
