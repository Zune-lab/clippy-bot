/* Bộ não offline: hiểu lệnh khi không bật AI */
async function local(s, nl?) {
  const q = s.toLowerCase().trim();
  let m;
  const step = async (l, ms = 260) => {
    const st = addStep(l);
    await sleep(ms);
    return st;
  };
  if (pending) {
    const r = parse(s);
    if (r && !/^(thôi|hủy|huỷ)/u.test(q)) {
      const st = await step('Ghép giờ cho “' + pending + '”');
      const e = addEv({
        title: cap(pending),
        ts: r.ts,
        repeat: repOf(q),
        remind: r.relative ? 0 : undefined,
      });
      pending = null;
      st.done('Đã tạo “' + e.title + '”');
      addCard(e);
      return report(e, r);
    }
    pending = null;
  }
  if (nl) {
    if (isOff(s)) return offFlow();
    if (avaCmd(s) || extraCmd(s)) return;
  }
  if (!nl) {
    const T = parseTeach(s);
    if (T) return teachNow(T);
    if (/^(?:học|dạy)\s+(?:lệnh|câu|cụm|phím|bạn|mày|em|mochi|bot)(?:\s|$)/iu.test(q))
      return say(
        'Bạn muốn mình học gì? Nói dạng “ctrl+c nghĩa là copy”, hoặc “khi mình nói chào thì trả lời xin chào sếp”, hoặc “họp nhóm = mai 8h họp nhóm”.',
      );
    if (/(quên|xóa|xoá).*(đã học|bạn học|những gì học)/u.test(q)) {
      if (!learned.length) return say('Mình chưa học gì để quên.');
      if (!(await addAsk('Quên hết ' + learned.length + ' câu đã học?', 'Quên hết', 'Giữ lại')))
        return say('Mình giữ nguyên nhé.');
      learned = [];
      learnSave();
      updBadge();
      return say('Đã quên hết. Mình bắt đầu học lại từ đầu.');
    }
    if (/học được gì|đã học gì|học những gì|bạn học/u.test(q)) {
      const st = await step('Đọc bộ nhớ học');
      st.done(learned.length + ' câu');
      if (!learned.length) return say('Mình chưa học câu nào. Nói gì đó mình chưa biết, rồi dạy mình nhé.');
      const rc = learned
        .slice(-4)
        .reverse()
        .map((e) => '“' + e.text + '”' + (e.alias ? ' là lệnh “' + e.alias + '”' : ''))
        .join(', ');
      return say(
        'Mình đã học ' +
          learned.length +
          ' câu. Gần nhất: ' +
          rc +
          '. Nói “quên những gì đã học” nếu muốn xóa.',
      );
    }
    const L0 = learnFind(s);
    if (L0 && L0.score >= 0.85) return learnUse(s, L0, false);
    const ka = s.length <= 60 && keyAnswer(s);
    if (ka) return say(ka);
  }
  if (/^(hi|hello|hey|alo|chào|xin chào|yo)(\s|$|[!.,?])/u.test(q)) {
    const t = new Date().toDateString(),
      td = evs.filter((e) => e.ts > Date.now() && new Date(e.ts).toDateString() === t);
    waveUntil = Date.now() + 2000;
    setChips(['Hôm nay có gì', 'Mình rảnh lúc nào']);
    return say(
      td.length
        ? 'Chào! Hôm nay bạn còn ' +
            td.length +
            ' việc, sắp tới là “' +
            td[0].title +
            '” lúc ' +
            hm(td[0].ts) +
            '.'
        : 'Chào! Hôm nay bạn chưa có việc nào. Muốn mình thêm gì không?',
    );
  }
  if (/^(thử|dùng|bật)\s*(lại\s*)?ai(\s*lại)?$|^ai\s*lại$/u.test(q)) {
    aiDown = 0;
    go.off = 0;
    updBadge();
    return say(
      ai.key
        ? online()
          ? 'Ok, câu sau mình thử gọi AI lại.'
          : 'Máy đang offline nên chưa gọi AI được.'
        : 'Bạn chưa nhập khóa AI ở nút “AI” nhé.',
    );
  }
  if (/làm được gì|giúp được gì|biết làm gì|hướng dẫn|^help$|bạn là ai|mày là ai/u.test(q)) {
    setChips(['Hôm nay có gì', 'Mình rảnh lúc nào', 'Bạn học được gì']);
    return say(
      'Mình là ' +
        CH[cur].name +
        ', trợ lý lịch sống trên màn hình. Nói “mai 8h họp nhóm”, “thứ 6 lúc 3 giờ chiều nộp bài”, “dời họp sang 3h chiều mai”, “hôm nay có gì”. Câu nào mình chưa biết thì bạn dạy một lần là mình nhớ.',
    );
  }
  if (/^(tạm biệt|bye|goodbye|ngủ ngon|chào nhé)/u.test(q))
    return say('Tạm biệt nhé. Có việc gì cứ gọi mình.');
  if (/khỏe không|khoẻ không|thế nào rồi|dạo này sao/u.test(q))
    return say('Mình ổn, đang canh lịch cho bạn đây.');
  if (/cảm ơn|cám ơn|thanks|thank/u.test(q)) {
    cheerUntil = Date.now() + 1500;
    return say('Không có gì. Cần gì cứ giao mình.');
  }
  if (/nhớ gì|biết gì về mình|ghi nhớ gì/u.test(q)) {
    const st = await step('Đọc trí nhớ');
    st.done(facts.length + ' điều đã nhớ');
    return say(
      facts.length
        ? 'Mình nhớ: ' + facts.join('; ') + '.'
        : 'Mình chưa nhớ gì về bạn. Nói “nhớ rằng …” để mình ghi lại.',
    );
  }
  if (/^(nhớ|ghi nhớ)(\s+rằng|\s+là)?\s+(.+)/u.test(q)) {
    const f = s.replace(/^(nhớ|ghi nhớ)(\s+rằng|\s+là)?\s+/iu, '').slice(0, 120);
    const st = await step('Ghi nhớ');
    if (f && !facts.includes(f)) {
      facts.push(f);
      facts = facts.slice(-20);
      ls.set('clippy-facts', facts);
    }
    st.done('Đã ghi nhớ');
    return say('Mình nhớ rồi: ' + f);
  }
  if (/mấy giờ|bây giờ là|ngày mấy|thứ mấy/u.test(q)) {
    const n = Date.now();
    return say('Bây giờ là ' + hm(n) + ', ' + fmt(n).split(',')[0] + ' ' + sh(n).split(' lúc')[0] + '.');
  }
  if (/^(xóa|xoá)\s+(hết|tất cả)/u.test(q)) {
    if (!evs.length) return say('Lịch đang trống rồi.');
    const ok = await addAsk('Xóa hết ' + evs.length + ' việc?', 'Xóa hết', 'Giữ lại');
    if (!ok) return say('Mình giữ nguyên nhé.');
    evs = [];
    save();
    render();
    return say('Đã xóa hết lịch.');
  }
  if ((m = q.match(/^(?:dời|dời|đổi|chuyển|hoãn|lùi)\s+(.+?)\s+(?:sang|qua|tới|đến|lúc|vào)\s+(.+)$/u))) {
    const st = await step('Tìm “' + m[1] + '”'),
      f = findEv(m[1]);
    if (!f.length) {
      st.fail('Không thấy việc nào khớp');
      return say('Mình không thấy việc nào tên như vậy.');
    }
    if (f.length > 1) {
      st.fail('Có ' + f.length + ' việc khớp');
      f.slice(0, 4).forEach(addCard);
      return say('Bạn muốn dời việc nào? Nói rõ hơn nhé.');
    }
    const r = parse(m[2]);
    if (!r) {
      st.fail('Không hiểu thời gian mới');
      return say('Dời sang khi nào? Ví dụ: sang 3h chiều mai.');
    }
    const e = f[0],
      o = new Date(e.ts),
      n = new Date(r.hasDay ? r.ts : e.ts);
    if (r.hasTime) {
      const rt = new Date(r.ts);
      n.setHours(rt.getHours(), rt.getMinutes(), 0, 0);
    } else n.setHours(o.getHours(), o.getMinutes(), 0, 0);
    e.ts = n.getTime();
    e.done = 0;
    evs.sort((a, b) => a.ts - b.ts);
    save();
    fresh = e;
    pushCal();
    st.done('Đã dời “' + e.title + '”');
    addCard(e);
    return report(e, { hasTime: true });
  }
  if ((m = q.match(/^(?:xóa|xoá|hủy|huỷ|bỏ)\s+(.+)$/u))) {
    const st = await step('Tìm “' + m[1] + '”'),
      f = findEv(m[1]);
    if (!f.length) {
      st.fail('Không thấy việc nào khớp');
      return say('Mình không thấy việc nào tên như vậy.');
    }
    if (f.length > 1) {
      st.fail('Có ' + f.length + ' việc khớp');
      f.slice(0, 4).forEach(addCard);
      return say('Bạn muốn xóa việc nào? Nói rõ hơn nhé.');
    }
    st.done('Thấy 1 việc');
    addCard(f[0]);
    if (!(await addAsk('Xóa “' + f[0].title + '”?', 'Xóa', 'Giữ lại'))) return say('Ok, mình giữ lại.');
    evs.splice(evs.indexOf(f[0]), 1);
    save();
    render();
    return say('Đã xóa.');
  }
  if (/rảnh|trống giờ|gợi ý/u.test(q)) {
    const st = await step('Tìm giờ rảnh');
    let off = /mai/.test(q) ? 1 : 0,
      sl = freeSlots(off);
    if (!sl.length && off === 0) {
      off = 1;
      sl = freeSlots(1);
    }
    st.done(sl.length ? 'Có ' + sl.length + ' khoảng rảnh' : 'Không còn khoảng rảnh');
    return say(
      sl.length
        ? (off ? 'Ngày mai' : 'Hôm nay') + ' bạn rảnh: ' + slotTxt(sl) + '. Muốn mình đặt việc vào đó không?'
        : 'Hai ngày tới kín lịch rồi.',
    );
  }
  if (/^(xem )?(lịch|việc)(\s|$)|có gì|có việc|việc gì|còn gì|sắp tới/u.test(q)) {
    const st = await step('Đọc lịch'),
      L = listFrom(q);
    st.done(L.items.length ? L.items.length + ' việc ' + L.lab : 'Trống ' + L.lab);
    L.items.slice(0, 5).forEach(addCard);
    if (!cal.hidden) render();
    return say(
      L.items.length
        ? 'Bạn có ' +
            L.items.length +
            ' việc ' +
            L.lab +
            (L.items.length > 5 ? ', mình chỉ hiện 5 việc đầu.' : '.')
        : 'Bạn chưa có việc nào ' + L.lab + '.',
    );
  }
  const r = parse(s);
  if (r) {
    const st = await step('Tạo việc');
    const e = addEv({ title: r.title, ts: r.ts, repeat: repOf(q), remind: r.relative ? 0 : undefined });
    st.done('Đã tạo “' + e.title + '”');
    addCard(e);
    return report(e, r);
  }
  if (nl) {
    setChips(['Hôm nay có gì', 'Mình rảnh lúc nào']);
    return say('Lệnh đó mình chưa hiểu. Thử dạy lại bằng một lệnh khác nhé.');
  }
  const L = learnFind(s);
  if (L && L.score >= 0.5) return learnUse(s, L, true);
  const isQ = /\?$|^(ai|gì|sao|tại sao|như thế nào|là gì|bao nhiêu|ở đâu)(\s|$)/u.test(q);
  const opt = !isQ && s.length <= 60 ? ['Là việc cần nhớ', 'Bỏ qua'] : ['Bỏ qua'];
  const st = await step('Tìm trong những gì đã học');
  st.fail('Chưa gặp câu này');
  const a = await addChoice(
    'Mình chưa biết trả lời “' + s + '”. Bạn gõ câu trả lời để dạy mình, hoặc chọn:',
    opt,
  );
  if (a == null || a === 'Bỏ qua') return say('Ok, mình bỏ qua.');
  if (a === 'Là việc cần nhớ') {
    pending = s.trim();
    return say('Mình ghi “' + cap(pending) + '” nhé, nhưng khi nào? Ví dụ: mai 8h, thứ 6 lúc 3 giờ chiều.');
  }
  return learnTaught(s, a);
}
