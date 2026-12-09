// Hình nền máy: ưu tiên TranscodedWallpaper (đúng ảnh đang hiện, kể cả khi hình nền tự đổi), không có thì đọc đường dẫn trong registry
import { nativeImage } from 'electron';
import { execFile } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

let wallCache: { key: string; url: string | null } = { key: '', url: null };
let wallRegPath = '',
  wallRegAt = 0;

function wallFromFile(file: string): string | null {
  // chỉ giải mã + thu nhỏ lại khi file đổi (mtime/size), còn lại trả chuỗi đã có
  try {
    const st = fs.statSync(file),
      key = file + '|' + st.mtimeMs + '|' + st.size;
    if (key === wallCache.key && wallCache.url) return wallCache.url;
    const img = nativeImage.createFromBuffer(fs.readFileSync(file));
    if (img.isEmpty()) return null;
    const url = img.resize({ width: Math.min(96, img.getSize().width) }).toDataURL();
    wallCache = { key, url };
    return url;
  } catch (_) {
    return null;
  }
}

export function wallpaperDataUrl(): Promise<string | null> {
  return new Promise((resolve) => {
    const t = wallFromFile(
      path.join(process.env.APPDATA || '', 'Microsoft', 'Windows', 'Themes', 'TranscodedWallpaper'),
    );
    if (t) return resolve(t);
    if (wallRegPath && Date.now() - wallRegAt < 600000) return resolve(wallFromFile(wallRegPath)); // đường dẫn registry nhớ 10 phút, khỏi chạy reg.exe mỗi phút
    execFile(
      'reg',
      ['query', 'HKCU\\Control Panel\\Desktop', '/v', 'WallPaper'],
      { windowsHide: true },
      (err, out) => {
        const m = !err && /WallPaper\s+REG_SZ\s+(.+)/i.exec(out);
        if (m) {
          wallRegPath = m[1].trim();
          wallRegAt = Date.now();
          resolve(wallFromFile(wallRegPath));
        } else resolve(null);
      },
    );
  });
}
