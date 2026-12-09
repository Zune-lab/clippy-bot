/* Dùng lại điều đã học (trả lời hoặc chạy lệnh tắt) */
import { sleep } from '../../core/util';
import { learnSave } from '../../core/state';
import { late } from '../../core/late';
import { addChoice, addStep } from '../panel';
import { learnAdd, learnTaught, learnTeach } from './match';
export async function learnUse(t, L, mid) {
  const e = L.ex,
    st = addStep(mid ? 'Tìm câu giống đã học' : 'Nhớ lại');
  await sleep(220);
  e.n++;
  learnSave();
  if (e.alias) {
    st.done('“' + e.text + '” nghĩa là “' + e.alias + '”');
    return late.local(e.alias, true);
  }
  st.done(mid ? 'Giống “' + e.text + '” (' + Math.round(L.score * 100) + '%)' : 'Đã học từ trước');
  const rp = e.replies[Math.floor(Math.random() * e.replies.length)] || '…';
  late.say(rp);
  if (!mid) return;
  const a = await addChoice('Trả lời vậy đúng ý chưa?', ['Đúng rồi', 'Chưa đúng']);
  if (a === 'Đúng rồi') {
    learnAdd(t, { reply: rp });
    late.say('Mình nhớ thêm cách nói này.');
  } else if (a === 'Chưa đúng') return learnTeach(t);
  else if (a != null) return learnTaught(t, a);
}
