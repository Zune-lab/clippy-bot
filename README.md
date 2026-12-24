<div align="center">

<img src="docs/clippy-bot.png" alt="Clippy Bot" height="200">

# Clippy Bot

**Thú cưng desktop kiêm trợ lý học tập, hiểu tiếng Việt**

[![CI](https://github.com/Zune-lab/clippy-bot/actions/workflows/ci.yml/badge.svg)](https://github.com/Zune-lab/clippy-bot/actions/workflows/ci.yml)
![Electron](https://img.shields.io/badge/Electron-45-47848F?logo=electron&logoColor=white)
![Platform](https://img.shields.io/badge/platform-Windows-0078D6)

</div>

Một nhân vật pixel sống ngay trên màn hình máy tính. Hỏi một câu bình thường như `mai học gì`, bot đọc thời khóa biểu thật từ SGU Workspace và trả lời (bot không có lịch riêng; chỉ ghi vào kế hoạch ngày khi bạn đồng ý thêm, sửa hoặc xóa một việc).

## Tính năng

- **Đọc dữ liệu SGU Workspace:** thời khóa biểu, lịch thi, bài tập và hạn nộp (cần file `sgu.json` trong thư mục dữ liệu của bot)
- **Tự nhắc:** báo trước 15 phút khi sắp tới giờ học; việc trong kế hoạch ngày nhắc theo mốc đặt ở SGU Workspace (riêng từng việc, mốc thêm, bỏ qua việc đã xong)
- **Đoán ý:** gõ sai hoặc viết tắt thì gợi ý lệnh gần nhất
- **Lệnh nhanh không cần AI:** hẹn giờ, pomodoro, ghi chú, tính toán, mở web và ứng dụng
- **Giao diện liquid glass:** nút nảy kiểu lò xo, gợn sóng khi bấm, vệt sáng theo chuột
- **Thú cưng trên màn hình:** đi dạo, chớp mắt (Mochi có dáng đi và chạy như mèo), nhìn theo chuột, ngủ gật, thu nhỏ khi có cửa sổ phóng to
- **Nhiều nhân vật:** Zune (mặc định), Mochi, Ultron, Ma
- **Kiểu đầu của Zune:** tóc ngắn, đầu trọc, búi tóc, tóc nhọn, tóc dài; nói `đổi tóc búi`, `đầu trọc`, `đổi đầu` (kiểu kế tiếp) hoặc `danh sách đầu`
- **Gõ đúng tay:** bạn gõ phím nửa trái bàn phím thì nhân vật gõ tay trái, nửa phải thì tay phải (chỉ biết nửa nào, không biết phím nào)
- **Chủ đề:** theo màu chọn, ảnh hoặc hình nền; trang phục đổi theo chủ đề là tùy chọn
- **AI tùy chọn:** Claude hoặc Gemini bằng khóa API của bạn; không có khóa vẫn dùng được chế độ offline

<div align="center">
<img src="docs/mochi.gif" alt="Mochi đi và chạy" width="380">
</div>

## Cài đặt

Cần [Node.js](https://nodejs.org) 22 trở lên.

```bash
git clone https://github.com/Zune-lab/clippy-bot.git
cd clippy-bot
npm install
npm start
```

## Sử dụng

Bấm vào nhân vật để mở khung chat.

| Bạn nhắn | Bot làm |
|---|---|
| `mai học gì`, `thứ 5 học gì` | Đọc thời khóa biểu từ SGU Workspace |
| `thêm mai 7h thi lái xe` | Hỏi lại rồi thêm vào kế hoạch ngày của SGU Workspace |
| `thêm mỗi thứ 2 4 19h học tiếng anh trong 8 tuần` | Việc lặp lại, lưu một dòng `plan_series` như app lịch |
| `lịch thi`, `bài tập sắp tới` | Đọc lịch thi, việc chưa xong |
| `đổi sang mochi` | Đổi nhân vật |
| `đổi tóc búi`, `đầu trọc` | Đổi kiểu đầu của Zune |
| `hẹn giờ 10 phút`, `pomodoro` | Đếm ngược |
| `ghi chú mua pin`, `xem ghi chú` | Ghi chú nhanh |
| `2+3*4` | Tính toán |
| `mở youtube`, `tìm mèo trên google` | Mở web hoặc ứng dụng |
| `khóa máy`, `sleep`, `ngủ đông` | Khóa máy, hoặc hỏi lại rồi cho máy ngủ |
| `tắt máy`, `khởi động lại máy` | Hỏi lại rồi thực hiện sau 10 giây |
| `còn thứ 5?` (sau khi hỏi lịch) | Hỏi nối cho ngày khác |
| `làm trò` | Diễn một trò ngớ ngẩn (lúc rảnh bot cũng tự diễn) |
| `đừng quậy`, `quậy tiếp` | Tắt hoặc bật phần tự diễn lúc rảnh (vẫn nhắc lịch) |
| `/help` | Danh sách lệnh gõ tắt, gõ `/` để xem gợi ý |
| `tắt bot` | Hỏi lại rồi thoát hoặc tắt máy |

Phần kế hoạch ngày cần database của app lịch đã có `plan_series` và các hàm `planner_plans`, `planner_plan_update`, `planner_plan_delete`. Bot đọc, sửa và xóa qua các hàm này nên thấy cả việc lặp tạo trên web.

| Phím tắt | Tác dụng |
|---|---|
| `Ctrl+Alt+P` | Ẩn hoặc hiện thú cưng |
| `Ctrl+Alt+Q` | Thoát |

Chuột phải vào nhân vật hoặc biểu tượng ở khay hệ thống để chỉnh kích thước, khu vực đi dạo và tự chạy khi mở máy.

## Cấu trúc

```
src/                   # Mã nguồn TypeScript (biên dịch sang out/, không sửa trong out/)
├── main.ts            # Khởi động tiến trình chính Electron, nối các phần bên dưới
├── main/              # window, tray, ipc, cursor, hook, watcher, settings, wallpaper, system, state
├── preload.ts
├── open-list.ts       # Danh sách web/ứng dụng được phép mở
├── clippy-app.html    # Giao diện
├── characters/        # Nhân vật tùy chỉnh
├── ui/
│   ├── js/            # agent, character, pet, themes (module import/export, main.ts là điểm vào, xem docs/GIAO-DIEN.md)
│   ├── css/
└── test/              # Test ngày giờ, lệnh nhanh, và smoke test mở cả giao diện bằng jsdom
tools/                 # build.js, script dựng dữ liệu và ghi changelog
out/                   # Kết quả biên dịch (git bỏ qua)
```

## Phát triển

```bash
npm run build       # src/**/*.ts -> out/ (npm start và npm test tự chạy bước này)
npm run typecheck   # kiểm tra kiểu: main/preload (strict) và giao diện
npm run format      # định dạng lại code bằng Prettier (cấu hình trong .prettierrc.json)
npm test
```

Ghi các file vừa sửa vào CHANGELOG bằng `npm run log`.

Mỗi lần push lên `main` hoặc mở pull request, GitHub Actions tự kiểm tra cú pháp và chạy test.

Thêm nhân vật mới: xem hướng dẫn ở đầu file [`src/characters/mochi-cat.ts`](src/characters/mochi-cat.ts).

Ultron vẽ bằng hình khối trong `tools/gen-ultron.js` (sprite 40 x 64). Sửa hình khối rồi chạy `npm run ultron` để dán lại phần `rows` vào `src/characters/ultron.ts`.

## Giới hạn và lộ trình

- Bot chỉ đọc SGU Workspace. Nó chỉ ghi vào kế hoạch ngày (`daily_plans`, việc lặp ở `plan_series`) khi bạn bấm đồng ý thêm, sửa hoặc xóa MỘT việc; không đụng tới môn học, lịch thi, bài tập, và không sửa hay xóa việc đã qua
- Chưa phát hành bộ cài `.exe`

Xem [lịch sử thay đổi](CHANGELOG.md).

## Nhật ký thay đổi

Mỗi việc làm xong được ghi ở đây (bản chi tiết theo từng commit nằm trong [CHANGELOG](CHANGELOG.md)).

- **2026-12-24** Danh sách việc trong ngày đánh dấu ✓ việc đã xong; AI biết thêm cột `notify_lead_min`.
- **2026-12-24** Bot nhắc lại theo nút "hoãn" bấm bên SGU Workspace (đọc `planner_snooze` mỗi phút; việc đã xong thì không nhắc).
- **2026-12-24** Đồng bộ nhắc lịch với SGU Workspace: theo số phút riêng từng việc (hoặc cài đặt chung, mặc định 5), mốc nhắc thêm (`planner_extra_remind`), bỏ qua việc đã xong. Cập nhật thư viện (Electron 45.8, jsdom 31.3, Prettier 3.10.3; giữ TypeScript 5 và @types/node 22). Dọn đoạn tính ngày lặp lại và chú thích cũ, gộp dòng `tắt bot` trùng trong README.
- **2026-12-14** Nâng cấp AI: thêm công cụ mở app/web (`open_target`, vẫn chỉ trong danh sách cho phép), hẹn giờ đếm ngược, ghi chú (`take_note`, `list_notes`, `delete_note`) và đổi nhân vật bằng câu nói tự nhiên; Claude tra cứu web (`web_search`, tự tắt nếu tài khoản chưa bật); trí nhớ dài hơn (nhớ tới 40 điều, tự tóm tắt hội thoại cũ vào `clippy-summary`); trả lời dài hơn (4096 token) và làm việc nhiều bước hơn (tối đa 12 vòng công cụ, có hướng dẫn lập kế hoạch). Đổi ảnh README thành sprite bot `docs/clippy-bot.png` (sinh bằng `tools/gen-readme-image.js`).
- **2026-12-09** Vẽ lại Ultron theo ảnh phim (40 x 64, trước là 24 x 40): sọ nứt đỏ, mặt nạ thon, cáp hai bên má, vai tròn lộ lõi đỏ, ngực có tấm kính và dải đồng, sống lưng đèn đỏ, gối đỏ, vuốt chân. Sprite sinh từ `tools/gen-ultron.js`.
- **2026-12-09** Đổi tên nhân vật mặc định từ "Mình nhí" thành **Zune** (câu lệnh `về mình nhí` vẫn dùng được), vẽ lại tóc đen rối có mái nhọn và chẻ lệch theo ảnh Zune, đổi màu tóc sang đen, thay ảnh minh họa README bằng `docs/zune.png`.
- **2026-12-09** Zune: nhìn lên có đổi (cả dáng nhìn thẳng và nhìn nghiêng), chân xa khi đi nghiêng dùng màu quần tối thay vì màu áo, bỏ mã chết (dáng `w`, bảng `WALK`).
- **2026-12-09** Mochi: ảnh đại diện lấy từ khung đứng yên vẽ bằng code (cùng nét với lúc chạy), bộ nhớ đệm khung dáng đi và dáng đứng/gõ tự làm mới khi đổi bảng màu.
- **2026-12-09** Thêm `src/test/characters.test.ts` (kiểm điểm ảnh thật qua canvas giả `helpers/pixel-canvas.ts`): 33 test qua.

## Tác giả

Nguyễn Hải Vương ([@Zune-lab](https://github.com/Zune-lab))
