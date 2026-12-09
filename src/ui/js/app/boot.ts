/* Khởi động: dựng nhân vật, áp chủ đề, chào */
import { hm } from '../core/util';
import { pet, store } from '../core/state';
import { cur, setPet } from '../character/render';
import { applyTheme } from '../themes/engine';
import { render } from '../calendar/panel';
import { say } from '../pet/behaviour';
import { updAI } from './settings';
setPet(cur);
updAI();
render();
applyTheme(1);
{
  pet.waveUntil = Date.now() + 2400;
  const t = new Date().toDateString(),
    td = store.evs.filter((e) => e.ts > Date.now() && new Date(e.ts).toDateString() === t);
  setTimeout(
    () =>
      say(
        td.length
          ? 'Chào! Hôm nay bạn có ' +
              td.length +
              ' việc, sắp tới là ' +
              td[0].title +
              ' lúc ' +
              hm(td[0].ts) +
              '.'
          : 'Chào! Bấm vào mình để giao việc nhé.',
        8000,
      ),
    500,
  );
}
