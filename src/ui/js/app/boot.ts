/* Khởi động: dựng nhân vật, áp chủ đề, chào */
setPet(cur);
updAI();
render();
applyTheme(1);
{
  waveUntil = Date.now() + 2400;
  const t = new Date().toDateString(),
    td = evs.filter((e) => e.ts > Date.now() && new Date(e.ts).toDateString() === t);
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
