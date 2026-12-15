import { test } from 'node:test';
import * as assert from 'node:assert';
import { merge, snapOfRow, type Row } from '../main/sgu-merge';

const now = new Date(2026, 11, 14, 12).getTime();
const row: Row = { id: 'r1', plan_date: '2026-12-15', title: 'Chạy xe', start_min: 420, end_min: 480 };
const snap = snapOfRow(row);
const ev = { id: 'a', ...snap };
const base = { a: { ...snap, row: 'r1' } };

test('việc mới trong bot được đẩy lên', () => {
  assert.equal(merge([ev], [], {}, now).toRemote[0].op, 'insert');
});
test('việc mới trên app được kéo về, và lượt sau không tạo trùng', () => {
  const pulled = merge([], [row], {}, now).toLocal;
  assert.equal(pulled[0].op, 'upsert');
  const again = merge([{ id: 'sgu-r1', ...snap }], [row], {}, now);
  assert.deepEqual([again.toLocal, again.toRemote], [[], []]);
});
test('sửa bên nào thì bên kia đổi theo, sửa cả hai thì bot thắng', () => {
  const moved = { ...row, start_min: 480, end_min: 540 };
  assert.equal(merge([ev], [moved], base, now).toLocal[0].op, 'upsert');
  assert.equal(merge([{ ...ev, title: 'Đi làm' }], [row], base, now).toRemote[0].op, 'update');
  assert.equal(merge([{ ...ev, title: 'Đi làm' }], [moved], base, now).toRemote[0].op, 'update');
});
test('xóa hoặc tích xong lan sang bên kia', () => {
  assert.equal(merge([ev], [], base, now).toLocal[0].op, 'remove');
  assert.equal(merge([], [row], base, now).toRemote[0].op, 'delete');
  const done = merge([ev], [{ ...row, is_done: true }], base, now);
  assert.equal(done.toLocal[0].op, 'remove');
  assert.deepEqual(merge([], [{ ...row, is_done: true }], done.base, now).toRemote, []);
});
