# Cấu trúc giao diện (src/ui/js)

## Nạp và build
- Mã giao diện viết bằng module `import/export`. Điểm vào là `src/ui/js/main.ts`: file này import các file theo đúng thứ tự chạy lúc khởi động. Thêm file mới thì thêm một dòng import vào đó.
- `tools/build.js` dùng esbuild gom `main.ts` thành một file `out/ui/app.js` (IIFE) và nạp bằng một thẻ `<script>`, nên không phải cấu hình CORS hay CSP cho module trên `file://`.
- Mỗi file `ui/js` cũng được chuyển riêng sang CommonJS trong `out/ui/js/` chỉ để test import trực tiếp. Các file này không dùng lúc chạy và electron-builder bỏ qua.
- Trong `clippy-app.html`, dữ liệu phim (`film-db`, `film-looks-ai`) nạp trước `app.js`; plugin nhân vật (`characters/index.js`) cũng nạp trước.

## Trạng thái dùng chung (core/state.ts và vài file khác)
Không dùng biến toàn cục rời. Các file khác đọc và ghi qua object có tên:
- `store`: dữ liệu được lưu (`evs`, `ai`, `hist`, `facts`, `learned`)
- `chat`: lượt chat đang chạy (`busy`, `ctl`, `pending`, `fresh`, `choiceRes`, `aiDown`, `turnTools`)
- `pet`: vị trí và hoạt ảnh nhân vật (`x`, `tx`, `vx`, `dir`, `blink`, `eyeX`, `eyeY`...)
- `costume` (character/sprites.ts) và `themeState` (themes/palette.ts)

## Hàm gọi ngược về file nạp sau: `late`
File nạp trước cần gọi hàm của file nạp sau thì gọi qua `late.tên` (core/late.ts). File nạp sau tự đăng ký ngay dưới chỗ khai báo (`late.say = say;`). Chỉ được gọi lúc chạy, không gọi lúc nạp. Nhờ vậy không có import tiến hay vòng import, và thứ tự chạy khi khởi động giữ nguyên như bản script cũ.

## Hợp đồng với plugin nhân vật: `window.CLIPPY`
Plugin trong `src/characters/` là script riêng nạp trước bundle, không import được. Chúng đọc `window.CLIPPY` (app/plugin-api.ts) trong sự kiện `load`:
`CH`, `A`, `clip`, `RM`, `pet`, `paintEyes`, `cur` và `base` (chỉ đọc), `pk` (đọc và ghi), `hooks.paint` (plugin bọc hàm này để vẽ dáng riêng), `ava` (id nhân vật → hàm trả về canvas khung đứng yên để làm ảnh đại diện) và `redrawAva` (vẽ lại ảnh đại diện sau khi đăng ký `ava`).
Cần cho plugin dùng thêm gì thì thêm vào `plugin-api.ts` và `globals.d.ts`. `smoke.test.ts` có một bài kiểm tra riêng cho Mochi.

## Test
- `parser.test.ts`, `commands.test.ts`: import trực tiếp module thuần (`calendar/parser`, `commands/calc`).
- `characters.test.ts`: kiểm điểm ảnh thật của Mình nhí (`me()`), dữ liệu Ultron, ảnh đại diện và bộ nhớ đệm của Mochi, bằng canvas giả có bộ đệm (`helpers/pixel-canvas.ts`).
- `smoke.test.ts`: mở cả `clippy-app.html` bằng jsdom (canvas, localStorage, `document.write` được giả lập) rồi chạy các luồng chính. Không kiểm tra hình ảnh.
