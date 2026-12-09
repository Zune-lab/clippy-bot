/* Dùng lại điều đã học (trả lời hoặc chạy lệnh tắt) */
async function learnUse(t, L, mid) {
  const e = L.ex,
    st = addStep(mid ? 'Tìm câu giống đã học' : 'Nhớ lại');
  await sleep(220);
  e.n++;
  learnSave();
  if (e.alias) {
    st.done('“' + e.text + '” nghĩa là “' + e.alias + '”');
    return local(e.alias, true);
  }
  st.done(mid ? 'Giống “' + e.text + '” (' + Math.round(L.score * 100) + '%)' : 'Đã học từ trước');
  const rp = e.replies[Math.floor(Math.random() * e.replies.length)] || '…';
  say(rp);
  if (!mid) return;
  const a = await addChoice('Trả lời vậy đúng ý chưa?', ['Đúng rồi', 'Chưa đúng']);
  if (a === 'Đúng rồi') {
    learnAdd(t, { reply: rp });
    say('Mình nhớ thêm cách nói này.');
  } else if (a === 'Chưa đúng') return learnTeach(t);
  else if (a != null) return learnTaught(t, a);
}
