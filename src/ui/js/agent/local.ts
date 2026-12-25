/* Bộ não offline: hiểu lệnh khi không bật AI */
import { gag, randomGag, quietCmd } from '../pet/gag';
import { fmt, hm, ls, sh, sleep } from '../core/util';
import { chat, learnSave, pet, store } from '../core/state';
import { late } from '../core/late';
import { CH } from '../character/sprites';
import { cur } from '../character/render';
import { addAsk, addChoice, addStep, online, setChips, updBadge } from './panel';
import { addPlan, isAddPlan, parsePlan, problemText } from './add-plan';
import { donePlan, isDonePlan } from './done-plan';
import { isPlanDetail, planDetail } from './plan-find';
import { editPlan, isEditPlan } from './edit-plan';
import { isFreeTime, isSchedule, schedule } from './schedule';
import { learnFind, learnTaught } from './learning/match';
import { parseTeach, teachNow } from './learning/teach';
import { keyAnswer } from './learning/shortcuts';
import { learnUse } from './learning/use';
import { followUp } from './follow';
import { suggest } from './learning/suggest';
export async function local(s, nl?) {
  const q = s.toLowerCase().trim();
  const step = async (l, ms = 260) => {
    const st = addStep(l);
    await sleep(ms);
    return st;
  };
  if (nl) {
    if (late.isOff(s)) return late.offFlow(s);
    const pw = late.powerOf(s);
    if (pw) return late.powerFlow(pw);
    if (late.avaCmd(s) || late.extraCmd(s)) return;
  }
  if (isAddPlan(q)) {
    const p = parsePlan(s);
    if (p.problem || p.start_min == null) return late.say(problemText(p.problem || 'time'));
    return addPlan({ ...p, start_min: p.start_min });
  }
  if (isDonePlan(q)) return donePlan(s);
  if (isEditPlan(q)) return editPlan(s);
  if (isPlanDetail(q)) return planDetail(q);
  if (!nl) {
    const next = followUp(s);
    if (next) return schedule(next);
    const T = parseTeach(s);
    if (T) return teachNow(T);
    if (/^(?:học|dạy)\s+(?:lệnh|câu|cụm|phím|bạn|mày|em|mochi|bot)(?:\s|$)/iu.test(q))
      return late.say(
        'Bạn muốn mình học gì? Nói dạng “ctrl+c nghĩa là copy”, hoặc “khi mình nói chào thì trả lời xin chào sếp”, hoặc “họp nhóm = mai 8h họp nhóm”.',
      );
    if (/(quên|xóa|xoá).*(đã học|bạn học|những gì học)/u.test(q)) {
      if (!store.learned.length) return late.say('Mình chưa học gì để quên.');
      if (!(await addAsk('Quên hết ' + store.learned.length + ' câu đã học?', 'Quên hết', 'Giữ lại')))
        return late.say('Mình giữ nguyên nhé.');
      store.learned = [];
      learnSave();
      updBadge();
      return late.say('Đã quên hết. Mình bắt đầu học lại từ đầu.');
    }
    if (/học được gì|đã học gì|học những gì|bạn học/u.test(q)) {
      const st = await step('Đọc bộ nhớ học');
      st.done(store.learned.length + ' câu');
      if (!store.learned.length)
        return late.say('Mình chưa học câu nào. Nói gì đó mình chưa biết, rồi dạy mình nhé.');
      const rc = store.learned
        .slice(-4)
        .reverse()
        .map((e) => '“' + e.text + '”' + (e.alias ? ' là lệnh “' + e.alias + '”' : ''))
        .join(', ');
      return late.say(
        'Mình đã học ' +
          store.learned.length +
          ' câu. Gần nhất: ' +
          rc +
          '. Nói “quên những gì đã học” nếu muốn xóa.',
      );
    }
    if (isFreeTime(q)) return schedule(q); // đứng trước phần tự học: câu dạy nhầm không che được lệnh này
    const L0 = learnFind(s);
    if (L0 && L0.score >= 0.85) return learnUse(s, L0, false);
    const ka = s.length <= 60 && keyAnswer(s);
    if (ka) return late.say(ka);
  }
  if (/^(hi|hello|hey|alo|chào|xin chào|yo)(\s|$|[!.,?])/u.test(q)) {
    pet.waveUntil = Date.now() + 2000;
    setChips(['Hôm nay học gì', 'Mai học gì', 'Lịch thi']);
    return gag('hello');
  }
  if (/^(thử|dùng|bật)\s*(lại\s*)?ai(\s*lại)?$|^ai\s*lại$/u.test(q)) {
    chat.aiDown = 0;
    late.go.off = 0;
    updBadge();
    return late.say(
      store.ai.key
        ? online()
          ? 'Ok, câu sau mình thử gọi AI lại.'
          : 'Máy đang offline nên chưa gọi AI được.'
        : 'Bạn chưa nhập khóa AI ở nút “AI” nhé.',
    );
  }
  if (/làm được gì|giúp được gì|biết làm gì|hướng dẫn|^help$|bạn là ai|mày là ai/u.test(q)) {
    setChips(['Hôm nay học gì', 'Lịch thi', 'Bạn học được gì']);
    return late.say(
      'Mình là ' +
        CH[cur].name +
        ', trợ lý sống trên màn hình. Hỏi “mai học gì”, “thứ 5 học gì”, “lịch thi”, “bài tập sắp tới”. Câu nào mình chưa biết thì bạn dạy một lần là mình nhớ.',
    );
  }
  if (/^(tạm biệt|bye|goodbye|ngủ ngon|chào nhé)/u.test(q)) return gag('hello');
  if (/khỏe không|khoẻ không|thế nào rồi|dạo này sao/u.test(q)) return gag('flex');
  if (/cảm ơn|cám ơn|thanks|thank/u.test(q)) {
    pet.cheerUntil = Date.now() + 1500;
    return gag('love');
  }
  if (/nhớ gì|biết gì về mình|ghi nhớ gì/u.test(q)) {
    const st = await step('Đọc trí nhớ');
    st.done(store.facts.length + ' điều đã nhớ');
    return late.say(
      store.facts.length
        ? 'Mình nhớ: ' + store.facts.join('; ') + '.'
        : 'Mình chưa nhớ gì về bạn. Nói “nhớ rằng …” để mình ghi lại.',
    );
  }
  if (/^(nhớ|ghi nhớ)(\s+rằng|\s+là)?\s+(.+)/u.test(q)) {
    const f = s.replace(/^(nhớ|ghi nhớ)(\s+rằng|\s+là)?\s+/iu, '').slice(0, 120);
    const st = await step('Ghi nhớ');
    if (f && !store.facts.includes(f)) {
      store.facts.push(f);
      store.facts = store.facts.slice(-20);
      ls.set('clippy-facts', store.facts);
    }
    st.done('Đã ghi nhớ');
    return gag('bonk');
  }
  // chỉ khi đang hỏi giờ/ngày hiện tại; "mấy giờ thi lái xe", "mấy giờ họp nhóm" là hỏi một việc, không phải đồng hồ
  if (
    /^(?:bây giờ|giờ|hiện tại|hôm nay|nay)?\s*(?:là\s*)?(?:mấy giờ|ngày mấy|thứ mấy)(?:\s+(?:rồi|vậy|thế|nhỉ|ạ|đấy|ta))*\s*[?!.]*$|bây giờ là/u.test(
      q,
    )
  ) {
    const n = Date.now();
    return late.say('Bây giờ là ' + hm(n) + ', ' + fmt(n).split(',')[0] + ' ' + sh(n).split(' lúc')[0] + '.');
  }
  if (quietCmd(q)) return;
  if (/^(làm trò|diễn|quậy)( đi)?$/u.test(q)) return randomGag();
  if (isSchedule(q)) return schedule(q);
  if (nl) {
    setChips(['Hôm nay học gì', 'Lịch thi']);
    return late.say('Lệnh đó mình chưa hiểu. Thử dạy lại bằng một lệnh khác nhé.');
  }
  const L = learnFind(s);
  if (L && L.score >= 0.5) return learnUse(s, L, true);
  const sug = suggest(s);
  const opt = sug ? [sug, 'Bỏ qua'] : ['Bỏ qua'];
  const st = await step('Tìm trong những gì đã học');
  st.fail('Chưa gặp câu này');
  const a = await addChoice(
    sug
      ? 'Ý bạn là “' + sug + '”? Bấm để mình làm và nhớ luôn, hoặc gõ câu trả lời để dạy mình.'
      : 'Mình chưa biết trả lời “' + s + '”. Bạn gõ câu trả lời để dạy mình, hoặc chọn:',
    opt,
  );
  if (a == null || a === 'Bỏ qua') return gag('nope');
  if (a === sug) return learnTaught(s, '= ' + sug);
  // đang chờ dạy mà người dùng ra lệnh khác thì làm lệnh đó, không học nó làm câu trả lời
  const b = String(a).toLowerCase().trim();
  if (isAddPlan(b) || isDonePlan(b) || isEditPlan(b) || isSchedule(b) || /học được gì|quên.*đã học/u.test(b))
    return local(String(a));
  return learnTaught(s, a);
}
late.local = local;
