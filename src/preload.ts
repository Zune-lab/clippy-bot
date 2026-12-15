// Cầu nối giữa trang (clippy-app.html, đã trong suốt sẵn) và app: click xuyên, nhìn theo chuột, phím, menu, lệnh tắt
const { ipcRenderer } = require('electron');

// Trang gọi tắt bot / tắt máy qua sự kiện DOM (trang và preload tách biệt nên không gọi thẳng được)
window.addEventListener('clippy-sys', (e) => {
  const w = String((e as CustomEvent).detail);
  if (w === 'quit' || w === 'shutdown') ipcRenderer.send('sys', w);
});

// Lịch thay đổi: chuyển cho main để đồng bộ
window.addEventListener('clippy-cal', (e) => ipcRenderer.send('cal-sync', String((e as CustomEvent).detail)));

// Bot hỏi dữ liệu SGU Workspace: trang gửi câu hỏi, main trả lời
window.addEventListener('clippy-sgu-q', (e) => {
  const q = JSON.parse(String((e as CustomEvent).detail));
  ipcRenderer
    .invoke('sgu-read', q.op, q.args)
    .catch((err: Error) => ({ error: err.message }))
    .then((r: unknown) =>
      window.dispatchEvent(new CustomEvent('clippy-sgu-a', { detail: JSON.stringify({ id: q.id, r }) })),
    );
});

// Thay đổi từ app lịch dội về
ipcRenderer.on('cal-remote', (_e: unknown, ops: unknown) =>
  window.dispatchEvent(new CustomEvent('clippy-remote', { detail: JSON.stringify(ops) })),
);

// Mở trang web / ứng dụng: chỉ gửi tên, main tự tra trong danh sách cho phép
window.addEventListener('clippy-open', (e) => ipcRenderer.send('open', String((e as CustomEvent).detail)));

window.addEventListener('DOMContentLoaded', () => {
  // Chỉ những vùng này bắt chuột; còn lại cho chuột xuyên xuống app bên dưới
  const HIT = '.actor, .cal, .agent, .aif, .thm';
  let ignoring = true,
    cx = -1,
    cy = -1;

  // Giữ sẵn tham chiếu, khỏi tìm lại DOM mỗi lần kiểm tra
  const flipEl = document.getElementById('flip');
  let petCv: HTMLCanvasElement | null = null;
  const canvas = () =>
    petCv && petCv.isConnected ? petCv : (petCv = document.querySelector<HTMLCanvasElement>('#flip canvas'));

  // Nhân vật chỉ bắt chuột ở những điểm ảnh có màu (dư 1 điểm ảnh cho dễ bấm); phần trong suốt của khung thì cho xuyên
  // Chỉ đọc 1 lần vùng 3x3 (trước đây 9 lần getImageData, mỗi lần là một lượt đọc ngược từ canvas)
  const petHit = () => {
    const cv = canvas();
    if (!cv) return true;
    const r = cv.getBoundingClientRect();
    if (cx < r.left || cx >= r.right || cy < r.top || cy >= r.bottom) return false;
    let u = (cx - r.left) / r.width;
    const v = (cy - r.top) / r.height;
    if (flipEl && /scaleX\(-1\)/.test(flipEl.style.transform)) u = 1 - u;
    const X = Math.floor(u * cv.width),
      Y = Math.floor(v * cv.height);
    const x0 = Math.max(0, X - 1),
      y0 = Math.max(0, Y - 1);
    const w = Math.min(cv.width, X + 2) - x0,
      h = Math.min(cv.height, Y + 2) - y0;
    if (w <= 0 || h <= 0) return false;
    try {
      const d = cv.getContext('2d')!.getImageData(x0, y0, w, h).data;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 0) return true;
      return false;
    } catch (_) {
      return true;
    } // không đọc được điểm ảnh thì cứ cho bắt chuột, tránh nhân vật không bấm được
  };

  const test = () => {
    if (cx < 0) return;
    const el = document.elementFromPoint(cx, cy);
    const hit = el && el.closest(HIT);
    const want = !(hit && (hit.matches('.actor') ? petHit() : true));
    if (want !== ignoring) {
      ignoring = want;
      ipcRenderer.send('ignore', want);
    }
  };

  ipcRenderer.on('cursor', (_e: unknown, x: number, y: number) => {
    if (x === cx && y === cy) return; // chuột đứng yên: khỏi làm gì (nhân vật đi tới thì vòng kiểm tra bên dưới lo)
    cx = x;
    cy = y;
    touch();
    test();
    // nhân vật nhìn theo chuột, kể cả khi chuột đang xuyên qua cửa sổ
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y }));
  });
  // nhân vật đi vào chỗ con trỏ đứng yên, hoặc khung chat đóng/mở dưới con trỏ (cửa sổ ẩn thì không cần)
  // Kiểm tra thưa dần: 150ms khi chuột vừa động hoặc nhân vật/khung vừa đổi, 600ms khi mọi thứ đứng yên (trước đây luôn 150ms)
  let activeUntil = 0;
  const touch = () => {
    activeUntil = performance.now() + 2000;
  };
  const actor = document.querySelector('.actor');
  const wake = new MutationObserver(touch);
  if (actor) wake.observe(actor, { attributes: true, attributeFilter: ['style', 'class'] });
  ['chat', 'aif', 'thm', 'cal']
    .map((id) => document.getElementById(id))
    .filter((p): p is HTMLElement => !!p)
    .forEach((p) => wake.observe(p, { attributes: true, attributeFilter: ['hidden', 'class'] }));
  const poll = () => {
    if (!document.hidden) test();
    setTimeout(poll, performance.now() < activeUntil ? 150 : 600);
  };
  poll();

  // Phím nhấn ở app khác: cho nhân vật gõ theo (đã tắt khi cửa sổ này đang được focus). main chỉ báo nửa bàn phím (L / R / rỗng),
  // đổi thành mã phím giả cùng bên (F = tay trái, J = tay phải, phím cách = không rõ) để giao diện xử lý giống phím thật.
  // Gõ nhanh cùng một bên thì gộp lại, tối đa ~25 lần/giây
  let lastKey = 0,
    lastSide = '';
  ipcRenderer.on('key', (_e: unknown, side: string) => {
    const n = performance.now();
    if (n - lastKey < 40 && side === lastSide) return;
    lastKey = n;
    lastSide = side;
    const code = side === 'L' ? 'KeyF' : side === 'R' ? 'KeyJ' : 'Space';
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', code }));
  });

  // Bấm ra ngoài khi đang mở khung chat/cài đặt/chủ đề: main báo sang, đóng giống phím Esc
  ipcRenderer.on('dismiss', () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));

  // Chuột phải lên nhân vật: mở menu (thoát, kích thước, ...)
  document.addEventListener('contextmenu', (e) => {
    const t = e.target as Element | null;
    if (t && t.closest && t.closest('.actor')) {
      e.preventDefault();
      ipcRenderer.send('pet-menu');
    }
  });

  // Chỉ xin focus khi có khung cần gõ chữ (chat, cài đặt AI, chủ đề); đóng hết thì trả focus cho app khác
  const panels = ['chat', 'aif', 'thm']
    .map((id) => document.getElementById(id))
    .filter((p): p is HTMLElement => !!p);
  let needFocus = false;
  const checkFocus = () => {
    const v = panels.some((p) => !p.hidden);
    if (v !== needFocus) {
      needFocus = v;
      ipcRenderer.send('need-focus', v);
    }
  };
  const mo = new MutationObserver(checkFocus);
  panels.forEach((p) => mo.observe(p, { attributes: true, attributeFilter: ['hidden'] }));
  checkFocus();

  // Hình nền máy: hỏi mỗi phút nhưng chỉ đẩy sang trang khi ảnh đổi (hoặc 5 phút một lần để chắc ăn),
  // vì chuỗi ảnh có thể rất dài và trang phải giải mã lại mỗi lần
  let lastWall = '',
    wallTick = 0,
    wallBusy = false;
  const sendWall = () => {
    if (wallBusy) return;
    wallBusy = true;
    ipcRenderer
      .invoke('wallpaper')
      .then((u: string | null) => {
        const force = ++wallTick % 5 === 0;
        if (u && (u !== lastWall || force)) {
          lastWall = u;
          window.dispatchEvent(new CustomEvent('clippy-wall', { detail: u }));
        }
      })
      .catch(() => {})
      .finally(() => {
        wallBusy = false;
      });
  };
  sendWall();
  setInterval(sendWall, 60000);

  // Lệnh từ menu khay hệ thống = bấm các nút của thanh tác vụ cũ (đang ẩn)
  ipcRenderer.on('cmd', (_e: unknown, id: string) => {
    const target = document.getElementById(id);
    if (target) target.click();
  });
});
