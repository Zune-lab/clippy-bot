/* Hiểu ngày giờ tiếng Việt */
/* ---- Vietnamese date/time parser ---- */
function parse(s){
  let t=' '+s.toLowerCase()+' ',m,now=new Date(),d=new Date(now),day=false,h=null,mi=0;
  const cut=re=>{const r=t.match(re);if(r)t=t.replace(r[0],' ');return r};
  const add=n=>{d.setDate(d.getDate()+n);day=true};
  if(m=cut(/(\d+)\s*tuần\s*(?:nữa|tới|sau)/u))add(7*m[1]);
  else if(m=cut(/(\d+)\s*ngày\s*(?:nữa|tới|sau)/u))add(+m[1]);
  else if(cut(/ngày\s*(?:mốt|kia)|\smốt\s/u))add(2);
  else if(cut(/ngày\s*mai|\smai\s/u))add(1);
  else if(cut(/tuần\s*(?:sau|tới)/u))add(7);
  else if(cut(/hôm\s*nay|\snay\s/u))day=true;
  else if(m=cut(/thứ\s*([2-7])|chủ\s*nhật/u)){const w=m[1]?m[1]-1:0;add((w-d.getDay()+7)%7||7)}
  else if(m=cut(/(\d{1,2})\/(\d{1,2})/)){d.setMonth(m[2]-1,+m[1]);if(d<now)d.setFullYear(d.getFullYear()+1);day=true}
  const pm=/chiều|tối/u.test(t);
  t=t.replace(/sáng|chiều|tối|trưa/gu,' ');
  if(m=cut(/(\d{1,2})\s*(?:giờ|h(?!\p{L})|:)\s*(\d{1,2})?\s*(rưỡi)?/u)){h=+m[1];mi=m[3]?30:+(m[2]||0);if(pm&&h<12)h+=12}
  if(!day&&h===null)return null;
  const hasTime=h!==null;
  if(h===null){h=9;mi=0}
  d.setHours(h,mi,0,0);
  if(!day&&d<now)d.setDate(d.getDate()+1);
  t=t.replace(/(?<=\s)(?:nhắc|mình|tui|tôi|hẹn|lịch|đặt|tạo|giúp|cho|lúc|vào|nhé|nha|nhen|đi|nữa|mỗi|hàng|hằng)(?=\s)/gu,' ').replace(/\s+/g,' ').trim();
  return{title:t?cap(t):'Sự kiện',ts:d.getTime(),hasDay:day,hasTime};
}
const repOf=q=>/(mỗi|hàng|hằng)\s*ngày/u.test(q)?'daily':/(mỗi|hàng|hằng)\s*(tuần|thứ|chủ)/u.test(q)?'weekly':undefined;
