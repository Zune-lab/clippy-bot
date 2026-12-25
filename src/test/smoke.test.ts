// Smoke test: nạp cả giao diện rồi chạy các luồng chính (mở chat, tính toán, hỏi lịch học, đổi bạn, mở bảng chủ đề).
// Không kiểm tra hình ảnh. Mục tiêu là không có lỗi chạy và trạng thái lưu đúng.
import { test, after } from 'node:test';
import * as assert from 'node:assert';
import { bootApp, wait, type App } from './helpers/boot-app';

let app: App;
// ngày trong câu thử phải ở tương lai, nếu viết cứng thì test hỏng khi qua ngày đó
const later = new Date(Date.now() + 5 * 864e5);
const soon = `${later.getDate()}/${later.getMonth() + 1}`;
const boot = (async () => (app = await bootApp()))();
after(() => app && app.close());

const $ = (id: string) => app.win.document.getElementById(id);
const say = async (text: string, ms = 150) => {
  const input = $('in');
  input.value = text;
  $('send').click();
  await wait(ms);
};
/* bấm nút còn bấm được có đúng chữ này */
const press = async (label: string) => {
  const all = [...app.win.document.querySelectorAll('.ask button:not(:disabled)')] as any[];
  all
    .filter((b) => b.textContent === label)
    .pop()
    .click();
  await wait(200);
};
const logText = () => $('log').textContent as string;

test('nạp giao diện không lỗi và vẽ nhân vật', async () => {
  await boot;
  await wait(400); // vài khung hình + chào đầu
  assert.deepStrictEqual(app.errors, []);
  assert.ok($('flip').querySelector('canvas'), 'có canvas nhân vật');
  assert.ok(
    (app.canvasCalls.drawImage || 0) + (app.canvasCalls.putImageData || 0) > 0,
    'nhân vật đã được vẽ',
  );
});

test('bấm nhân vật thì mở khung chat có lời chào', async () => {
  await boot;
  $('actor').click();
  await wait(50);
  assert.strictEqual($('chat').hidden, false);
  assert.ok($('log').children.length > 0);
});

test('lệnh tính toán chạy không cần AI', async () => {
  await boot;
  await say('2+3*4');
  assert.match(logText(), /14/);
});

test('hỏi lịch học thì đọc từ SGU, không tự tạo việc', async () => {
  await boot;
  const asked: any[] = [];
  const answer = (e: any) => {
    const q = JSON.parse(e.detail);
    asked.push(q);
    const r = [
      {
        date: '2026-12-16',
        weekday: 'Thứ 4',
        semester_week: 15,
        classes: [{ name: 'Máy học', time: '07:00 – 09:30', room: 'A.204' }],
      },
    ];
    app.win.dispatchEvent(
      new app.win.CustomEvent('clippy-sgu-a', { detail: JSON.stringify({ id: q.id, r }) }),
    );
  };
  app.win.addEventListener('clippy-sgu-q', answer);
  await say('mai có môn gì', 400);
  app.win.removeEventListener('clippy-sgu-q', answer);
  assert.strictEqual(asked.length, 1);
  assert.strictEqual(asked[0].op, 'timetable');
  assert.match(logText(), /Máy học\n07:00 – 09:30\nPhòng A\.204/);
  assert.doesNotMatch(logText(), /Đã tạo/);
  assert.strictEqual(app.win.localStorage.getItem('clippy-evs'), null);
});

test('hỏi "ngày gần nhất có môn" thì tìm tiếp qua các ngày trống', async () => {
  await boot;
  const asked: any[] = [];
  const answer = (e: any) => {
    const q = JSON.parse(e.detail);
    asked.push(q);
    const classes = asked.length > 1 ? [{ name: 'Mạng máy tính', time: '07:00 – 09:30' }] : [];
    const r = [{ date: '2099-01-05', weekday: 'Thứ 2', classes }];
    app.win.dispatchEvent(
      new app.win.CustomEvent('clippy-sgu-a', { detail: JSON.stringify({ id: q.id, r }) }),
    );
  };
  app.win.addEventListener('clippy-sgu-q', answer);
  await say('ngày gần nhất có môn', 600);
  app.win.removeEventListener('clippy-sgu-q', answer);
  assert.strictEqual(asked.length, 2);
  assert.match(logText(), /Buổi gần nhất: Thứ 2 05\/01/);
});

test('dùng thanh tác vụ thì nhân vật nhỏ trèo lên mép, xong thì tụt xuống', async () => {
  await boot;
  const root = app.win.document.documentElement.style;
  const apply = app.win.applyAppSettings;
  apply({ docked: true, ground: 47, perch: false });
  const inBar = root.getPropertyValue('--ground');
  apply({ docked: true, ground: 47, perch: true });
  assert.strictEqual(root.getPropertyValue('--ground'), '47px');
  assert.strictEqual(app.win.document.querySelectorAll('.grip').length, 2);
  await wait(1900);
  assert.strictEqual(app.win.document.querySelectorAll('.grip').length, 2); // còn bám mép
  apply({ docked: true, ground: 47, perch: false });
  await wait(1200);
  assert.strictEqual(app.win.document.querySelectorAll('.grip').length, 0);
  assert.strictEqual(root.getPropertyValue('--ground'), inBar);
  apply({ docked: false, ground: 0 });
});

test('thêm việc thì hỏi lại rồi mới ghi vào SGU', async () => {
  await boot;
  const asked: any[] = [];
  const answer = (e: any) => {
    const q = JSON.parse(e.detail);
    asked.push(q);
    app.win.dispatchEvent(
      new app.win.CustomEvent('clippy-sgu-a', { detail: JSON.stringify({ id: q.id, r: { ok: true } }) }),
    );
  };
  app.win.addEventListener('clippy-sgu-q', answer);
  await say('thêm mai 7h-9h thi lái xe', 300);
  assert.ok(!asked.some((a) => a.op === 'add_plan'));
  await press('Bình thường');
  await press('🔵 Xanh dương');
  await press('Thêm');
  app.win.removeEventListener('clippy-sgu-q', answer);
  assert.strictEqual(asked.at(-1).op, 'add_plan');
  assert.strictEqual(asked.at(-1).args.start_min, 420);
  assert.strictEqual(asked.at(-1).args.end_min, 540);
  assert.strictEqual(asked.at(-1).args.title, 'thi lái xe');
});

test('đang chờ dạy mà ra lệnh đặt lịch thì làm lệnh, không học', async () => {
  await boot;
  await say('blorp zzz qwx', 600);
  await say(`đặt lịch ngày ${soon} 14h30 chiều đi chơi`, 600);
  assert.match(logText(), /“đi chơi” kéo dài bao lâu/);
  (
    [...app.win.document.querySelectorAll('button')].filter((x: any) => x.textContent === 'Thôi').pop() as any
  ).click();
  await wait(300);
});

test('thời lượng cộng đủ cả giờ lẫn phút', async () => {
  const asked: any[] = [];
  const answer = (e: any) => {
    const q = JSON.parse(e.detail);
    asked.push(q);
    app.win.dispatchEvent(
      new app.win.CustomEvent('clippy-sgu-a', { detail: JSON.stringify({ id: q.id, r: { ok: true } }) }),
    );
  };
  app.win.addEventListener('clippy-sgu-q', answer);
  await say(`đặt lịch ${soon} 14h30 đi chơi trong 4 tiếng 30p`, 300);
  await press('Quan trọng');
  await press('🔴 Đỏ');
  await press('Thêm');
  assert.strictEqual(asked.at(-1).args.priority, 'high');
  assert.strictEqual(asked.at(-1).args.color, '#E86C6C');
  app.win.removeEventListener('clippy-sgu-q', answer);
  assert.strictEqual(asked.at(-1).args.end_min - asked.at(-1).args.start_min, 270);
});

test('trùng lịch thì cảnh báo trước khi ghi', async () => {
  const asked: any[] = [];
  const answer = (e: any) => {
    const q = JSON.parse(e.detail);
    asked.push(q);
    const r =
      q.op === 'timetable' ? [{ classes: [{ name: 'Máy học', time: '07:00 – 09:30' }] }] : ([] as any);
    app.win.dispatchEvent(
      new app.win.CustomEvent('clippy-sgu-a', { detail: JSON.stringify({ id: q.id, r }) }),
    );
  };
  app.win.addEventListener('clippy-sgu-q', answer);
  await say('thêm mai 9h-10h đá banh quan trọng màu đỏ', 400);
  assert.match(logText(), /Trùng lịch với:\s*Máy học \(07:00 – 09:30\)/);
  await press('Thôi');
  app.win.removeEventListener('clippy-sgu-q', answer);
  assert.ok(!asked.some((a) => a.op === 'add_plan'));
});

test('ngày có môn vẫn hiện việc đã thêm; đang hỏi dở mà ra lệnh khác thì làm lệnh đó', async () => {
  const answer = (e: any) => {
    const q = JSON.parse(e.detail);
    const r =
      q.op === 'timetable'
        ? [{ date: '2026-12-18', weekday: 'Thứ 6', classes: [{ name: 'Máy học', time: '07:00 – 09:30' }] }]
        : [{ plan_date: '2026-12-18', title: 'đá banh', start_min: 900, end_min: 960 }];
    app.win.dispatchEvent(
      new app.win.CustomEvent('clippy-sgu-a', { detail: JSON.stringify({ id: q.id, r }) }),
    );
  };
  app.win.addEventListener('clippy-sgu-q', answer);
  await say('thêm mai 19h xem phim', 300);
  await say('mai có gì', 600);
  app.win.removeEventListener('clippy-sgu-q', answer);
  assert.match(logText(), /Mình bỏ việc đang thêm dở/);
  assert.match(logText(), /Máy học[\s\S]*Việc trong ngày:\s*15:00 – 16:00 {2}đá banh/);
});

test('gõ thay vì bấm ở bước hỏi và xác nhận', async () => {
  const asked: any[] = [];
  const answer = (e: any) => {
    const q = JSON.parse(e.detail);
    asked.push(q);
    const r = q.op === 'add_plan' ? { ok: true } : ([] as any);
    app.win.dispatchEvent(
      new app.win.CustomEvent('clippy-sgu-a', { detail: JSON.stringify({ id: q.id, r }) }),
    );
  };
  app.win.addEventListener('clippy-sgu-q', answer);
  await say('thêm mai 19h xem phim quan trọng màu đỏ', 200);
  await say('đến 9h', 400);
  await say('ok', 300);
  app.win.removeEventListener('clippy-sgu-q', answer);
  const added = asked.filter((a) => a.op === 'add_plan');
  assert.strictEqual(added.length, 1);
  assert.strictEqual(added[0].args.end_min, 21 * 60);
});

test('việc lặp: đúng các thứ, cùng một lần ghi nhiều dòng', async () => {
  const asked: any[] = [];
  const answer = (e: any) => {
    const q = JSON.parse(e.detail);
    asked.push(q);
    const r = q.op === 'add_plan' ? { ok: true } : ([] as any);
    app.win.dispatchEvent(
      new app.win.CustomEvent('clippy-sgu-a', { detail: JSON.stringify({ id: q.id, r }) }),
    );
  };
  app.win.addEventListener('clippy-sgu-q', answer);
  // chạy vào thứ 2 hoặc thứ 4 sau 19h thì lần hôm nay đã qua, nên còn ít hơn một lần
  const now = new Date();
  const count = [1, 3].includes(now.getDay()) && now.getHours() >= 19 ? 3 : 4;
  await say('thêm mỗi thứ 2 4 19h-20h học tiếng anh trong 2 tuần quan trọng màu đỏ', 300);
  assert.ok(logText().includes(`Lặp mỗi thứ 2, thứ 4 trong 2 tuần (${count} lần)`));
  await press('Thêm');
  app.win.removeEventListener('clippy-sgu-q', answer);
  const add = asked.find((a) => a.op === 'add_plan');
  assert.strictEqual(add.args.dates.length, count);
  assert.ok(
    add.args.dates.every((d: string) =>
      [1, 3].includes(new Date(d + 'T12:00').getDay() - 0 === 0 ? 7 : new Date(d + 'T12:00').getDay()),
    ),
  );
});

test('gõ không dấu và viết tắt vẫn hiểu: thêm lịch và hỏi lịch', async () => {
  const asked: any[] = [];
  const answer = (e: any) => {
    const q = JSON.parse(e.detail);
    asked.push(q);
    const r =
      q.op === 'add_plan'
        ? { ok: true }
        : q.op === 'timetable'
          ? [{ date: q.args.date, weekday: 'Thứ 2', classes: [] }]
          : ([] as any);
    app.win.dispatchEvent(
      new app.win.CustomEvent('clippy-sgu-a', { detail: JSON.stringify({ id: q.id, r }) }),
    );
  };
  app.win.addEventListener('clippy-sgu-q', answer);
  await say('them toi mai 7h di choi quan trong mau do', 300);
  await press('Thôi'); // hỏi thời lượng
  const day = (n: number) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return (
      d.getFullYear() +
      '-' +
      String(d.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(d.getDate()).padStart(2, '0')
    );
  };
  await say('mai co tiet gi khong', 400);
  await say('mot hoc gi', 400);
  app.win.removeEventListener('clippy-sgu-q', answer);
  const dates = asked.filter((a) => a.op === 'timetable').map((a) => a.args.date);
  assert.ok(dates.includes(day(1)) && dates.includes(day(2)), dates.join());
  assert.ok(!asked.some((a) => a.op === 'add_plan'));
});

test('không đặt lịch vào ngày đã qua', async () => {
  const asked: any[] = [];
  const answer = (e: any) => {
    const q = JSON.parse(e.detail);
    asked.push(q);
    app.win.dispatchEvent(
      new app.win.CustomEvent('clippy-sgu-a', { detail: JSON.stringify({ id: q.id, r: { ok: true } }) }),
    );
  };
  app.win.addEventListener('clippy-sgu-q', answer);
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const dm = y.getDate() + '/' + (y.getMonth() + 1);
  await say('thêm hôm qua 7h-8h họp quan trọng màu đỏ', 400);
  assert.match(logText(), /đã qua rồi nên mình không thêm/);
  await say('thêm ' + dm + ' 7h-8h họp quan trọng màu đỏ', 400);
  app.win.removeEventListener('clippy-sgu-q', answer);
  assert.ok(!asked.some((a) => a.op === 'add_plan'));
  assert.ok(!document_has_confirm());
});
function document_has_confirm() {
  return [...app.win.document.querySelectorAll('.ask button:not(:disabled)')].length > 0;
}

test('hỏi chi tiết một việc đã thêm, và xem tuần không báo trống khi có việc', async () => {
  const day = new Date();
  day.setDate(day.getDate() + 3);
  const date =
    day.getFullYear() +
    '-' +
    String(day.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(day.getDate()).padStart(2, '0');
  const answer = (e: any) => {
    const q = JSON.parse(e.detail);
    const plan = {
      plan_date: date,
      title: 'đi chơi',
      start_min: 870,
      end_min: 1140,
      priority: 'high',
      color: '#E86C6C',
    };
    const r = q.op === 'timetable' ? [{ date, weekday: 'Thứ 3', classes: [] }] : [plan];
    app.win.dispatchEvent(
      new app.win.CustomEvent('clippy-sgu-a', { detail: JSON.stringify({ id: q.id, r }) }),
    );
  };
  app.win.addEventListener('clippy-sgu-q', answer);
  await say('đưa chi tiết buổi đi chơi', 500);
  await say('tuần sau có việc gì', 500);
  app.win.removeEventListener('clippy-sgu-q', answer);
  assert.match(logText(), /đi chơi\s*(?:Thứ \d|Chủ [Nn]hật), \d\d\/\d\d, 14:30 – 19:00\s*Quan trọng · Đỏ/);
  assert.match(logText(), /Thứ 3 \d\d\/\d\d \(1\)\s*• 14:30 – 19:00 {2}đi chơi/);
  assert.match(logText(), /Không có buổi học, 1 việc/);
});

test('hiểu đúng giờ buổi, thời lượng và mức gấp khi thêm việc', async () => {
  const asked: any[] = [];
  const answer = (e: any) => {
    const q = JSON.parse(e.detail);
    asked.push(q);
    const r = q.op === 'add_plan' ? { ok: true } : q.op === 'timetable' ? [] : ([] as any);
    app.win.dispatchEvent(
      new app.win.CustomEvent('clippy-sgu-a', { detail: JSON.stringify({ id: q.id, r }) }),
    );
  };
  app.win.addEventListener('clippy-sgu-q', answer);
  // "3h chiều mai" là 15:00 (không phải 3h sáng), "1,5 tiếng" là 90 phút, "gặp khách" không phải "gấp"
  await say('thêm 3h chiều mai gặp khách 1,5 tiếng màu cam', 400);
  assert.match(logText(), /Mức quan trọng\?/);
  await press('Bình thường');
  await wait(300);
  assert.match(logText(), /gặp khách\s*\d\d\/\d\d, 15:00 – 16:30\s*Bình thường · \S+ Cam/);
  await press('Thôi');
  // "12h đêm" là 0h của ngày hôm sau
  await say('thêm 12h đêm mai quan trọng màu đỏ ăn mừng 1 tiếng', 400);
  await wait(300);
  assert.match(logText(), /ăn mừng\s*\d\d\/\d\d, 00:00 – 01:00\s*Quan trọng · \S+ Đỏ/);
  await press('Thôi');
  app.win.removeEventListener('clippy-sgu-q', answer);
  assert.ok(!asked.some((a) => a.op === 'add_plan'));
});

test('câu không phải thêm lịch thì không bị hiểu nhầm; báo đúng chỗ sai', async () => {
  const asked: any[] = [];
  const answer = (e: any) => {
    const q = JSON.parse(e.detail);
    asked.push(q);
    app.win.dispatchEvent(
      new app.win.CustomEvent('clippy-sgu-a', { detail: JSON.stringify({ id: q.id, r: [] }) }),
    );
  };
  app.win.addEventListener('clippy-sgu-q', answer);
  await say('thêm mỗi tháng 6h họp', 300);
  assert.match(logText(), /Mình chỉ lặp được/);
  await say('thêm 31/02 8h thi', 300);
  assert.match(logText(), /Ngày đó không có trên lịch/);
  await say('thêm mai 25h họp', 300);
  assert.match(logText(), /Giờ đó không hợp lệ/);
  await say('thêm mai họp', 300);
  assert.match(logText(), /Mình chưa thấy giờ/);
  await say('thêm mai 7h', 300);
  assert.match(logText(), /Việc này tên gì\?/);
  // "đặt bàn", "có gió" không phải thêm lịch hay hỏi lịch học
  const mark = logText().length; // log cộng dồn từ các test trước, chỉ xét phần mới
  await say('đặt bàn nhà hàng mai 7h tối', 300);
  assert.ok(!/Thêm vào SGU Workspace\?/.test(logText().slice(mark)));
  await press('Bỏ qua');
  await say('hôm nay có gió không', 300);
  await press('Bỏ qua');
  app.win.removeEventListener('clippy-sgu-q', answer);
  assert.ok(!asked.some((a) => a.op === 'add_plan' || a.op === 'timetable'), JSON.stringify(asked));
});

test('hỏi giờ thi thì kèm việc thi tự thêm; "hôm kia" là hai ngày trước', async () => {
  const asked: any[] = [];
  const day = new Date();
  const date =
    day.getFullYear() +
    '-' +
    String(day.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(day.getDate()).padStart(2, '0');
  const answer = (e: any) => {
    const q = JSON.parse(e.detail);
    asked.push(q);
    const r =
      q.op === 'query'
        ? [{ plan_date: date, title: 'thi lái xe', start_min: 420, end_min: 480 }]
        : q.op === 'timetable'
          ? [{ date: q.args.date, weekday: 'Thứ 2', classes: [] }]
          : ([] as any);
    app.win.dispatchEvent(
      new app.win.CustomEvent('clippy-sgu-a', { detail: JSON.stringify({ id: q.id, r }) }),
    );
  };
  app.win.addEventListener('clippy-sgu-q', answer);
  await say('mấy giờ thi lái xe', 500);
  assert.match(logText(), /Việc thi bạn đã thêm:\s*\d\d\/\d\d, 07:00 – 08:00\s*thi lái xe/);
  await say('hôm kia học gì', 400);
  app.win.removeEventListener('clippy-sgu-q', answer);
  const d = new Date();
  d.setDate(d.getDate() - 2);
  const want =
    d.getFullYear() +
    '-' +
    String(d.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(d.getDate()).padStart(2, '0');
  assert.ok(
    asked.some((a) => a.op === 'timetable' && a.args.date === want),
    JSON.stringify(asked.filter((a) => a.op === 'timetable')),
  );
});

test('đổi nhân vật và mở bảng chủ đề không lỗi', async () => {
  await boot;
  $('pet').click();
  await wait(50);
  $('thbtn').click();
  await wait(50);
  await say('đổi sang mochi', 200);
  assert.deepStrictEqual(app.errors, []);
});

test('không có lỗi chạy nào sau toàn bộ luồng', async () => {
  await boot;
  await wait(300);
  assert.deepStrictEqual(app.errors, []);
  assert.doesNotMatch(logText(), /Không gọi được AI/);
});

// Plugin nhân vật (src/characters/*) nói chuyện với giao diện qua window.CLIPPY: bọc hooks.paint, đọc pet/cur/base, ghi pk.
test('plugin Mochi bọc hooks.paint và vẽ khung dáng đi', async () => {
  await boot;
  const w = app.win;
  const api = w.CLIPPY;
  assert.ok(api && api.hooks && typeof api.hooks.paint === 'function', 'có window.CLIPPY.hooks.paint');
  assert.match(String(api.hooks.paint), /mi\|/, 'plugin mochi-pose đã bọc hooks.paint');
  w.document.getElementById('actor').click(); // đóng chat nếu đang mở, tránh nhiễu
  w.document.getElementById('pet').click();
  await wait(30);
  // Ép sang Mochi bằng lệnh chat, rồi giả lập đang đi
  const input = w.document.getElementById('in');
  if (w.document.getElementById('chat').hidden) w.document.getElementById('actor').click();
  input.value = 'đổi sang mochi';
  w.document.getElementById('send').click();
  await wait(200);
  assert.strictEqual(api.cur, 'mochi');
  api.pet.vx = 10;
  api.pet.blink = 0;
  api.pk = '';
  api.hooks.paint();
  assert.match(api.pk, /^mw\|walk\d\|0$/, 'đang đi thì dùng khung dáng đi: ' + api.pk);
  api.pet.vx = 0;
  api.pk = '';
  api.hooks.paint();
  assert.doesNotMatch(api.pk, /^mw\|/, 'đứng yên thì không dùng khung dáng đi: ' + api.pk);
  assert.match(api.pk, /^mi\|/, 'đứng yên thì dùng dáng ngồi thở: ' + api.pk);
  // đứng yên: các nhịp thở cho ra khung khác nhau (không còn là một ảnh tĩnh)
  const idle = new Set<string>();
  for (let ph = 0; ph < 8; ph++) {
    api.pet.ph = ph;
    api.pet.typed = 0;
    api.hooks.paint();
    idle.add(api.pk);
  }
  assert.ok(idle.size >= 6, 'có nhiều khung đứng yên: ' + [...idle].join(' '));
  // gõ phím: mỗi phím một khung (tay nhấn luân phiên, đầu gật), khác dáng đứng yên
  const typed = new Set<string>();
  for (let tk = 0; tk < 4; tk++) {
    api.pet.typed = Date.now();
    api.pet.tk = tk;
    api.hooks.paint();
    assert.match(api.pk, /^mt\|/, 'đang gõ thì dùng dáng gõ phím: ' + api.pk);
    typed.add(api.pk);
  }
  assert.strictEqual(typed.size, 4, 'gõ phím có 4 khung khác nhau');
  api.pet.typed = 0;
  assert.deepStrictEqual(app.errors, []);
});

test('lệnh tìm bỏ chữ thừa và nói rõ đang tìm gì', async () => {
  await boot;
  const opened: string[] = [];
  app.win.document.body.classList.add('electron');
  app.win.addEventListener('clippy-open', (e: any) => opened.push(e.detail));
  await say('tìm video của lixu_rio trên youtube');
  assert.deepStrictEqual(opened, ['search:youtube:lixu_rio']);
  assert.match(logText(), /Đang tìm “lixu_rio” trên YouTube\./);
  app.win.document.body.classList.remove('electron');
});

/* giả lập SGU có hai việc vào ngày mai; ghi lại các lệnh ghi (update_plan / delete_plan) */
function fakeSgu(asked: any[]) {
  const t = new Date();
  t.setDate(t.getDate() + 1);
  const p2 = (n: number) => String(n).padStart(2, '0');
  const tomorrow = t.getFullYear() + '-' + p2(t.getMonth() + 1) + '-' + p2(t.getDate());
  const plans = [
    { id: 'p1', plan_date: tomorrow, title: 'đi chơi', start_min: 870, end_min: 1140 },
    { id: 'p2', plan_date: tomorrow, title: 'họp nhóm', start_min: 480, end_min: 540, series_id: 's1' },
  ];
  const answer = (e: any) => {
    const q = JSON.parse(e.detail);
    asked.push(q);
    const r =
      q.op === 'update_plan' || q.op === 'delete_plan'
        ? { ok: true }
        : q.op === 'timetable'
          ? [{ date: tomorrow, weekday: 'Thứ 3', classes: [] }]
          : q.op === 'query'
            ? plans
            : [];
    app.win.dispatchEvent(
      new app.win.CustomEvent('clippy-sgu-a', { detail: JSON.stringify({ id: q.id, r }) }),
    );
  };
  app.win.addEventListener('clippy-sgu-q', answer);
  return () => app.win.removeEventListener('clippy-sgu-q', answer);
}

test('sửa việc: chọn việc, đổi giờ, hỏi lại rồi mới ghi', async () => {
  await boot;
  const asked: any[] = [];
  const stop = fakeSgu(asked);
  await say('cần chỉnh sửa ngày mai', 500);
  assert.match(logText(), /muốn sửa việc nào/);
  await press('14:30 – 19:00  đi chơi');
  await press('Đổi giờ');
  await say('16h-18h', 500);
  assert.ok(!asked.some((a) => a.op === 'update_plan'), 'chưa bấm Sửa thì chưa ghi');
  assert.match(logText(), /Giờ: 14:30 – 19:00 → 16:00 – 18:00/);
  await press('Sửa');
  stop();
  const w = asked.find((a) => a.op === 'update_plan');
  assert.deepStrictEqual(w.args, { id: 'p1', start_min: 960, end_min: 1080 });
  assert.match(logText(), /Đã sửa “đi chơi”/);
});

test('xóa việc theo tên: hỏi lại, bấm Thôi thì không xóa, bấm Xóa thì xóa đúng việc', async () => {
  await boot;
  const asked: any[] = [];
  const stop = fakeSgu(asked);
  await say('xóa việc họp nhóm mai', 500);
  assert.match(logText(), /Xóa khỏi SGU Workspace\?\s*Thứ \d \d\d\/\d\d, 08:00 – 09:00 {2}họp nhóm/);
  assert.match(logText(), /Việc lặp lại: chỉ đổi lần này/);
  await press('Thôi');
  assert.ok(!asked.some((a) => a.op === 'delete_plan'));
  await say('xóa việc họp nhóm mai', 500);
  await press('Xóa');
  stop();
  assert.deepStrictEqual(asked.find((a) => a.op === 'delete_plan').args, { id: 'p2' });
  assert.match(logText(), /Đã xóa “họp nhóm”/);
});

test('câu thêm việc có chữ "đổi" vẫn là thêm, không bị coi là sửa', async () => {
  await boot;
  const asked: any[] = [];
  const stop = fakeSgu(asked);
  await say('thêm mai 7h đổi tiền', 400);
  stop();
  assert.ok(!asked.some((a) => a.op === 'update_plan' || a.op === 'delete_plan'));
  assert.match(logText(), /Mức quan trọng|kéo dài bao lâu/);
});

test('bỏ qua nhiều việc: chọn tất cả, hỏi lại rồi mới đánh dấu xong', async () => {
  await boot;
  const asked: any[] = [];
  const stop = fakeSgu(asked);
  await say('bỏ qua việc trong hôm nay', 500);
  await press('Tất cả (2)');
  assert.ok(!asked.some((a) => a.op === 'update_plan'), 'chưa xác nhận thì chưa ghi');
  await press('Đánh dấu xong');
  stop();
  const w = asked.filter((a) => a.op === 'update_plan').map((a) => a.args);
  assert.deepStrictEqual(
    w.map((a) => a.is_done),
    [true, true],
  );
});

test('bỏ qua theo số hoặc theo tên chỉ đổi đúng việc đó', async () => {
  await boot;
  const asked: any[] = [];
  const stop = fakeSgu(asked);
  await say('bỏ qua việc hôm nay', 500);
  await say('2', 500);
  await press('Đánh dấu xong');
  await say('đánh dấu xong họp nhóm', 500);
  await press('Đánh dấu xong');
  stop();
  const ids = asked.filter((a) => a.op === 'update_plan').map((a) => a.args.id);
  assert.strictEqual(ids.length, 2);
  assert.notStrictEqual(ids[0], ids[1]);
});

test('xóa tất cả: hỏi một lần rồi xóa hết', async () => {
  await boot;
  const asked: any[] = [];
  const stop = fakeSgu(asked);
  await say('xóa tất cả việc mai', 500);
  await press('Xóa hết');
  stop();
  assert.strictEqual(asked.filter((a) => a.op === 'delete_plan').length, 2);
});
