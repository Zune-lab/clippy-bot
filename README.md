<div align="center">

<img src="docs/minh-nhi.png" alt="Mình nhí" height="200">

# Clippy Bot

**Thú cưng desktop kiêm trợ lý lịch, hiểu tiếng Việt**

[![CI](https://github.com/Zune-lab/clippy-bot/actions/workflows/ci.yml/badge.svg)](https://github.com/Zune-lab/clippy-bot/actions/workflows/ci.yml)
![Electron](https://img.shields.io/badge/Electron-45-47848F?logo=electron&logoColor=white)
![Platform](https://img.shields.io/badge/platform-Windows-0078D6)

</div>

Một nhân vật pixel sống ngay trên màn hình máy tính. Nhắn một câu bình thường như `2 ngày nữa họp`, bot hiểu ngày giờ và ghi vào lịch của nó.

## Tính năng

- **Đặt lịch bằng tiếng Việt:** `ngày mai`, `thứ 6`, `3 giờ chiều`, `8h rưỡi`, `9h kém 15`, `30 phút nữa`, `cuối tuần`, `15 tháng 1`, lặp hằng ngày hoặc hằng tuần
- **Lệnh nhanh không cần AI:** hẹn giờ, pomodoro, ghi chú, tính toán, mở web và ứng dụng
- **Giao diện liquid glass:** nút nảy kiểu lò xo, gợn sóng khi bấm, vệt sáng theo chuột
- **Thú cưng trên màn hình:** đi dạo, chớp mắt (Mochi có dáng đi và chạy như mèo), nhìn theo chuột, ngủ gật, thu nhỏ khi có cửa sổ phóng to
- **Nhiều nhân vật:** Mình nhí (mặc định), Mochi, Ultron, Mèo, Ma, Nấm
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
| `2 ngày nữa họp` | Tạo lịch "Họp" sau 2 ngày |
| `mai 3 giờ chiều đi học` | Tạo lịch lúc 15:00 ngày mai |
| `đổi sang mochi` | Đổi nhân vật |
| `30 phút nữa uống nước` | Nhắc sau 30 phút |
| `hẹn giờ 10 phút`, `pomodoro` | Đếm ngược |
| `ghi chú mua pin`, `xem ghi chú` | Ghi chú nhanh |
| `2+3*4` | Tính toán |
| `mở youtube`, `tìm mèo trên google` | Mở web hoặc ứng dụng |
| `/help` | Danh sách lệnh gõ tắt, gõ `/` để xem gợi ý |
| `tắt bot` | Hỏi lại rồi thoát hoặc tắt máy |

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
│   ├── js/            # agent, calendar, character, pet, themes (module import/export, main.ts là điểm vào, xem docs/GIAO-DIEN.md)
│   ├── css/
│   └── data/          # Dữ liệu màu phim (.js, chép nguyên sang out/)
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

## Giới hạn và lộ trình

- Lịch lưu trong app, chưa ghi vào lịch của hệ điều hành
- Chưa phát hành bộ cài `.exe`

Xem [lịch sử thay đổi](CHANGELOG.md).

## Tác giả

Nguyễn Hải Vương ([@Zune-lab](https://github.com/Zune-lab))
