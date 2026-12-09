// Vòng hỏi vị trí chuột (để nhân vật nhìn theo) và vòng giữ cửa sổ trên cùng
import { screen } from 'electron';
import { state } from './state';

// Gửi vị trí chuột (toạ độ trong cửa sổ) để nhân vật nhìn theo và biết khi nào chuột đang ở trên nó
// Chuột đang di chuyển: hỏi 30 lần/giây; đứng yên quá 1 giây: 10 lần/giây; quá ~10 giây: 5 lần/giây; cửa sổ đang ẩn: 2 lần/giây
// (trước đây luôn 30 lần/giây, kể cả khi không làm gì)
export function startCursorPoll(): void {
  let last = '',
    still = 0;
  const tick = () => {
    const win = state.win;
    let next = 33;
    if (win && !win.isDestroyed() && win.isVisible()) {
      const p = screen.getCursorScreenPoint(),
        b = win.getBounds();
      const x = p.x - b.x,
        y = p.y - b.y,
        k = x + ',' + y;
      if (k !== last) {
        last = k;
        still = 0;
        win.webContents.send('cursor', x, y);
      } else if (++still > 130)
        next = 200; // đứng yên hơn ~10 giây: 5 lần/giây (chuột động lại thì tức khắc về 30 lần/giây)
      else if (still > 30) next = 100;
    } else next = 500;
    setTimeout(tick, next);
  };
  tick();
}

// Giữ cửa sổ nằm trên thanh tác vụ (thanh tác vụ cũng "luôn trên cùng" nên có lúc nó giành lại)
export function startRaise(): void {
  setInterval(() => {
    const win = state.win;
    if (win && !win.isDestroyed() && win.isVisible()) win.moveTop();
  }, 1000);
}
