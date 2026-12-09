// Danh sách trang web và ứng dụng bot được phép mở
const SITES: Record<string, string> = {
  youtube: 'https://www.youtube.com',
  google: 'https://www.google.com',
  gmail: 'https://mail.google.com',
  facebook: 'https://www.facebook.com',
  github: 'https://github.com',
  drive: 'https://drive.google.com',
};
const APPS: Record<string, string> = {
  notepad: 'notepad.exe',
  calc: 'calc.exe',
  paint: 'mspaint.exe',
  explorer: 'explorer.exe',
};
const SEARCH: Record<string, string> = {
  google: 'https://www.google.com/search?q=',
  youtube: 'https://www.youtube.com/results?search_query=',
};
const own = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);

// what: "youtube" | "calc" | "search:google:<từ khóa>"
export function resolve(what: string): { url?: string; exe?: string } | null {
  if (own(SITES, what)) return { url: SITES[what] };
  if (own(APPS, what)) return { exe: APPS[what] };
  const m = /^search:(\w+):([\s\S]{1,200})$/.exec(what);
  if (m && own(SEARCH, m[1])) return { url: SEARCH[m[1]] + encodeURIComponent(m[2]) };
  return null;
}
