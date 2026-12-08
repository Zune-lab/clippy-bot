/* LOOKS_AI: diện mạo nhân vật chính của từng phim, do build-film-looks.js cho Claude xem poster rồi mô tả (chạy script thì dòng này tự được điền) */
/* Dữ liệu chia thành các file part-N.js nếu có nhiều phim; N=0 nghĩa là chưa có. tools/build-film-looks.js tự ghi lại các file này và con số N bên dưới. */
const LOOKS_AI={};
(function(N){for(var i=1;i<=N;i++)document.write('<script src="ui/data/film-looks-ai/part-'+i+'.js"><\/script>')})(0);
