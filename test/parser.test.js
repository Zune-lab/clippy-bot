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

const at = s => new Date(parse(s).ts);
const hhmm = s => [at(s).getHours(), at(s).getMinutes()];

test('hẹn theo phút và tiếng', () => {
  for (const [s, min] of [['30 phút nữa uống nước', 30], ['2 tiếng nữa họp', 120], ['1 tiếng rưỡi nữa đi', 90], ['nửa tiếng nữa gọi mẹ', 30]]) {
    assert.ok(Math.abs(parse(s).ts - Date.now() - min * 6e4) < 5000, s);
  }
  assert.strictEqual(parse('30 phút nữa nhắc uống nước').title, 'Uống nước');
});

test('thứ viết bằng chữ và cuối tuần', () => {
  assert.strictEqual(at('thứ hai họp nhóm').getDay(), 1);
  assert.strictEqual(at('thứ sáu nộp bài').getDay(), 5);
  assert.strictEqual(at('cuối tuần đi chơi').getDay(), 6);
});

test('ngày và tháng', () => {
  assert.deepStrictEqual([at('15 tháng 1 thi').getDate(), at('15 tháng 1 thi').getMonth()], [15, 0]);
  assert.strictEqual(at('ngày 20 nộp bài').getDate(), 20);
});

test('giờ kém và buổi trong ngày', () => {
  assert.deepStrictEqual(hhmm('mai họp lúc 9h kém 15'), [8, 45]);
  assert.deepStrictEqual(hhmm('tối nay gọi mẹ'), [20, 0]);
  assert.deepStrictEqual(hhmm('chiều mai đá bóng'), [15, 0]);
});
