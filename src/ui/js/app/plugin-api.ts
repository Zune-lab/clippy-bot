/* Hợp đồng giữa giao diện và plugin nhân vật (src/characters/*.ts).
   Plugin là script riêng, nạp trước bundle nên không import được; chúng đọc window.CLIPPY trong sự kiện 'load'
   (lúc đó bundle đã chạy xong). Đây là TOÀN BỘ phần giao diện plugin được dùng; cần thêm gì thì thêm vào đây và vào globals.d.ts.
     CH, A, clip, RM, pet, paintEyes: dùng trực tiếp
     cur, base: chỉ đọc (luôn là giá trị hiện tại)
     pk: khóa tư thế vừa vẽ, đọc và ghi được
     hooks.paint: hàm vẽ nhân vật; plugin bọc hàm này để vẽ dáng riêng
     ava: bảng id nhân vật -> hàm (C) trả về canvas khung đứng yên để cắt làm ảnh đại diện (null = dùng sprite tĩnh).
       Plugin vẽ dáng riêng bằng code đăng ký ở đây để ảnh đại diện cùng nét vẽ với lúc chạy.
     redrawAva: vẽ lại ảnh đại diện (gọi sau khi đăng ký ở ava) */
import { A, clip, pet } from '../core/state';
import { CH } from '../character/sprites';
import { base, cur, hooks, paintEyes, poseKey } from '../character/render';
import { RM } from '../pet/behaviour';
import { drawAva } from '../themes/engine';

window.CLIPPY = {
  CH,
  A,
  clip,
  RM,
  pet,
  paintEyes,
  hooks,
  ava: {},
  redrawAva: drawAva,
  get cur() {
    return cur;
  },
  get base() {
    return base;
  },
  get pk() {
    return poseKey.get();
  },
  set pk(k) {
    poseKey.set(k);
  },
};
