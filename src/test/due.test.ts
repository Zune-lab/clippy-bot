import { test } from 'node:test';
import * as assert from 'node:assert';
import { marks, startOf, takeSnoozed } from '../ui/js/pet/due';

test('giờ học nhắc trước 15 phút', () => {
  assert.strictEqual(startOf('07:00 – 08:40'), 420);
  assert.strictEqual(startOf('?'), -1);
  assert.deepStrictEqual(marks({ name: 'x', start: 420 }, 410), [15]);
  assert.deepStrictEqual(marks({ name: 'x', start: 440 }, 410), []);
  assert.deepStrictEqual(marks({ name: 'x', start: 405 }, 410), []);
});

test('việc kế hoạch theo mốc riêng và mốc thêm', () => {
  const item = { name: 'x', start: 600, lead: 5, extra: [60] };
  assert.deepStrictEqual(marks(item, 540), [60]);
  assert.deepStrictEqual(marks(item, 550), []);
  assert.deepStrictEqual(marks(item, 596), [5]);
  assert.deepStrictEqual(marks({ name: 'x', start: 600, lead: 0 }, 599), []);
  assert.deepStrictEqual(marks({ name: 'x', start: 600, lead: 0 }, 600), [0]);
});

test('lần hoãn chỉ nhắc khi tới giờ và chỉ một lần', () => {
  const pending = new Map([
    ['a', 1000],
    ['b', 999_000_000],
  ]);
  assert.deepStrictEqual(takeSnoozed(pending, 500), []);
  assert.deepStrictEqual(takeSnoozed(pending, 2000), ['a']);
  assert.deepStrictEqual(takeSnoozed(pending, 3000), []);
});
