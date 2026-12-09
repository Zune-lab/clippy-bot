/* Hiệu ứng kính: vệt sáng theo con trỏ và gợn sóng khi bấm nút */
(function () {
  const PANEL = '.agent,.aif,.cal';
  let ev = null,
    queued = false;
  document.addEventListener(
    'pointermove',
    (e) => {
      ev = e;
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        const p = ev.target.closest && ev.target.closest(PANEL);
        if (!p) return;
        const r = p.getBoundingClientRect(),
          x = ev.clientX - r.left,
          y = ev.clientY - r.top;
        const g = p._glow === undefined ? (p._glow = p.querySelector(':scope > .glow i')) : p._glow;
        if (g)
          g.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)'; // chỉ GPU dịch ảnh, không vẽ lại
        else {
          p.style.setProperty('--mx', x + 'px');
          p.style.setProperty('--my', y + 'px');
        }
      });
    },
    { passive: true },
  );
  document.addEventListener('pointerdown', (e) => {
    const tg = e.target as HTMLElement,
      b = tg.closest && tg.closest('button');
    if (!b || b.disabled || !b.closest(PANEL)) return;
    const r = b.getBoundingClientRect(),
      d = Math.max(r.width, r.height) * 2.2,
      i = document.createElement('i');
    i.className = 'ripple';
    i.style.cssText =
      'width:' +
      d +
      'px;height:' +
      d +
      'px;left:' +
      (e.clientX - r.left - d / 2) +
      'px;top:' +
      (e.clientY - r.top - d / 2) +
      'px';
    b.append(i);
    setTimeout(() => i.remove(), 650);
  });
})();
