/* FILMDB: màu đặc trưng của từng phim thật (ước lượng, chưa đo từ poster). Chọn màu nào cũng luôn ra một phim gần nhất, nên không cần bịa */
/* Dữ liệu chia thành các file part-N.js (mỗi file 500 phim) để dễ mở và sửa. tools/build-film-colors.js tự ghi lại các file này và con số N bên dưới. */
const FILMDB=[];
(function(N){for(var i=1;i<=N;i++)document.write('<script src="ui/data/film-db/part-'+i+'.js"><\/script>')})(4);
