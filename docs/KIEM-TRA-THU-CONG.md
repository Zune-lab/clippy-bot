# Kiểm tra thủ công (Windows và CI)

Những phần dưới đây không chạy được trong môi trường phát triển không phải Windows và không có GitHub, nên chưa được kiểm tra tự động. Làm theo thứ tự.

## 1. Chạy bản dev trên Windows
- [ ] `npm ci` rồi `npm start`: cửa sổ hiện, nhân vật xuất hiện, không có lỗi đỏ trong DevTools (Ctrl+Shift+I).
- [ ] Chat: gõ `2+3*4`, `mai học gì` (cần `sgu.json`); bot trả lời đúng môn, giờ, phòng.
- [ ] Ultron (40 x 64, vẽ lại theo phim): `đổi sang ultron`; nhìn gần xem sọ nứt đỏ, cáp má, vai tròn, lõi ngực, gối đỏ; đứng, đi, gõ phím (tay bên gõ nhấc lên), mắt đỏ liếc theo chuột và chớp. Kiểm tra kích thước trên thanh tác vụ (thu nhỏ khi dock).
- [ ] Ảnh đại diện trong khung chat: Mochi trông giống Mochi đang chạy (không phải sprite tĩnh cũ), Ultron hiện đầu và vai.
- [ ] Mochi: đổi sang Mochi, kéo nhân vật qua lại và gõ phím; dáng đi, dáng chạy, dáng gõ hoạt động (đây là phần dựa vào `window.CLIPPY`).
- [ ] Bảng chủ đề: chọn vài phim, nền và màu đổi đúng; đóng mở lại app thì chủ đề còn.
- [ ] Mở `out/ui/app.js` trong DevTools Sources: có source map, breakpoint hoạt động.

## 2. Phần chỉ có trên Windows
- [ ] PowerShell theo dõi cửa sổ (watcher): đổi cửa sổ đang dùng, nhân vật phản ứng đúng.
- [ ] Hook phím và chuột: gõ phím thì nhân vật gõ theo; chuột lướt qua thì mắt nhìn theo.
- [ ] Gõ đúng bên: ở app khác (Notepad, trình duyệt) gõ riêng `qwert`, rồi riêng `yuiop`, rồi phím cách. Zune, Mochi, Ultron: phím nửa trái thì tay trái (trên màn hình) động, nửa phải thì tay phải, phím cách đổi tay. Thử cả lúc nhân vật vừa quay mặt trái.
- [ ] `reg query` hình nền: đổi hình nền Windows, chủ đề theo hình nền cập nhật.
- [ ] Lối tắt khởi động cùng Windows: bật và tắt trong cài đặt, kiểm tra thư mục Startup.
- [ ] Thu nhỏ xuống thanh tác vụ: nhân vật đứng giữa thanh, không lệch.

## 3. CI và đóng gói
- [ ] Đẩy lên nhánh và xem lần chạy GitHub Actions đầu tiên: `npm ci`, typecheck, `format:check`, `npm test` đều xanh (test mới cần `jsdom`).
- [ ] `npx electron-builder --win --x64 --publish never` (CI dùng thêm `--dir`): tạo được bản đóng gói và `.exe`.
- [ ] Giải nén hoặc cài `.exe`: trong gói có `out/ui/app.js`, không có `out/ui/js/**` và `out/test/**`.
- [ ] Chạy `.exe` đã cài, lặp lại mục 1 (đặc biệt Mochi và bảng chủ đề).
- [ ] Release trên GitHub: kiểm tra ghi chú release và file đính kèm.
