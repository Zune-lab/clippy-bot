// Test phần hiểu ngày giờ tiếng Việt
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Code chạy trong trình duyệt (không export), nên nạp bằng vm
const ctx = vm.createContext({});
for (const f of ['core/util.js', 'calendar/parser.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../src/ui/js', f), 'utf8'), ctx);
}
const { parse } = ctx;
const repOf = vm.runInContext('repOf', ctx);

const daysFromNow = ts => Math.round((new Date(ts).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5);

test('"2 ngày nữa họp"', () => {
  const r = parse('2 ngày nữa họp');
  assert.strictEqual(daysFromNow(r.ts), 2);
  assert.strictEqual(r.title, 'Họp');
});

test('"mai 3 giờ chiều" là 15:00 ngày mai', () => {
  const r = parse('mai 3 giờ chiều đi học');
  assert.strictEqual(daysFromNow(r.ts), 1);
  assert.strictEqual(new Date(r.ts).getHours(), 15);
});

test('"8h rưỡi" là 8:30', () => {
  const d = new Date(parse('mai 8h rưỡi nộp bài').ts);
  assert.deepStrictEqual([d.getHours(), d.getMinutes()], [8, 30]);
});

test('câu không có ngày giờ trả về null', () => {
  assert.strictEqual(parse('xin chào'), null);
});

test('nhận ra lịch lặp', () => {
  assert.strictEqual(repOf('mỗi ngày uống nước'), 'daily');
  assert.strictEqual(repOf('hàng tuần họp nhóm'), 'weekly');
});
