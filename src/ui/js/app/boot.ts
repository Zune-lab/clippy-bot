/* Khởi động: dựng nhân vật, áp chủ đề, chào */
import { pet } from '../core/state';
import { cur, setPet } from '../character/render';
import { applyTheme } from '../themes/engine';
import { say } from '../pet/behaviour';
import { updAI } from './settings';
setPet(cur);
updAI();
applyTheme(1);
{
  pet.waveUntil = Date.now() + 2400;
  setTimeout(() => say('Chào! Bấm vào mình để hỏi thời khóa biểu, lịch thi nhé.', 8000), 500);
}
