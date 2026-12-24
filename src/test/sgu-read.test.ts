import { test } from 'node:test';
import * as assert from 'node:assert';
import { exams, examIso, timetable, planRange, toSeries } from '../main/sgu-read-core';

const subs = [
  { name: 'Giải tích', day: 3, time_slot: 'Tiết 1-3', weeks: '--xxxxxxxx', room: 'A101' },
  { name: 'Vật lý', day: 3, time_slot: 'Tiết 6-8', exact_time: '13:00 -> 15:50', weeks: '' },
  { name: 'Lập trình', day: 4, time_slot: 'Tiết 3-5' },
];
const today = new Date(2026, 11, 14); // Thứ 2 14/12/2026

test('tính đúng tuần học, thứ và sắp theo giờ', () => {
  // kỳ bắt đầu 30/11 -> 15/12 (Thứ 3) là tuần 3 (index 2)
  const [d] = timetable(subs, '2026-11-30', '2026-12-15', 1, today);
  assert.equal(d.weekday, 'Thứ 3');
  assert.equal(d.semester_week, 3);
  assert.deepEqual(
    d.classes.map((c) => c.time),
    ['07:00 – 09:50', '13:00 – 15:50'],
  );
});
test('tuần nghỉ thì môn không hiện, tuần chưa nhập thì học mọi tuần', () => {
  const [d] = timetable(subs, '2026-11-30', '2026-12-08', 1, today); // tuần 2 (index 1): "-" nghỉ
  assert.deepEqual(
    d.classes.map((c) => c.name),
    ['Vật lý'],
  );
});
test('không có ngày bắt đầu kỳ thì lấy tuần hiện tại làm tuần 1; xem nhiều ngày', () => {
  const r = timetable(subs, null, '2026-12-14', 3, today);
  assert.deepEqual(
    r.map((d) => d.weekday),
    ['Thứ 2', 'Thứ 3', 'Thứ 4'],
  );
  assert.equal(r[0].semester_week, 1);
});
test('lịch thi: hiểu nhiều kiểu ngày, bỏ kỳ thi đã qua, xếp theo ngày', () => {
  assert.equal(examIso('25/12/2026'), '2026-12-25');
  assert.equal(examIso('5-1-27'), '2027-01-05');
  assert.equal(examIso('abc'), null);
  const rows = [
    { subject_name: 'B', exam_date: '05/01/2027' },
    { subject_name: 'A', exam_date: '10/12/2026' },
    { subject_name: 'C', exam_date: '20/12/2026', exam_time: '07:30' },
  ];
  assert.deepEqual(
    exams(rows, '2026-12-14', true).map((e) => e.subject),
    ['C', 'B'],
  );
  assert.equal(exams(rows, '2026-12-14', false).length, 3);
});

test('việc lặp gộp thành 1 chuỗi, ngày bị bỏ ghi vào skip_dates', () => {
  assert.deepStrictEqual(toSeries(['2027-01-04', '2027-01-06', '2027-01-13']), {
    start_date: '2027-01-04',
    end_date: '2027-01-13',
    repeat_rule: 'weekly:1,3',
    skip_dates: ['2027-01-11'],
  });
});

test('khoảng ngày cho planner_plans lấy từ bộ lọc', () => {
  assert.deepStrictEqual(planRange({ plan_date: '2027-01-04' }), {
    p_from: '2027-01-04',
    p_to: '2027-01-04',
  });
  assert.deepStrictEqual(planRange({}, {}), {});
});
