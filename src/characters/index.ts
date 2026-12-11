/* Danh sách nhân vật tùy chỉnh. Thêm tên file mới vào đây (viết theo thứ tự muốn nạp). */
(function () {
  window.CLIPPY_CHARS = window.CLIPPY_CHARS || [];
  [
    'mochi-cat.js',
    'ultron.js',
    'hollow-sovereign.js',
    'auto-motion.js',
    'mochi-walk.js',
    'mochi-pose.js',
  ].forEach(function (f) {
    document.write('<script src="characters/' + f + '"><\/script>');
  });
})();
