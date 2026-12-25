# Lịch sử thay đổi

## Nhật ký thay đổi

### 
2026-12-08 18:59
- sửa: `src/characters/index.js`
- thêm: `src/characters/mochi-walk.js`

### 
2026-12-08 18:55
- sửa: `tools/log-change.ps1`
- xóa: `tools/gemini-hi.json`

### 
2026-12-08 18:51
Áp bản cập nhật Mochi (thư mục characters), xóa khối code bị lặp trong clippy-app.html, thêm characters/auto-motion.js tự tạo chuyển động đi và gõ

### 2026-11-27

1. **Bàn hướng đi**: chọn làm app chạy local; nâng cấp AI bằng tool calling (tạo/xem/sửa/xóa lịch, nhắc việc, trí nhớ) và hỏi xác nhận trước việc quan trọng.
2. **Demo v1** (`clippy-demo.html`): cửa sổ kiểu retro, Clippy đi lại, ô chat, bộ hiểu ngày giờ tiếng Việt, danh sách việc.
3. **Demo v2** (`clippy-demo-v2.html`): làm lại giao diện sau khi tham khảo các skill thiết kế nhiều sao (Anthropic frontend-design, UI/UX Pro Max, Vercel Web Design Guidelines):
   - Bố cục thanh lịch 7 ngày, việc hiện thành vé có kẹp giấy ghim, rơi xuống đúng ngày khi vừa thêm.
   - Thanh nhắn tin kính mờ ở dưới cùng, nút gợi ý cuộn ngang.
   - Clippy vẽ lại: viền, màu bạc chuyển sắc, lông mày, bóng dưới chân, bong bóng thoại có đuôi, nghiêng đầu "suy nghĩ" trước khi trả lời.
   - Font Be Vietnam Pro, chế độ sáng và tối, nút bấm tối thiểu 44px, viền focus bàn phím, giảm chuyển động nếu máy yêu cầu, bỏ emoji.
4. **README** (file này): bắt đầu ghi lại mỗi thay đổi theo yêu cầu.
5. **Demo v3** (`clippy-demo-v3.html`): làm lại giao diện vì v2 trông quá "AI" (nền gradient, thẻ kính mờ, màu tím xanh, nút viên thuốc). Đọc lại skill frontend-design, lập kế hoạch rồi tự rà lại, bỏ hướng "sổ lịch báo giấy" vì trùng các kiểu mặc định. Hướng mới lấy từ đồ văn phòng, đúng chất Clippy:
   - Nền là **tấm lót bàn màu xanh lục**, lịch tuần in trên một tờ giấy đặt lên bàn.
   - Việc hiện thành **giấy nhớ** nghiêng nhẹ mỗi tờ một góc, ghim bằng kẹp giấy. Màu giấy có nghĩa: vàng là hôm nay, hồng là trong 3 ngày tới, xanh là xa hơn (có chú thích ở góc trang).
   - Thêm việc thì giấy nhớ **dán "bẹt" xuống** đúng ngày; hôm nay được tô bằng bút dạ quang.
   - Clippy to hơn, đi dọc mép bàn; bong bóng thoại kiểu Office cũ, chữ viết tay (Patrick Hand); phần còn lại dùng Be Vietnam Pro.
   - Ô nhắn là một dải giấy ở mép bàn, nút đổi thành "Ghim". Bỏ blur, gradient trang trí, nút viên thuốc. Vẫn giữ nút tối thiểu 44px, viền focus rõ, chế độ sáng/tối, giảm chuyển động.
   - Đây là file để tải về (không đăng online); mở bằng trình duyệt, cần mạng để tải font.

6. **Làm rõ hướng**: các file HTML chỉ là bản xem giao diện. Bản thật sẽ là app **Electron** (cửa sổ trong suốt, không viền, luôn nằm trên cùng, click xuyên qua vùng trống). Để phản ứng khi gõ phím ở mọi app (như con mèo trên Steam) cần bắt phím toàn hệ thống, ví dụ thư viện `uiohook-napi`. Trên Mac phải cấp quyền Accessibility cho app. Chưa viết code cho phần này.

7. **Demo v4** (`clippy-demo-v4.html`): đổi giao diện sang dạng **thú cưng desktop**, không còn là trang web đầy màn hình:
   - Giả lập một màn hình máy tính (nền xanh lục, một cửa sổ app khác, thanh tác vụ có nút "Lịch" và đồng hồ). Trên máy thật chỉ còn Clippy và các giấy nhớ, phần còn lại là màn hình của bạn.
   - Clippy đi dọc mép thanh tác vụ. Bấm vào Clippy thì hiện một **giấy nhớ vàng** để nhắn việc (nút "Ghim"), Clippy đứng yên chờ.
   - Nhắn xong thì **tờ lịch tuần** tự mở ở góc phải, giấy nhớ mới dán xuống đúng ngày. Lịch cũng mở bằng nút "Lịch" ở thanh tác vụ hoặc gõ "lịch". Bấm Esc để đóng.
   - **Gõ phím thì Clippy gõ theo**: mỗi phím làm Clippy nhún một nhịp, mắt nhìn xuống, đứng yên khi bạn đang gõ. Trong demo bắt phím trong trang (thử gõ ở cửa sổ giả "Bài tập.docx"); bản app sẽ bắt phím toàn hệ thống.
   - Giữ nguyên phong cách v3 (giấy nhớ, kẹp giấy, chữ viết tay, màu theo độ gần).

8. **Demo v5** (`clippy-demo-v5.html`): làm lại hình thức vì bạn thấy v4 vẫn xấu; đổi sang **pixel art, dreamcore/weirdcore, nét vẽ tay rung** theo file mẫu `wiggle-icons.html` bạn gửi:
   - **Clippy pixel**: vẽ lại đường kẹp giấy lên một ảnh rất nhỏ (30x50 điểm) rồi phóng to không làm mịn, chỉ còn 2 màu (viền tím, thân bạc). Mắt cũng là điểm ảnh, nhìn theo chuột, chớp mắt, nhìn xuống khi bạn gõ phím. Đi lại theo từng bước giật (steps) cho đúng chất pixel.
   - **Hiệu ứng rung tay vẽ** lấy từ file mẫu: bộ lọc `feTurbulence` + `feDisplacementMap`, đổi hạt giống rời rạc nên nét vẽ cứ "sôi" nhẹ. Dùng cho Clippy, giấy nhớ, bong bóng thoại và ô nhắn; không dùng cho ô gõ chữ để dễ đọc. Tắt khi máy bật giảm chuyển động.
   - **Dreamcore**: nền bầu trời pastel chia dải màu cứng như ảnh ít màu, mây pixel trôi chậm (vẽ từ ký tự ASCII). Chế độ tối là bầu trời đêm tím.
   - **Weirdcore**: thỉnh thoảng Clippy nói một câu lạ lùng ("Hành lang này dài hơn hôm qua."). Cửa sổ và thanh tác vụ kiểu Windows 98 màu pastel.
   - Chữ: VT323 (kiểu điểm ảnh, hỗ trợ tiếng Việt) cho giấy nhớ, bong bóng, tiêu đề; Be Vietnam Pro cho chữ nhỏ và ô nhập. Giấy nhớ viền đậm, đổ bóng cứng, bỏ bo góc.
   - Chức năng giữ nguyên như v4.

9. **Demo v6** (`clippy-demo-v6.html`): bạn muốn thay hẳn nhân vật khác chứ không phải kẹp giấy, nên đổi sang **3 nhân vật pixel 16x16 vẽ từ ký tự ASCII**: Mèo, Ma, Nấm (nút "Đổi bạn" ở thanh tác vụ để chuyển, lựa chọn được nhớ lại). Mỗi bạn có mắt pixel nhìn theo chuột, chớp mắt, nhìn xuống khi gõ phím, vẫn dùng hiệu ứng rung tay vẽ. Kẹp giấy chỉ còn dùng để ghim giấy nhớ.
   - Thêm nút **"Xem như app"** ở thanh tác vụ: ẩn bầu trời, mây và cửa sổ giả, chỉ còn nhân vật và các giấy nhớ nổi trên nền ô vuông (nghĩa là phần trong suốt, màn hình thật của bạn sẽ nằm ở đó).
   - Làm rõ: trên app thật chỉ có nhân vật và các giấy nhớ (ô nhắn, lịch, bong bóng thoại) nổi trên màn hình của bạn. Bầu trời, cửa sổ "Bài tập.docx" và thanh tác vụ trong demo chỉ là phần giả lập để xem trước; nút "Lịch" sẽ thành biểu tượng ở khay hệ thống.

10. **Demo v7** (`clippy-demo-v7.html`): nhân vật mặc định là **chính bạn**, vẽ lại từ ảnh pixel `2.png` bạn gửi; bỏ kiểu vẽ tay; đổi font.
   - **Nhân vật "Mình"** (40x49 điểm ảnh, hiển thị gấp đôi): thu nhỏ ảnh chân dung về lưới điểm ảnh nhỏ, giảm còn 14 màu, bỏ nền, bo góc dưới, thêm viền tối. Tóc đen mái ngôi, áo polo xanh navy cổ viền kem giữ đúng như ảnh. Kính và mắt vẽ lại tay từng điểm ảnh cho rõ (thu nhỏ tự động làm mất kính). Cắt ngay trên logo áo.
   - Mình biết chớp mắt, nhún khi gõ phím, đi lại theo từng bước; không lật mặt khi đổi hướng đi (để không bị ngược áo). Chưa có mắt nhìn theo chuột cho nhân vật này. Mèo, Ma, Nấm vẫn còn trong nút "Đổi bạn".
   - **Bỏ nét vẽ tay**: xóa bộ lọc rung (`feTurbulence`), giấy nhớ không còn nghiêng lệch mỗi tờ một góc.
   - **Font**: chuyển toàn bộ sang **Roboto** (Light/Regular/Medium, hỗ trợ tiếng Việt), kiểu chữ mảnh quen thuộc trong các skin Rainmeter. Đã bỏ VT323 và Be Vietnam Pro.

11. **Demo v8** (`clippy-demo-v8.html`): bạn thấy v7 rất xấu và thiếu thân, chân, tay. Bỏ hẳn bản chân dung thu nhỏ, **vẽ lại nhân vật "Mình" toàn thân** theo kiểu chibi pixel, từng điểm ảnh bằng tay:
   - Đầu to: tóc đen mái ngôi, kính gọng đen vuông, mắt, mũi, miệng. Thân: áo polo xanh navy cổ viền kem, hàng nút, logo tròn kem trên ngực, tay áo có viền kem. Dưới: quần tối màu, giày trắng đế xám. Viền tối quanh người cho rõ trên mọi nền. Kích thước 26x42 điểm ảnh, phóng to gấp 3.
   - **6 tư thế x 2 (mở mắt/nhắm mắt)** trong một bảng ảnh: đứng yên (thở nhẹ), đi bộ 2 nhịp (chân nhấc, tay vung ngược nhau), gõ phím 2 nhịp (hai tay gõ lần lượt trên bàn phím nhỏ). Chớp mắt, nhắm mắt khi ngủ.
   - Chỉnh giao diện cho nhân vật cao hơn: sân khấu cao hơn, ô nhắn và lịch dời lên.
   - Quần và giày là mình tự chọn vì ảnh gốc chỉ thấy từ ngực trở lên. Nhân vật này chưa có mắt nhìn theo chuột.

12. **Demo v9** (`clippy-demo-v9.html`): bạn thấy nhân vật trượt ngang trong khi quay mặt thẳng rất kỳ, muốn vẽ đẹp hơn và nâng cấp AI.
   - **Đi bộ nghiêng thật**: vẽ thêm 4 khung đi bộ nhìn nghiêng (đầu nghiêng có kính và tai, thân, tay vung ngược chân, hai chân bước hai bên, giày hướng về phía trước). Đi sang trái thì lật hình. Dừng lại thì quay mặt về phía người dùng; gõ phím thì ngồi gõ như v8.
   - **Vẽ đẹp hơn**: thân áo rộng hơn, thêm nếp vải và đổ bóng, tóc có vệt sáng, bóng dưới chân, tay áo sáng hơn để nhìn rõ tay vung.
   - **AI thật (Claude)**: nút "AI" ở thanh dưới, nhập khóa API một lần. Bot gọi Claude có **công cụ** (tạo, xem, đổi giờ, xóa việc), nhớ khoảng 6 lượt trò chuyện gần nhất, hiểu mọi câu ("dời họp sang chiều mai", "tuần này có gì"), hỏi xác nhận trước khi xóa. Mô hình mặc định `claude-haiku-5-5`, đổi được trong hộp cài đặt. Chưa nhập khóa thì vẫn chạy cách hiểu đơn giản như cũ.
   - **Chủ động nhắc việc**: tới giờ (mặc định nhắc trước 10 phút) nhân vật tự nói trong bong bóng, kèm thông báo hệ thống nếu bạn cho phép.
   - **Lưu ý**: khóa API đang lưu trong trình duyệt của bạn. Chưa thử gọi AI thật vì không có khóa trong môi trường làm việc, mới kiểm tra cú pháp. Khi làm app Electron, khóa sẽ chuyển sang tiến trình chính của app (không để trong giao diện).

13. **Demo v10** (`clippy-demo-v10.html`): bạn thấy dáng đi nghiêng kỳ, bảng nhắn hiện ra kỳ, muốn thêm hiệu ứng, đổi thiết kế và AI thông minh hơn.
   - **Vẽ lại dáng đi**: bỏ kiểu nghiêng hoàn toàn (đầu có mũi to, thân mảnh như cây). Đầu giờ xoay 3/4 (thấy cả hai mắt và hai tròng kính), thân áo rộng hơn có logo, chân dày hơn, tay vung rõ, một chân nhấc lên mỗi bước. Tên nhân vật đổi thành "Mình nhí" để câu chào không bị lặp "Mình là Mình".
   - **Bảng nhắn mới**: thay tờ giấy vàng nằm lệch bằng **khung trò chuyện** nổi ngay trên đầu nhân vật, có đuôi chỉ vào nhân vật và đi theo vị trí của nhân vật khi mở. Hiện cả lịch sử trò chuyện (tin của bạn bên phải màu xanh navy, tin của nhân vật bên trái màu kem), ba chấm "đang nghĩ" khi chờ AI, nút gợi ý. Bong bóng thoại, tờ lịch và giấy nhớ cũng đổi sang cùng kiểu thẻ bo góc, bỏ viền pixel đậm; bảng màu lấy từ chính chiếc áo (xanh navy và kem).
   - **Hiệu ứng**: khung chat bật ra từ chỗ nhân vật và thu lại khi đóng; bong bóng thoại nảy lên; tờ lịch trượt vào từ bên phải; tin nhắn trượt lên; giấy nhớ vẫn dán bẹt xuống. Tắt hết khi máy bật giảm chuyển động.
   - **AI thông minh hơn**: mô hình mặc định `claude-sonnet-5-5` (đổi được trong ô cài đặt AI). Bộ công cụ gồm tạo, xem theo khoảng ngày, sửa (đổi giờ, tên, nhắc trước, lặp lại), xóa (có hỏi xác nhận), **ghi nhớ** và **quên** thông tin lâu dài về bạn (tối đa 20 điều, lưu trong trình duyệt). Gửi kèm lịch hiện có trong lời nhắc nên ít phải gọi công cụ hơn. **Báo trùng giờ** khi tạo hoặc sửa việc. **Việc lặp lại** hàng ngày hoặc hàng tuần (hợp thời khóa biểu), tự chuyển sang lần kế tiếp khi qua giờ. Nhớ 20 tin gần nhất kể cả khi mở lại. Hỏi lại một câu ngắn khi yêu cầu mơ hồ. Khi mở app, nếu hôm nay có việc thì nhân vật chào kèm việc sắp tới.
   - **Kiểm tra**: đã chạy trang trong Chromium không giao diện với API Claude giả lập (trả về gọi công cụ tạo việc rồi câu trả lời): việc được tạo, khung chat và tờ lịch hiện đúng, không có lỗi JavaScript. Chưa thử với khóa API thật.

14. **Demo v12** (`clippy-demo-v12.html`): bạn nhắn "hi" không gửi được, muốn đẹp hơn, pixel art đẹp hơn và muốn giống AI agent chứ không phải chatbot.
   - **Sửa lỗi không gửi được**: bỏ thẻ `<form>` (khung xem trước trên Claude chặn gửi form), nút "Gửi" và phím Enter giờ gọi thẳng hàm gửi. Đã thử: "hi" trả lời đúng.
   - **Giao diện agent thay vì chat**: không còn bong bóng hai bên. Bảng là một **nhật ký hành động**: dòng lệnh của bạn (`› ...`), các **bước làm việc** có vòng quay rồi dấu tick ("Đọc lịch", "Tạo việc", "Tìm giờ rảnh"), **thẻ việc** hiện kết quả thật, và nút **Xóa / Giữ lại** để xác nhận. Đầu bảng có trạng thái "Đang rảnh / Đang làm: ..." và nhãn "AI" hoặc "Cơ bản".
   - **Bộ não cơ bản mạnh hơn** (khi chưa nhập khóa): chào theo việc hôm nay, xem lịch theo hôm nay/ngày mai/tuần, tìm giờ rảnh, dời việc ("dời họp sang 3h chiều mai"), xóa có xác nhận, "nhớ rằng ...", hỏi giờ, và hỏi lại giờ khi bạn chỉ nói tên việc ("họp nhóm" rồi "mai 8h").
   - **AI thật (Claude)** vẫn dùng công cụ tạo/xem/sửa/xóa/tìm giờ rảnh/ghi nhớ/quên, nhưng mỗi lần gọi công cụ hiện thành một bước trong nhật ký và nhân vật đổi trạng thái; cho phép gọi nhiều công cụ trong một lượt (tối đa 8 vòng).
   - **Pixel art nhân vật vẽ lại**: vẽ bằng mã theo từng điểm ảnh (34x46, phóng 3 lần) với viền tự động, tóc có vệt sáng, kính có tròng sáng, má hồng, cổ áo kem, nút áo, quần và giày có đế. Tư thế: đứng thở, đi bộ 4 nhịp (chân và tay vung ngược nhau), gõ phím, **vẫy tay khi mở bảng**, **giơ hai tay mừng khi tạo việc xong**, tay chống cằm khi suy nghĩ, nhắm mắt khi ngủ. **Mắt nhìn theo chuột** (trước đây chưa có cho nhân vật này).
   - **Nền pixel art mới**: bầu trời chia dải bằng kỹ thuật dither, mặt trời hoặc trăng và sao pixel, hai lớp núi, thảm cỏ có hoa; chế độ tối là đêm tím. Mây pixel trôi.
   - **Bố cục gọn hơn**: bỏ thanh sân khấu rời, nhân vật đứng trên thảm cỏ; tờ lịch gọn hơn ở góc phải, chia theo từng ngày có giấy màu theo độ gần; bảng agent đi theo vị trí nhân vật; phông Roboto.
   - **Kiểm tra**: đã chạy trong Chromium không giao diện: gửi "hi", tạo việc "mai 8h nộp bài", xem lịch, xóa có xác nhận, và AI giả lập gọi công cụ tạo việc đều chạy, không có lỗi JavaScript. Chưa thử với khóa API thật.

15. **Demo v13** (`clippy-demo-v13.html`): bạn muốn đổi khung, thanh cuộn và nâng cấp tiếp phần AI.
   - **Thanh cuộn tự vẽ**: bỏ thanh cuộn mặc định của Windows (có mũi tên), thay bằng thanh mảnh 10px bo tròn, không nút mũi tên, màu theo giao diện sáng/tối, sáng hơn khi rê chuột. Áp dụng cho nhật ký agent, lịch tuần và ô gõ; dải gợi ý thì cuộn ngang và ẩn thanh cuộn. Firefox dùng `scrollbar-width: thin`.
   - **Khung agent mới**: rộng hơn (400px), viền mảnh, đầu khung có nền riêng và avatar lớn hơn, đuôi trỏ vào nhân vật có viền khớp khung, nhật ký mờ dần ở mép trên và dưới khi cuộn, khung tự co theo chiều cao màn hình. Thêm nút **xóa nhật ký** (thùng rác, cũng xóa trí nhớ hội thoại).
   - **AI trả lời dạng stream**: chữ hiện dần kèm con trỏ nhấp nháy thay vì đợi xong mới hiện.
   - **Nút Dừng**: khi AI đang chạy, nút "Gửi" đổi thành "Dừng" (đỏ) để hủy giữa chừng.
   - **Công cụ mới `ask_user`**: khi thiếu thông tin, agent hiện câu hỏi với nút lựa chọn bấm nhanh (bạn cũng có thể gõ câu trả lời khác), rồi làm tiếp.
   - **Công cụ mới `create_events`**: tạo cả loạt việc một lần (thời khóa biểu, kế hoạch ôn thi, lặp mỗi tuần), hiện thẻ việc và báo trùng giờ cho từng việc.
   - **Lời nhắc hệ thống viết lại**: quy tắc làm việc rõ hơn (gộp việc, hỏi khi thiếu, xử lý trùng giờ, tóm tắt tuần và gợi ý ưu tiên), nhìn thấy 25 việc sắp tới, nhớ 20 điều lâu dài.
   - **Gợi ý khi bật AI**: "Tóm tắt tuần này", "Mình nên ưu tiên gì", "Mình muốn nhập thời khóa biểu".
   - **Báo lỗi dễ hiểu**: sai khóa, quá tải/hết lượt, sai tên mô hình đều có thông báo riêng.
   - **Bộ não cơ bản**: thêm câu "bạn nhớ gì về mình".
   - **Kiểm tra**: chạy trong Chromium không giao diện với AI giả lập kiểu stream: chữ stream, `ask_user` hiện nút và nhận câu trả lời, `create_events` tạo 3 việc lặp tuần, nút Dừng hủy được; không có lỗi JavaScript. Chưa thử với khóa API thật. Chromium không giao diện dùng thanh cuộn kiểu phủ nên chưa nhìn được thanh cuộn mới trong ảnh chụp.

16. **Demo v14** (`clippy-demo-v14.html`): bạn hỏi có thể cho bot tự học qua code không; làm bản **tự học trên máy, miễn phí, không cần khóa API hay mạng** (khi chưa bật AI).
   - **Cách học**: mỗi câu bạn dạy được lưu (localStorage, tối đa 300 câu). Khi bạn nói câu mới, bot so độ giống với các câu đã học (so khớp cụm 3 ký tự và từ, không phân biệt dấu nên "chao ban" vẫn giống "chào bạn").
   - **Giống từ 85% trở lên**: trả lời luôn bằng câu đã học (nhiều cách trả lời cho một câu thì chọn ngẫu nhiên). **Giống 50% đến 85%**: trả lời kèm hỏi "Trả lời vậy đúng ý chưa?"; bấm "Đúng rồi" thì nhớ thêm cách nói mới, "Chưa đúng" thì dạy lại.
   - **Câu chưa biết**: bot hỏi, bạn gõ câu trả lời là xong (hoặc chọn "Là việc cần nhớ" để thành việc lịch, "Bỏ qua"). Gõ `= hôm nay có gì` để dạy rằng câu đó nghĩa là một lệnh có sẵn; lần sau nói câu đó là bot chạy lệnh.
   - **Quản lý**: "bạn học được gì" liệt kê, "quên những gì đã học" xóa hết (có xác nhận). Nhãn trên khung hiện "Tự học · số câu".
   - **Giới hạn**: đây là học thuộc và so khớp, không phải mô hình ngôn ngữ; chỉ trả lời tốt những gì bạn đã dạy hoặc câu gần giống. Câu phức tạp vẫn cần bật AI. Dữ liệu học nằm trong trình duyệt, đổi trình duyệt là mất.
   - Thêm: việc tạo từ "Là việc cần nhớ" được viết hoa chữ đầu. Chế độ AI (Claude) giữ nguyên như v13.
   - **Kiểm tra**: chạy trong Chromium không giao diện: dạy câu mới, trả lời đúng câu đã dạy, câu gần giống (76%) có hỏi xác nhận, dạy lệnh bằng `=`, giữ nguyên sau khi tải lại trang, xóa hết; không có lỗi JavaScript.

17. **Demo v15** (`clippy-demo-v15.html`): bạn nói "làm tiếp đi" sau v14; thêm **Gemini (Google)** làm AI thứ hai, dùng được với khóa miễn phí.
   - **Chọn nhà cung cấp**: nút "AI" có ô chọn Gemini hoặc Claude, mặc định Gemini. Mỗi bên có khóa và tên mô hình riêng, đổi qua lại không phải nhập lại. Nhãn trên khung hiện "Gemini" hoặc "Claude" khi AI bật.
   - **Khóa Gemini**: lấy ở aistudio.google.com/apikey (gói miễn phí, có giới hạn lượt theo phút và theo ngày). Mô hình mặc định `gemini-2.5-flash`, có thể đổi trong ô mô hình; mô hình nào miễn phí thì xem trang rate limit trong AI Studio.
   - **Cùng bộ công cụ như Claude**: tạo/xem/sửa/xóa việc, tạo cả loạt, tìm giờ rảnh, nhớ/quên, `ask_user` có nút bấm; chữ trả lời cũng hiện dần (stream). Phần nối Gemini viết riêng (`streamGem`, `toGem`), phần Claude giữ nguyên.
   - **Chữ ký suy nghĩ (thought signature)**: các mô hình Gemini mới yêu cầu gửi lại phần "chữ ký" khi gọi công cụ nhiều bước, nên bản này giữ nguyên các phần trả lời gốc của Gemini và gửi lại ở lượt sau.
   - **Báo lỗi**: sai khóa Gemini, hết lượt miễn phí, sai tên mô hình đều có thông báo riêng.
   - **Lưu ý riêng tư**: ở gói miễn phí, Google có thể dùng nội dung gửi đi để cải thiện sản phẩm; đã ghi cảnh báo trong ô cài đặt. Khi chưa bật AI, bot tự học vẫn chạy hoàn toàn trên máy như v14.
   - **Dáng đi nhìn nghiêng (vẽ lại kiểu v9)**: bạn thấy bước ngang quay mặt thẳng vẫn kỳ và muốn lấy lại kiểu đi của v9. Không còn file v9 nên vẽ lại theo mô tả: 4 khung nhìn ngang (hai chân bước dang rồi khép, chân đang vung nhấc lên khi đi ngang qua, tay vung ngược chân, người nhún nhẹ). Sửa hai lỗi đã bị chê ở v9: mũi chỉ còn 1 điểm ảnh, thân áo và chân rộng hơn (không còn mảnh như cây). Đi sang trái thì lật hình; dừng lại thì quay mặt thẳng về phía bạn; gõ phím, vẫy tay, mừng, suy nghĩ vẫn là tư thế quay mặt thẳng.
   - **Chuyển động mượt hơn**: nhân vật tăng tốc và giảm tốc dần thay vì bật tắt đột ngột; khi đổi hướng thì khựng lại một nhịp ở tư thế quay mặt thẳng rồi mới quay đi. Nhịp bước tính theo quãng đường đi nên chân không bị trượt, đi xa (hơn khoảng 250px) thì chạy nhanh hơn với nhịp chân dày hơn.
   - **Khi offline**: lịch, nhắc việc, hiểu câu bằng luật và bot tự học đều chạy trên máy nên vẫn dùng bình thường. Chỉ AI (Claude, Gemini) cần mạng. Nếu bật AI mà mất mạng, bot tự chuyển sang chế độ tự học (nhãn đổi thành "Offline · tự học", báo một lần), và tự quay lại AI khi có mạng. Nếu mạng đứt giữa chừng lúc đang gọi AI thì câu đó được xử lý bằng chế độ tự học. Phông đã nhúng sẵn trong file nên offline vẫn giữ nguyên.
   - **Phông mới (Plus Jakarta Sans)**: thay Roboto bằng Plus Jakarta Sans, nét tròn và thoáng hơn, hỗ trợ đủ dấu tiếng Việt. Phông được nhúng thẳng vào file (hai phần Latin và Việt, khoảng 48KB) nên **offline vẫn giữ đúng phông**, không còn gọi Google Fonts. File HTML nặng thêm khoảng 50KB.
   - **Dáng đi nghiêng vẽ thêm**: chân đang vung có gối gập về phía trước, tay đang vung ra trước có khuỷu gập, đầu nhô về trước một điểm ảnh ở nhịp chạm chân rồi lùi lại ở nhịp khép. Mỗi lần chạm chân có một đốm bụi nhỏ bay ra sau gót (tắt khi máy bật giảm chuyển động, chỉ áp dụng cho nhân vật Mình nhí).
   - **Giao diện vũ trụ kiểu Dune (Arrakis lúc hoàng hôn)**: bạn muốn "cosmic, nó dune". Cảnh nền vẽ lại hoàn toàn bằng pixel, luôn là cảnh này dù hệ thống đang ở chế độ sáng hay tối:
     - Bầu trời chuyển từ đen vũ trụ sang cam đỏ than hồng ở chân trời, có dải ngân hà chéo, sao thưa, hai mặt trăng (một lớn có hố, một nhỏ ánh xanh).
     - Ba lớp cồn cát với đỉnh nhọn do gió, mặt hướng về phía trăng sáng hơn mặt khuất; một con sâu cát có vòng đốt và miệng răng nhô lên ở cồn xa.
     - Mặt đất cát gợn sóng, có bụi "spice" lấp lánh và vài tảng đá nhỏ. Bụi bay lên mỗi bước chân giờ là bụi cát.
     - Sao nhấp nháy bằng CSS, thỉnh thoảng (8 đến 17 giây một lần) có sao băng; mây thành lớp bụi cát mờ trôi chậm. Các hiệu ứng này tắt khi máy bật giảm chuyển động hoặc khi vào chế độ "Xem như app".
     - Bảng màu giao diện đổi sang tông cát: nền thẻ kem cát, nút và tiêu đề nâu gỉ, ghi chú vàng "spice", đất sét và xanh "mắt Fremen"; chế độ tối là tím đêm với chữ vàng cát.
   - **Phông hai lớp, nhúng sẵn trong file**: nội dung và ô gõ dùng Plus Jakarta Sans cho dễ đọc; tên trợ lý, "Lịch tuần", thanh tác vụ, nhãn và thanh tiêu đề cửa sổ dùng **Josefin Sans** (chữ hoa, giãn chữ) cho cảm giác áp phích Dune. Cả hai hỗ trợ đủ dấu tiếng Việt và chạy offline. File HTML nặng thêm khoảng 50KB (tổng khoảng 170KB).
   - **Nhân vật và avatar mặc đồ Fremen**: áo choàng cát có mũ trùm (viền mũ phủ lên trán, tóc mái lòi ra bên dưới, mũ nhìn ngang có phần rủ sau gáy), cổ áo stillsuit đen có ống dẫn, đai lưng, quần stillsuit tối và bốt cát; mắt sau kính có đồng tử xanh "mắt Fremen". Đổi bảng màu dùng chung cho mọi tư thế (đứng, đi nghiêng, gõ phím, vẫy tay, mừng, suy nghĩ). Avatar ở đầu khung chat cắt từ chính khung đầu này nên tự đổi theo. Ba nhân vật cũ (Mèo, Ma, Nấm) giữ nguyên.
   - **Chủ đề tùy chỉnh, avatar đổi theo màu nền**: thanh tác vụ có nút "Chủ đề" mở bảng chọn (nằm bên phải để không che nhân vật). Một chủ đề đổi cùng lúc cảnh nền, màu giao diện, áo choàng, quần, bốt và màu mắt của nhân vật, và avatar ở khung chat vì cắt từ chính nhân vật nên đổi theo.
     - **Có sẵn 6 chủ đề**: Dune (chỉnh tay, như cũ), Tím vũ trụ, Biển đêm, Anh đào, Rừng sâu, Than hồng. Năm chủ đề sau chỉ cần một màu gốc, mọi màu khác (trời, cồn cát, mặt đất, giao diện sáng hay tối theo hệ thống, trang phục) sinh ra từ đó.
     - **Màu tự chọn**: chọn màu bất kỳ rồi bấm "Dùng màu này".
     - **Ảnh nền của bạn**: trình duyệt không đọc được hình nền máy tính, nên bạn chọn đúng ảnh nền ở đây. Ảnh được thu nhỏ còn 640px, dùng làm nền (hóa thành pixel thô), bot lấy màu chủ đạo của ảnh để chỉnh nhân vật và giao diện. Ảnh lưu trong trình duyệt này (localStorage), nếu trình duyệt đầy bộ nhớ thì ảnh có thể không giữ được sau khi tải lại.
     - **Công tắc "Nhân vật và avatar đổi màu theo chủ đề"**: tắt thì nhân vật giữ nguyên bộ đồ Fremen của Dune. Nút "Về chủ đề Dune" đặt lại tất cả. Lựa chọn được nhớ sau khi tải lại trang. Ba nhân vật cũ (Mèo, Ma, Nấm) không đổi màu.
   - **Tương thích**: người dùng v14 đã nhập khóa Claude thì được giữ nguyên (tự chuyển sang cấu hình mới).
   - **Kiểm tra**: chạy trong Chromium không giao diện với Gemini giả lập: gọi công cụ tạo việc, chữ ký được gửi lại đúng, `functionResponse` đúng định dạng, `ask_user` hiện nút, báo lỗi khóa sai, đổi qua lại Claude/Gemini giữ khóa, tắt AI về chế độ tự học, tải lại trang vẫn giữ; không có lỗi JavaScript (chỉ có lỗi tải phông do sandbox không có mạng). **Chưa thử với khóa Gemini thật.**

18. **Demo v16 + app Electron** (`clippy-demo-v16.html`, `main.js`, `preload.js`): bạn chạy thử app trên Windows và thấy nhân vật đứng ở mép dưới che ô nhập của trang đang mở. Làm lại để đỡ vướng:
   - **Chuột xuyên theo từng điểm ảnh**: chỉ phần nhân vật có màu mới bắt click; phần trong suốt của khung nhân vật cho click xuyên xuống app bên dưới (trước đây cả khung chữ nhật 102x138 chặn chuột). Khung chat, lịch, hộp cài đặt vẫn bắt chuột bình thường.
   - **Kích thước**: Nhỏ (mặc định, khoảng 68x92 thay vì 102x138), Vừa (như cũ), Lớn. Chỉ dùng bội số nguyên để điểm ảnh vẫn sắc nét. Khung chat tự nằm sát đầu nhân vật theo kích thước.
   - **Khu vực đi dạo**: Góc phải gần đồng hồ (mặc định), Góc trái, hoặc Cả màn hình; không còn đi qua giữa màn hình, nơi hay có ô nhập chữ. Khung chat vẫn mở đúng chỗ nhân vật.
   - **Ngủ gật thì mờ đi** (còn khoảng 55%) cho đỡ vướng mắt, tỉnh lại thì rõ lại.
   - **Phím tắt Ctrl+Alt+P** ẩn/hiện nhân vật tức thì khi cần xem trọn màn hình.
   - **Menu khay hệ thống** (biểu tượng mặt navy cạnh đồng hồ): Giao việc, Lịch, Đổi bạn, Chủ đề, Cài đặt AI, Kích thước, Khu vực đi dạo, Hiện thú cưng, Tự chạy khi mở máy, Thoát. Kích thước và khu vực được nhớ (lưu trong thư mục dữ liệu của app).
   - **Tự chạy khi mở máy** là công tắc trong menu khay (đăng ký mục khởi động Windows cho bản chạy bằng `npm start`).
   - **App**: cửa sổ trong suốt phủ vùng làm việc của màn hình (trừ thanh tác vụ), luôn nằm trên cùng, thanh tác vụ giả của demo ẩn đi. Phím bắt toàn hệ thống qua `uiohook-napi` chỉ gửi tín hiệu "có phím được nhấn", không đọc nội dung phím.
   - **Kiểm tra**: chạy Electron thật trong môi trường Linux giả lập màn hình: cửa sổ trong suốt, chuột xuyên ở góc trong suốt và bắt ở thân nhân vật, 3 kích thước và 3 khu vực, khung chat nằm đúng trên đầu nhân vật, phím và lệnh từ khay chạy đúng, không có lỗi JavaScript. **Chưa thử trên Windows thật**, chưa thử công tắc tự chạy khi mở máy.

19. **Demo v17** (`clippy-demo-v17.html`, `main.js`, `preload.js`): bạn nói nhân vật vẫn che tầm nhìn lúc mở tab trình duyệt (to như cũ thì được, vấn đề là vị trí), phải bấm thêm một lần vào Brave mới cuộn được sau khi dùng khung chat, và muốn tắt app, cho app tự chạy khi mở máy mà không cần VS Code.
   - **Tự xuống thanh tác vụ khi có cửa sổ phóng to**: app đọc xem cửa sổ đang ở phía trước có đang phóng to không (một tiến trình PowerShell chạy ẩn, 0,6 giây một lần). Có thì nhân vật thu về cỡ nhỏ nhất (34x46) và đứng ngay trong thanh tác vụ, nhảy xuống theo từng bước; về màn hình nền hoặc thu nhỏ cửa sổ thì to lại như cũ và đứng trên thanh tác vụ. Menu khay có "Khi có cửa sổ phóng to": Thu nhỏ xuống thanh tác vụ (mặc định) / Ẩn nhân vật / Giữ nguyên, và công tắc "Thu nhỏ xuống thanh tác vụ ngay" để tự bấm khi cửa sổ không phóng to mà vẫn bị che.
   - **Mặc định trở lại như cũ**: cỡ Vừa, đi dạo cả màn hình (chỉnh lại được trong menu khay).
   - **Cửa sổ phủ cả màn hình gồm thanh tác vụ** (bớt 1 điểm ảnh chiều cao để Windows không coi là ứng dụng toàn màn hình), thỉnh thoảng được đưa lên trên cùng để thanh tác vụ không che mất nhân vật.
   - **Sửa lỗi phải bấm thêm lần nữa mới cuộn được**: cửa sổ nhân vật mặc định không nhận focus, chỉ nhận khi đang mở khung chat, cài đặt AI hoặc chủ đề; đóng hết thì trả focus lại cho app bên dưới. Thêm một lớp bảo hiểm: nếu bấm hoặc cuộn ở ngoài nhân vật mà cửa sổ này vẫn đang giữ focus thì tự nhả ra.
   - **Tắt app không cần VS Code**: bấm chuột phải lên nhân vật (mở menu khay), hoặc menu khay > Thoát, hoặc phím tắt Ctrl+Alt+Q.
   - **Tự chạy khi mở máy**: công tắc trong menu khay tạo lối tắt trong thư mục Startup của Windows, chạy thẳng `electron.exe` nên không hiện terminal. Thêm mục "Tạo lối tắt ngoài Desktop" để mở app bằng cách bấm đúp. Mục tự chạy kiểu cũ (bản trước) được dọn đi để khỏi chạy trùng.
   - **Kiểm tra**: chạy Electron thật trong môi trường Linux giả lập màn hình: thu nhỏ/phóng lại theo trạng thái cửa sổ, khung chat đi theo vị trí mới của nhân vật, cửa sổ chỉ nhận focus khi có khung mở, chế độ ẩn, menu chuột phải không lỗi. **Chưa thử trên Windows thật** (phần đọc cửa sổ phóng to bằng PowerShell, lối tắt Startup, và lỗi phải bấm thêm lần nữa).

### 2026-12-02

20. **Demo v18** (`clippy-demo-v18.html`, `main.js`, `preload.js`): bạn báo 3 lỗi/yêu cầu khi chạy app trên Windows thật.
   - **Nhân vật biến mất một lúc rồi mới hiện lại khi ở thanh tác vụ** (bấm vào thì hiện thêm biểu tượng app Electron trên thanh, thoát tương tác thì nhân vật mất một lúc). Nguyên nhân khả dĩ: mỗi lần mở/đóng khung chat, app đổi `setFocusable`, Windows sắp xếp lại thứ tự cửa sổ và thanh tác vụ (cũng "luôn trên cùng") giành lại chỗ, còn nhân vật phải chờ lượt `moveTop` định kỳ 2,5 giây mới lên lại; đổi `setFocusable` còn có thể làm nút ứng dụng hiện lại trên thanh. Đã sửa:
     - Cửa sổ đặt kiểu `toolbar` trên Windows (cửa sổ công cụ), nên không bao giờ có nút trên thanh tác vụ.
     - Hàm `raiseNow` / `raiseSoon`: đặt lại `skipTaskbar`, `alwaysOnTop` mức `screen-saver` và `moveTop` ngay lúc đổi focus, lúc cửa sổ mất focus, lúc tự nhả focus; gọi lại sau 60ms và 250ms vì Windows xếp lại cửa sổ hơi trễ.
     - Chu kỳ đưa lên trên cùng định kỳ giảm từ 2,5 giây xuống 1 giây.
   - **Lúc mới chạy lộ vài khung nền của web**: `preload.js` trước đây chỉ làm nền trong suốt sau khi trang tải xong (`DOMContentLoaded`), còn cửa sổ đã hiện từ `ready-to-show`. Đã sửa: nền trong suốt và class `appmode electron` được gắn ngay từ lúc trang bắt đầu tải; `main.js` chỉ hiện cửa sổ sau khi trang tải xong, cài đặt đã áp, vẽ xong 2 khung và chờ thêm 350ms.
   - **Mọi cách nói "tắt" đều hỏi lại rồi mới làm**: các câu như "tắt", "tắt máy", "tắt bot", "tắt đi", "thoát", "đóng app", "shutdown", "power off", "quit", "exit" (có thể kèm "làm ơn", "nhé", "đi"...) hiện câu hỏi "Tắt bot hay tắt máy?" với nút **Tắt bot / Tắt máy / Thôi** (hoặc gõ "máy" / "bot"). Chạy cả khi đang bật AI, không tốn lượt gọi AI. Tắt bot: nói tạm biệt rồi thoát app. Tắt máy: hỏi xác nhận lần nữa, rồi `shutdown /s /t 10` (Windows), có mục **"Hủy tắt máy"** trong menu khay (`shutdown /a`). Câu có số hoặc là việc lịch (ví dụ "tắt máy giặt lúc 10h") không bị coi là lệnh tắt. Lệnh đi từ trang sang app qua sự kiện `clippy-sys` và kênh `sys` (main.js chỉ nhận từ cửa sổ của mình, chỉ hai giá trị `quit` và `shutdown`). Trên Mac dùng `osascript`, Linux dùng `systemctl poweroff` (chưa thử). Bản xem trong trình duyệt chỉ báo là không tắt được.
   - **Kiểm tra**: kiểm tra cú pháp `main.js`, `preload.js`, script trong HTML; thử bộ nhận lệnh tắt với 19 câu (nhận đúng "tắt", "tắt máy", "shutdown", "thoát", "đóng app"...; bỏ qua "tắt máy giặt lúc 10h", "tắt đèn", "tắt AI", "hôm nay có gì"). **Chưa chạy Electron, chưa thử trên Windows thật** nên 3 sửa lỗi trên cần bạn chạy thử lại.

21. **Bỏ hẳn nền web khỏi app** (`clippy-app.html` mới, `main.js`, `preload.js`): bạn hỏi bỏ luôn nền web thì có đỡ phải dùng preload không. Làm theo hướng đó:
   - **`clippy-app.html`** tách ra từ v18, chỉ còn nhân vật, khung chat, lịch, cài đặt AI, chủ đề. Đã xóa: bầu trời/núi/cồn cát (canvas `#scene` và hàm vẽ), mây, sao nhấp nháy, sao băng, cửa sổ giả "Bài tập.docx", nút "Xem như app", và toàn bộ CSS đi kèm. Nền trang và `.desktop` trong suốt ngay trong HTML, `<body class="appmode electron">` gắn sẵn, thanh tác vụ giả luôn ẩn (các nút vẫn còn trong trang để menu khay bấm được), nhân vật ngủ gật thì mờ còn 55%. Chủ đề vẫn đổi màu giao diện và đồ nhân vật (hàm `drawScene` còn lại là hàm rỗng để chủ đề gọi được); ảnh nền của bạn vẫn dùng để lấy màu chủ đạo, không còn vẽ ra nền. File nhẹ hơn khoảng 8KB (phần lớn dung lượng là phông nhúng sẵn).
   - **`preload.js` gọn hơn**: bỏ đoạn CSS nền trong suốt và đoạn gắn class lúc tải trang (HTML đã tự có). **Vẫn phải giữ preload** cho phần còn lại vì HTML không tự làm được: click xuyên theo điểm ảnh, nhìn theo chuột, gõ phím ở app khác thì nhân vật gõ theo, chuột phải mở menu, xin/trả focus khi mở/đóng khung chat, lệnh từ menu khay, lệnh tắt bot/tắt máy.
   - **`main.js`**: `PAGE` trỏ sang `clippy-app.html`; thời gian chờ trước khi hiện cửa sổ giảm từ 350ms xuống 150ms (chỉ còn để nhân vật không nhảy vị trí lúc vừa hiện).
   - **`clippy-demo-v18.html` giữ nguyên** để xem trước trong trình duyệt (có cảnh Dune). Chỉ app dùng `clippy-app.html`.
   - **Kiểm tra**: cú pháp `main.js`, `preload.js`, script trong HTML; mở `clippy-app.html` trong Chromium không giao diện: nền trang và `.desktop` trong suốt, không còn phần tử cảnh/cửa sổ giả, gõ "tắt máy" hiện đúng câu hỏi với 3 nút, bấm "Tắt bot" ra lời tạm biệt, không có lỗi JavaScript. **Chưa chạy Electron, chưa thử trên Windows thật.**

22. **Nhận biết cửa sổ phóng to đúng hơn** (`main.js`): bạn báo vẫn bị biến mất một lúc khi tương tác ở thanh tác vụ, và mở một cửa sổ nhỏ chồng lên cửa sổ đang phóng to thì nhân vật cứ to lên rồi nhỏ lại. Cùng một nguyên nhân: app chỉ nhìn **cửa sổ ở phía trước**. Cửa sổ nhỏ ở phía trước, hoặc focus rơi tạm xuống màn hình nền lúc đóng khung chat, thì app tưởng không còn cửa sổ phóng to và cho nhân vật lên lại rồi thu xuống tiếp (đúng cảm giác "biến mất một tí rồi trở lại").
   - **Duyệt toàn bộ cửa sổ đang hiện** (PowerShell chạy ẩn, 0,4 giây một lần, dùng `EnumWindows`): coi là "có cửa sổ che màn hình" nếu có cửa sổ nào đang phóng to, hoặc rộng từ 95% và cao từ 93% màn hình chính (cửa sổ viền mỏng, video toàn màn hình) dù nó nằm dưới cửa sổ khác. Bỏ qua: cửa sổ thu nhỏ, cửa sổ bị ẩn bởi Windows (ví dụ ở màn hình ảo khác), cửa sổ công cụ, desktop, thanh tác vụ, menu Start/tìm kiếm, cửa sổ của chính app, cửa sổ nằm ở màn hình phụ. Bấm Win+D (thu nhỏ hết) thì nhân vật lên lại như cũ.
   - **Chống nhấp nháy**: có cửa sổ che màn hình thì nhân vật thu về thanh tác vụ ngay; chỉ to lại khi trạng thái "không có" giữ ổn định 1,5 giây, nên đóng khung chat, đổi cửa sổ, hay thu/phóng thoáng qua không làm nhân vật nhảy lên xuống.
   - **Giữ nguyên**: phần đưa nhân vật lên trên cùng ngay khi đổi focus (mục 20).
   - **Kiểm tra**: kiểm tra cú pháp `main.js`, script PowerShell không có ký tự bị JavaScript/PowerShell hiểu nhầm (`${`, dấu backtick). **Chưa biên dịch phần C# trong PowerShell và chưa chạy trên Windows thật** (môi trường làm việc không có PowerShell), nên đây là phần cần bạn thử đầu tiên. Nếu app báo "Không theo dõi được cửa sổ phóng to" trong terminal thì chép lỗi cho mình.

23. **Chủ đề kiểu "phim", đợt 1/4** (`clippy-app.html`): bạn muốn nhân vật có rất nhiều chủ đề, Dune là vàng cát sa mạc thì đổi sang vàng chuối là thành "phim" khác, và toàn bộ màu đều đổi được. Việc lớn nên chia 4 đợt:
   - **Đợt 1 (xong, mục này)**: đổi cách làm chủ đề. Trước đây chỉ có Dune chỉnh tay, còn lại sinh ra từ một màu gốc nên chủ đề nào cũng na ná nhau. Giờ mỗi chủ đề tự khai báo **đủ màu giao diện** (nền thẻ, chữ, màu nhấn, nền tiêu đề, bốn màu giấy nhớ lịch...) và **đủ màu nhân vật** (áo choàng, đồ lót, bốt, tóc, mắt, và da nếu cần). Từ 5 màu gốc của nhân vật (áo, đồ lót, bốt, tóc, mắt), app tự sinh các tông sáng/tối còn lại. Có **12 chủ đề**: Dune (giữ nguyên, mặc định), Vàng chuối, Neon mưa, Rừng thần, Biển sâu, Anh đào, Sa mạc đỏ, Băng giá, Hoàng hôn tím, Phù thủy, Đen trắng (cả da nhân vật chuyển xám), Kẹo ngọt. Mỗi chủ đề cố định sáng hoặc tối theo phong cách của nó, không phụ thuộc chế độ sáng/tối của Windows (trừ Dune).
   - Bảng chọn chủ đề cuộn được khi nhiều mục; công tắc "Nhân vật và avatar đổi màu theo chủ đề", màu tự chọn và ảnh nền của bạn vẫn dùng như cũ (chủ đề đã lưu từ bản trước vẫn chạy).
   - **Đợt 2 (chưa làm)**: chỉnh **từng màu** (tóc, da, áo, đồ lót, bốt, mắt, kính, màu nhấn giao diện, giấy nhớ) bằng ô chọn màu, lưu thành chủ đề riêng của bạn, xuất/nhập chủ đề ra file để chia sẻ.
   - **Đợt 3 (chưa làm)**: mỗi chủ đề có **trang phục và phụ kiện** riêng (mũ, khăn, áo khoác, kính râm...), không chỉ đổi màu.
   - **Đợt 4 (chưa làm)**: hiệu ứng riêng quanh nhân vật theo chủ đề (bụi cát, mưa neon, cánh hoa, tuyết, đom đóm), câu thoại và chữ chào theo chủ đề, và áp cho ba nhân vật phụ (Mèo, Ma, Nấm).
   - **Kiểm tra**: mở trong Chromium không giao diện, bấm lần lượt cả 12 chủ đề với khung chat đang mở, chụp lại: giao diện và nhân vật đổi đúng, không có lỗi JavaScript. Một vài chỗ cần chỉnh mắt: Phù thủy có áo và đồ lót cùng tông tối nên hơi khó tách (đợt 2 sẽ tự chỉnh được). **Chưa chạy Electron, chưa thử trên Windows thật.**

### 2026-12-04

24. **Tối ưu CPU/GPU/RAM, đợt 1** (`clippy-app.html`, `preload.js`): bạn muốn app nhẹ nhất có thể để sau này đóng gói `.exe`. Đã đo trong Chromium (nhân vật đứng yên 6 giây, số khung hình vẽ lại): bản gốc 361, sau đợt này còn 12.
   - **Vòng lặp chuyển động** không chạy 60 khung hình/giây khi nhân vật đứng yên: chỉ kiểm tra 2 lần/giây (khi ngủ: 0,7 lần/giây), đổi đích đến thì được đánh thức ngay. Transform, class bong bóng chỉ ghi khi giá trị đổi. Nhân vật có lớp riêng (`will-change: transform`).
   - **Vẽ lại sprite** chỉ khi tư thế đổi (có khóa so sánh). Timer chớp mắt và đổi nhịp tạm nghỉ khi nhân vật đang ngủ hoặc cửa sổ ẩn.
   - **Chuột**: `pointermove` gom về một lần mỗi khung hình. `preload.js` chỉ đọc 1 lần vùng 3x3 điểm ảnh để quyết định click xuyên (trước đây tối đa 9 lần `getImageData`), bỏ qua khi con trỏ đứng yên, vòng kiểm tra 150ms và nghỉ khi cửa sổ ẩn. Phím gõ nhanh được gộp (tối đa khoảng 25 lần/giây).
   - **Hình nền**: `preload.js` chỉ đẩy sang trang khi ảnh đổi (và ép gửi 5 phút một lần để chắc ăn), vì chuỗi ảnh có thể rất dài. Trang không còn giải mã ảnh nền lúc mở app và không còn lưu ảnh nền vào `localStorage` (ảnh không còn được vẽ, chỉ dùng để lấy màu).
   - **Khác**: bỏ timer đồng hồ của thanh tác vụ giả (đang ẩn), tính màu Lab của danh sách phim một lần, bot tự học nhớ sẵn đặc trưng từng câu (trước đây tính lại tới 300 câu mỗi tin).
   - **CSP** trong HTML: chỉ cho kết nối tới `api.anthropic.com` và `generativelanguage.googleapis.com`; ảnh cho `data:`, `blob:`, `file:`. Nếu `main.js` trả hình nền dạng `http(s)://` thì sẽ bị chặn.
   - **Kiểm tra**: chạy trong Chromium với IPC giả: click xuyên đúng (bắt ở thân nhân vật, xuyên ở vùng trống), đi bộ và dừng đúng chỗ, chat, đổi chủ đề, mắt theo chuột, ngủ gật, không có lỗi JavaScript. **Chưa chạy Electron thật, chưa thử trên Windows thật.**

25. **Đưa file ra ngoài cùng, sửa script build** (`clippy-app.html`, `preload.js` ra cùng cấp `main.js`; `build-film-colors.js`, `build-film-looks.js` vẫn ở `ui/`): bạn muốn hai file chính nằm ở thư mục gốc.
   - Cần sửa tay `main.js` hai chỗ: `preload: path.join(__dirname, 'ui', 'preload.js')` thành `path.join(__dirname, 'preload.js')`, và `win.loadFile(path.join(__dirname, 'ui', PAGE))` thành `win.loadFile(path.join(__dirname, PAGE))`.
   - Hai script build đổi đường dẫn HTML thành `path.join(__dirname, '..', 'clippy-app.html')`.
   - **Lỗi CRLF**: trên Windows, git đổi xuống dòng thành CRLF nên regex cũ `/const LOOKS_AI=.*;\n/` và `/const FILMDB=\[[\s\S]*?\];\n/` không khớp (báo "Không thấy LOOKS_AI/FILMDB" dù file đúng). Đã sửa thành `\r?\n`.
   - `LOOKS_AI` trong `clippy-app.html` hiện vẫn rỗng; chạy `node ui/build-film-looks.js 100` để điền từ `film-looks.json` (cần `TMDB_KEY` và `GEMINI_API_KEY` trong `.env`). Phim hoạt hình không có người trên poster trả về `{}` là bình thường.

26. **AI bền hơn khi mất mạng hoặc lỗi fetch** (`clippy-app.html`): trước đây chỉ lỗi mạng mới rơi về chế độ tự học, các lỗi khác chỉ hiện thông báo, và luồng bị treo thì chờ mãi.
   - **Hết giờ**: 45 giây chưa có phản hồi đầu, hoặc 30 giây không có thêm dữ liệu giữa chừng, thì tự ngắt.
   - **Thử lại**: lỗi 429, 5xx, mất kết nối thử tối đa 3 lần, có đọc `Retry-After`.
   - **Đổi phương án**: nếu bạn không tự chọn mô hình, đổi sang `claude-haiku-5-5` hoặc `gemini-2.5-flash-lite`; nếu có khóa của cả hai nhà thì đổi sang nhà còn lại. Mỗi lần đổi hiện một bước trong nhật ký. Khóa sai (401/403) thì báo ngay, không thử lại bằng mô hình khác.
   - **Rơi về chế độ tự học cho mọi lỗi** (không chỉ mất mạng), huy hiệu hiện "AI lỗi · tự học" hoặc "Offline · tự học". Sau 45 đến 90 giây app tự thử lại AI; gõ "thử AI lại" để thử ngay; có mạng lại thì reset.
   - **Không làm trùng việc**: nếu AI đã chạy công cụ (ví dụ tạo việc) rồi mới lỗi giữa chừng thì không chạy lại bằng chế độ tự học, chỉ báo "đã làm xong N bước, xem lịch".
   - **Chế độ tự học** thêm các câu "bạn làm được gì / bạn là ai", "tạm biệt", "khỏe không" và lệnh "thử AI lại".
   - **Kiểm tra**: Chromium với `fetch` giả: 503 một lần rồi thành công (tự thử lại), mất mạng hoàn toàn (rơi về tự học), Claude 429 rồi Haiku 429 rồi Gemini thành công, tạo việc xong rồi mất mạng (lịch chỉ có đúng 1 việc), khóa 401 (chỉ gọi 1 lần), treo vô hạn (hết giờ rồi tự học), nút Dừng. Không có lỗi JavaScript. **Chưa thử với khóa API thật, chưa chạy Electron thật.** Tên mô hình dự phòng do mình chọn; nếu API báo 404 về tên mô hình thì đổi trong `ALT` ở `clippy-app.html`.

### 2026-12-08

27. **Vẽ lại dáng đi ngang của Mochi** (`src/characters/mochi-walk.js`): bạn thấy Mochi nhìn rất kỳ khi đi trên thanh tác vụ. Nguyên nhân: bản đứng yên là mèo chibi (đầu to, 28 hàng cao), còn bản đi ngang là mèo thân dài, đầu nhỏ, chân dài, chỉ cao 18 hàng và không có khăn, nên đổi tư thế là thành hai con khác nhau và bị co thấp xuống.
   - Vẽ lại khung đi ngang theo kiểu chibi: đầu to, táo trên đầu, hai tai, khăn len, thân ngắn có sọc, bụng kem, chân ngắn, đuôi cong lên. Cao 26 hàng (bản đứng yên 28), chạm đáy ảnh như bản đứng yên nên chân không bị lơ lửng.
   - Mắt đi ngang vẽ bằng code (3x3 điểm ảnh, tròng xanh, đốm sáng) nên vẫn chớp được; hàm `eye` tách riêng cho dễ chỉnh.
   - Giữ nguyên 4 nhịp chân, nhún thân và cờ `FLIP`.
   - **Kiểm tra**: vẽ 4 khung ra ảnh để so với bản đứng yên, kiểm tra cú pháp bằng `node --check`. **Chưa chạy Electron, chưa thử trên Windows thật.** Chưa đụng tới vị trí đứng trong thanh tác vụ (`main.js`, `--ground`).

28. **Chatbot tự học thông minh hơn, sửa lệnh tắt, sửa dáng đứng trong thanh tác vụ** (`src/clippy-app.html`): bạn báo nói "tắt bot" mà bot không hiểu, và dạy "học lệnh ctrl+c để copy" thì bot coi cả câu dạy là một câu hỏi chưa biết rồi lưu câu trả lời, hỏi lại thì ra đúng câu đó.
   - **Hiểu câu dạy**: "học lệnh ctrl+c để copy", "dạy bạn ctrl+v là dán", "ctrl+z nghĩa là hoàn tác", "khi mình nói chào thì trả lời xin chào sếp", "họp nhóm = mai 8h họp nhóm". Nếu vế sau là lệnh bot đã hiểu (xem lịch, tạo việc, tắt bot...) thì học thành **lệnh tắt** (alias), còn không thì nhớ thành **câu trả lời**, hỏi theo cả hai vế đều ra ("ctrl+c" hay "copy"). Không đụng tới "nhớ rằng ..." và các câu như "học bài lúc 8h mai" (vẫn tạo việc).
   - **Khớp câu chính xác hơn**: ngoài giống ký tự còn phải chung ít nhất một từ nội dung, nếu không thì bị hạ điểm, nên đỡ trả lời nhầm.
   - **Biết sẵn 16 phím tắt thông dụng** (Ctrl+C/X/V/Z/Y/A/S/F/P/T/W, Alt+Tab, Win+D/L/Shift+S, Ctrl+Shift+Esc), hỏi "ctrl+v là gì" hoặc "phím dán là gì" là trả lời được, không cần dạy. Câu bạn dạy luôn được ưu tiên hơn.
   - **Lệnh tắt hiểu rộng hơn**: "tắt Mochi đi", "tắt con bot này đi", "tat bot", "dừng bot", "ngừng hoạt động đi", "tạm biệt tắt đi". Chỉ nhận khi cả câu chỉ có lời tắt cộng tên bot hoặc từ đệm, nên "tắt đèn", "tắt thông báo", "tắt nhạc" không bị nhận nhầm. Lệnh đã dạy mà trỏ tới "tắt bot" hoặc "đổi ava" cũng chạy được.
   - **Đứng trong thanh tác vụ**: khi bị thu nhỏ xuống thanh tác vụ, nhân vật tự vừa chiều cao thanh và đứng giữa thanh (trước đây luôn cách đáy 2 px nên bị lệch). **Chưa thử trên Windows thật**; nếu thấy lệch thì chỉnh hàm `dockGround` trong `clippy-app.html`.
   - **Kiểm tra**: chạy trong Chromium không giao diện, gọi thẳng các luồng: dạy và hỏi lại ctrl+c, dạy lệnh "bye = tắt bot", "họp nhóm = mai 8h họp nhóm" tạo đúng việc, 17 câu thử lệnh tắt, "học bài lúc 8h mai" và "nhớ rằng ..." vẫn như cũ, không có lỗi JavaScript. **Chưa chạy Electron thật.**

29. **Chia nhỏ `clippy-app.html` thành các thư mục con** (`src/clippy-app.html`, `src/ui/`, `tools/`): file này to 261 KB, 3.258 dòng, gồm cả CSS, font, dữ liệu 2.000 phim và toàn bộ code, nên mở và sửa rất khó.
   - `src/clippy-app.html` giờ chỉ còn khung trang (6,7 KB): CSP, thẻ `<link>` và `<script>`. Thứ tự nạp giữ nguyên như trước nên kết quả không đổi.
   - `src/ui/css/` (8 file: màu và reset, lịch, nhân vật, chat, cài đặt, thanh tác vụ, kính), `src/ui/js/` (31 file nhóm theo `core/`, `character/`, `themes/`, `calendar/`, `agent/` (có `learning/` và `providers/`), `commands/`, `pet/`, `app/`), `src/ui/data/film-db/` (2.000 phim chia 4 file, mỗi file 500 phim), `src/ui/data/film-looks-ai/`. File lớn nhất còn lại là font (48 KB), rồi các file dữ liệu phim (khoảng 18 KB); file code lớn nhất là `agent/local.js` (8,5 KB).
   - **Font Inter** trước nhúng base64 trong HTML, giờ là 2 file `.woff2` thật ở `src/ui/fonts/` (nhỏ hơn khoảng 25%). CSP đổi `style-src` và `font-src` thêm `file:` để nạp được.
   - Xóa `OFF_RE` (biểu thức tắt cũ không còn được dùng sau mục 28).
   - **Script build**: `build-film-colors.js` và `build-film-looks.js` không còn sửa trong HTML mà ghi các file nhỏ qua `tools/lib/write-data.js` (tự tính lại số file `part-N.js`).
   - **Kiểm tra**: so cùng một trang cũ và mới trong Chromium (màn hình chính, Mochi đang đi, khung chủ đề) thì ảnh chụp **giống từng điểm ảnh**, không lỗi JavaScript, font vẫn nạp, FILMDB còn đủ 2.000 phim giống hệt. Phân tích mã báo không có hàm nào bị gọi trước khi nạp xong. Chạy lại các bài thử dạy lệnh, lệnh tắt, đứng trong thanh tác vụ: kết quả y như trước. Kiểm tra cú pháp các script build, và thử bộ ghi dữ liệu với `film-colors.json` (2.000 phim) và `film-looks.json` (449 phim): đọc lại ra đúng nội dung. **Chưa chạy Electron thật, chưa chạy `npm run dist`; chưa chạy build-film-* với khóa thật.** `main.js` và `preload.js` chưa đụng tới.

30. **Sửa lỗi `npm start` trên máy mới** (`tools/log-change.js`, `package.json`): `log-change.ps1` gọi `Get-FileHash` mà PowerShell máy mới không có, lỗi này chặn luôn `npm start` (script `prestart`). Viết lại thành `tools/log-change.js` (Node, không cần PowerShell), script `log` trong `package.json` trỏ sang file mới, và nếu bước ghi nhật ký lỗi thì chỉ in cảnh báo chứ không chặn app. `log-change.ps1` giữ lại nhưng không còn dùng. **Kiểm tra** bằng Node: lần đầu tạo mốc, không đổi gì, có sửa/thêm/xóa, có ghi chú, file mốc hỏng, README dùng CRLF. Chưa chạy trên Windows thật.

### 2026-12-09

31. **Đưa cấu trúc thư mục mới lên repo** (`src/clippy-app.html`, `src/ui/css`, `src/ui/js`, `src/ui/data`, `src/ui/fonts`, `tools`): commit "update folder + mochi", đưa bản đã chia nhỏ ở mục 29 và cập nhật Mochi lên GitHub.
32. **Thêm CI trên GitHub Actions** (`.github/workflows/ci.yml`, `package.json`, `test/parser.test.js`): mỗi lần push lên `main` hoặc mở pull request, chạy trên Windows: kiểm tra cú pháp mọi file `.js` rồi chạy `npm test` (test bộ đọc ngày giờ tiếng Việt).
33. **Mochi đi và chạy giống mèo** (`src/characters/mochi-cat.js`, `src/characters/mochi-walk.js`, `src/ui/js/pet/behaviour.js`): vẽ lại dáng đi 8 khung (từng chân một), thêm dáng chạy phi nước đại 8 khung, tốc độ chạy 130px/giây.
34. **Sửa Mình nhí tự mặc đồ Dune** (`src/clippy-app.html`, `src/ui/js/app/theme-panel.js`, `src/ui/js/themes/engine.js`): trang phục theo chủ đề giờ tắt sẵn, mặc định áo xanh; chỉ đổi khi tick "Nhân vật và avatar đổi màu theo chủ đề".
35. **Viết lại README, tách nhật ký sang CHANGELOG.md** (`README.md`, `CHANGELOG.md`, `docs/minh-nhi.png`, `docs/mochi.gif`): README ngắn gọn có ảnh minh họa; sau đó bổ sung lệnh nhanh, liquid glass và các mẫu ngày giờ mới.
36. **Hiểu ngày giờ tiếng Việt tốt hơn và thêm lệnh nhanh** (`src/ui/js/calendar/parser.js`, `src/ui/js/commands/extra.js`, `src/ui/js/commands/go.js`, `src/ui/js/agent/core.js`, `src/ui/js/agent/local.js`, `src/main.js`, +4 file khác): hiểu "30 phút nữa", "2 tiếng nữa", thứ viết bằng chữ, "cuối tuần", "15 tháng 1", "9h kém 15", "tối nay", "chiều mai". Lệnh nhanh không cần AI: hẹn giờ, pomodoro, ghi chú, tính toán, mở web/ứng dụng, lệnh gõ tắt bằng "/". Thêm `test/commands.test.js`, mở rộng `test/parser.test.js`.
37. **Giao diện liquid glass, đợt 1** (`src/ui/css/motion.css`, `src/ui/js/app/liquid.js`, `src/clippy-app.html`): nút nảy kiểu lò xo, gợn sóng khi bấm, vệt sáng theo chuột, hiệu ứng mở/đóng khung chat, cài đặt và lịch.
38. **Bỏ tự ghi nhật ký mỗi lần `npm start`** (`package.json`): gỡ `prestart`; chỉ ghi khi chạy `npm run log`.
39. **Liquid glass thật cho khung chat và các nút** (`src/ui/css/liquid-glass.css`, `src/clippy-app.html`): khung chat dựng bằng bộ lọc SVG, thân khung nối với giọt đuôi bằng cổ mềm và có viền kính dày (sáng trên-trái, hắt lại dưới-phải); khung đặc (`--ga:1`) vì cửa sổ trong suốt không làm mờ được màn hình thật. Nút gợi ý, Gửi, Có/Không, huy hiệu, đóng/xóa thành viên kính; ô nhập thành máng lõm.
40. **Thêm** (`tools/changelog-commit.js`, `tools/migrate-changelog.js`): đánh số changelog tự động
41. **Thay đổi**: fix changelog
42. **Thay đổi** (`.githooks/post-commit`, `package.json`, `tools/auto-commit.js`, `tools/changelog-commit.js`): add a auto commit
43. **CI** (`.github/dependabot.yml`, `.github/workflows/ci.yml`, `.github/workflows/release.yml`, `electron-builder.yml`, `tools/ci-prepare-build.js`, `tools/release-notes.js`): CI/CD mạnh hơn, thêm release tự động
44. **Giao diện** (`src/ui/css/liquid-glass.css`): nút Gửi thành kính nhuộm màu nhấn: giữa thân sẫm hơn, đáy sáng lên, vệt bóng cong ở nửa trên, viền sáng bên trong; nút Dừng cùng kiểu nhưng màu đỏ.
45. **Tối ưu** (`src/characters/auto-motion.js`, `src/characters/mochi-walk.js`, `src/clippy-app.html`, `src/main.js`, `src/ui/css/liquid-glass.css`, `src/ui/js/agent/ai-call.js`, +2 file khác): vệt sáng theo chuột dịch bằng transform thay vì vẽ lại cả khung chat; gộp các timer chạy mãi thành một nhịp chỉ chạy khi nhân vật đi hoặc gõ; sửa lỗi ngủ giữa đường vẫn chạy 60 khung hình/giây; gom chữ AI trả lời mỗi khung hình ghi một lần; hỏi vị trí chuột thưa lại khi đứng yên; không chạy PowerShell theo dõi cửa sổ khi chọn "Giữ nguyên"; tắt kiểm tra chính tả ô chat.
46. **Thay đổi** (`.github/workflows/ci.yml`, `.github/workflows/release.yml`, `.gitignore`, `README.md`, `electron-builder.yml`, `package.json`, +62 file khác): change to typescripts
47. **Thay đổi** (`.prettierignore`, `.prettierrc.json`, `README.md`, `package.json`, `src/characters/auto-motion.ts`, `src/characters/index.ts`, +50 file khác): more fix
48. **Thay đổi** (`README.md`, `docs/GIAO-DIEN.md`, `docs/KIEM-TRA-THU-CONG.md`, `electron-builder.yml`, `package.json`, `src/characters/auto-motion.ts`, +55 file khác): major fix and upgrade
49. **Thay đổi** (`src/characters/index.ts`, `src/characters/mochi-pose.ts`, `src/characters/mochi-walk.ts`, `src/test/smoke.test.ts`, `src/ui/js/character/render.ts`, `src/ui/js/character/sprites.ts`): update bot model
50. **Thay đổi** (`README.md`, `docs/KIEM-TRA-THU-CONG.md`, `src/characters/auto-motion.ts`, `src/characters/index.ts`, `src/characters/mochi-pose.ts`, `src/characters/ultron.ts`, +9 file khác): fix char and add ultron
51. **Thay đổi** (`README.md`, `package.json`, `src/characters/ultron.ts`, `src/characters/mochi-pose.ts`, `src/characters/mochi-walk.ts`, `src/ui/js/character/sprites.ts`, +8 file khác): vẽ lại Ultron 40x64, sửa nốt lỗi nhân vật, thêm test điểm ảnh
52. **Thay đổi** (`README.md`, `docs/GIAO-DIEN.md`, `docs/KIEM-TRA-THU-CONG.md`, `package.json`, `src/characters/mochi-pose.ts`, `src/characters/mochi-walk.ts`, +8 file khác): fix some model error and update ultron model
53. **Thay đổi** (`README.md`, `src/test/characters.test.ts`, `src/ui/js/character/sprites.ts`, `src/ui/js/commands/avatar.ts`): update model
54. **Thay đổi** (`README.md`, `docs/GIAO-DIEN.md`, `docs/KIEM-TRA-THU-CONG.md`, `docs/minh-nhi.png`, `docs/zune.png`, `src/test/characters.test.ts`, +4 file khác): change default model name and hair
55. **Thay đổi** (`README.md`, `docs/GIAO-DIEN.md`, `src/clippy-app.html`, `src/ui/data/film-db/index.js`, `src/ui/data/film-db/part-1.js`, `src/ui/data/film-db/part-2.js`, +16 file khác): remove flim and some char model

### 2026-12-10
56. **Thay đổi** (`build.py`, `compose.py`, `src/ui/js/character/sprites.ts`, `tools/sentinel/build.py`, `tools/sentinel/compose.py`): add .py

### 2026-12-11
57. **Thay đổi** (`src/characters/hollow-sovereign.ts`, `src/characters/index.ts`, `src/test/characters.test.ts`, `src/ui/js/character/sprites.ts`): Them Hollow Sovereign, ve lai dau Zune
58. **Thêm** (`src/characters/hollow-sovereign.ts`, `src/test/characters.test.ts`): add Hollow Sovereign character, redraw default Zune head

### 2026-12-14
59. **Thay đổi** (`README.md`, `docs/clippy-bot.png`, `src/ui/js/agent/ai-call.ts`, `src/ui/js/agent/providers/claude.ts`, `src/ui/js/agent/tools.ts`, `src/ui/js/commands/avatar.ts`, +2 file khác): update bot memory
60. **Thay đổi** (`src/main/browser-tab.ts`, `src/main/ipc.ts`, `src/test/commands.test.ts`, `src/test/smoke.test.ts`, `src/ui/js/commands/extra.ts`): update searching keyword
61. **Thay đổi** (`src/main/ipc.ts`, `src/main/sgu-sync.ts`, `src/preload.ts`, `src/ui/js/calendar/parser.ts`, `src/ui/js/core/state.ts`): connect bot to calender

### 2026-12-15
62. **Thay đổi** (`src/main/ipc.ts`, `src/main/sgu-merge.ts`, `src/main/sgu-sync.ts`, `src/main/tray.ts`, `src/preload.ts`, `src/test/sgu.test.ts`, +3 file khác): 2 way connect
63. **Thay đổi** (`docs/zune.png`, `src/main/sgu-merge.ts`, `src/test/sgu.test.ts`): small update
64. **Thay đổi** (`src/main/ipc.ts`, `src/main/sgu-merge.ts`, `src/main/sgu-read-core.ts`, `src/main/sgu-read.ts`, `src/main/sgu-sync.ts`, `src/preload.ts`, +5 file khác): update bot + calender
65. **Thay đổi** (`README.md`, `docs/GIAO-DIEN.md`, `docs/KIEM-TRA-THU-CONG.md`, `package.json`, `src/clippy-app.html`, `src/main/ipc.ts`, +32 file khác): bot now can read calender

### 2026-12-16
66. **Sửa** (`README.md`, `src/main/sgu-read.ts`, `src/main/sgu-sync.ts`, `src/main/state.ts`, `src/main/watch-script.ts`, `src/main/watcher.ts`, +10 file khác): lich hoc, taskbar, animation treo/nhay, them viec vao SGU Workspace

### 2026-12-17
67. **Thay đổi** (`src/main/sgu-read.ts`, `src/main/sgu-sync.ts`, `src/main/watch-script.ts`, `src/main/window.ts`, `src/test/smoke.test.ts`, `src/ui/css/motion.css`, +6 file khác): small logic update

### 2026-12-18
68. **Thay đổi** (`README.md`, `src/main/sgu-read.ts`, `src/main/sgu-sync.ts`, `src/test/smoke.test.ts`, `src/ui/js/agent/add-plan.ts`, `src/ui/js/agent/tools.ts`): add repeat
69. **Thêm** (`src/main/sgu-read.ts`, `src/test/smoke.test.ts`, `src/ui/js/agent/add-plan.ts`, `src/ui/js/agent/local.ts`, `src/ui/js/agent/plan-find.ts`, `src/ui/js/agent/schedule.ts`, +1 file khác): hiểu tiếng Việt không dấu, hỏi chi tiết việc đã thêm, sửa lỗi hiểu giờ/thời lượng/lặp. - Gõ có dấu hoặc không dấu: thêm lịch, hỏi lịch, hỏi lịch thi - Hỏi chi tiết việc đã thêm (plan-find), việc thi tự thêm hiện trong lịch thi - Sửa: 3h chiều mai, 12h đêm, 1,5 tiếng, gặp khách không phải gấp - Sửa: hôm kia, mấy giờ <việc> không bị trả lời giờ hiện tại, có gió/còn giấy không phải hỏi lịch - Báo đúng lỗi: ngày không có thật, giờ không hợp lệ, thiếu giờ/tên, kiểu lặp không hỗ trợ - Lặp mỗi ngày bỏ lần hôm nay đã qua giờ - Thêm test cho các trường hợp trên

### 2026-12-21
70. **Thay đổi** (`README.md`, `src/main/sgu-read.ts`, `src/main/sgu-sync.ts`, `src/main/watch-script.ts`, `src/test/smoke.test.ts`, `src/ui/js/agent/add-plan.ts`, +4 file khác): i dont remember what i did
71. **Thay đổi** (`src/main/ipc.ts`, `src/main/system.ts`, `src/main/tray.ts`, `src/preload.ts`, `src/test/due.test.ts`, `src/test/follow.test.ts`, +17 file khác): mass update
72. **Thay đổi** (`README.md`, `src/ui/css/pet.css`, `src/ui/js/agent/local.ts`, `src/ui/js/agent/tools.ts`, `src/ui/js/commands/extra.ts`, `src/ui/js/pet/gag.ts`): mass fix
73. **Thay đổi** (`package.json`): 1.0.1

### 2026-12-22
74. **Sửa** (`src/test/smoke.test.ts`): test việc lặp phụ thuộc giờ chạy
75. **Thay đổi** (`package.json`): 1.0.2
76. **Dọn code** (`src/characters/auto-motion.ts`, `src/characters/mochi-pose.ts`, `src/ui/js/agent/ai-call.ts`, `src/ui/js/agent/local.ts`, `src/ui/js/pet/gag.ts`, `src/ui/js/pet/remind.ts`, +2 file khác): dọn code thừa, đệm dữ liệu nhắc lịch, sửa trò tự diễn

### 2026-12-24
77. **Thay đổi** (`README.md`, `src/main/sgu-read-core.ts`, `src/main/sgu-read.ts`, `src/main/sgu-sync.ts`, `src/test/sgu-read.test.ts`, `src/test/smoke.test.ts`): update planner theo calender
78. **Thay đổi** (`README.md`, `src/main/sgu-read.ts`, `src/test/due.test.ts`, `src/ui/js/agent/schedule.ts`, `src/ui/js/agent/tools.ts`, `src/ui/js/pet/due.ts`, +1 file khác): some update and fix

### 2026-12-25
79. **Thay đổi** (`package.json`): 1.0.3
80. **Thay đổi** (`src/main/sgu-read.ts`, `src/test/smoke.test.ts`, `src/ui/js/agent/add-plan.ts`, `src/ui/js/agent/ai-call.ts`, `src/ui/js/agent/done-plan.ts`, `src/ui/js/agent/edit-plan.ts`, +7 file khác): update somes text
81. **Thay đổi** (`package.json`): 1.0.4
