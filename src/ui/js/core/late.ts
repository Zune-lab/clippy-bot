/* Hàm nằm ở file nạp sau nhưng file nạp trước cần gọi. Chỉ gọi lúc chạy, không gọi lúc nạp.
   Mỗi file nạp sau tự đăng ký hàm của mình ngay dưới chỗ khai báo (late.tên = tên), file nạp trước gọi qua late.tên.
   Chỉ import kiểu (import type) nên không tạo vòng phụ thuộc lúc chạy. */
import type { say } from '../pet/behaviour';
import type { go } from '../commands/go';
import type { prov } from '../agent/providers/config';
import type { local } from '../agent/local';
import type { isOff, offFlow, powerOf, powerFlow } from '../commands/off';
import type { nz, avaCmd } from '../commands/avatar';
import type { extraCmd } from '../commands/extra';

export const late = {} as {
  say: typeof say;
  go: typeof go;
  prov: typeof prov;
  local: typeof local;
  isOff: typeof isOff;
  powerOf: typeof powerOf;
  powerFlow: typeof powerFlow;
  offFlow: typeof offFlow;
  nz: typeof nz;
  avaCmd: typeof avaCmd;
  extraCmd: typeof extraCmd;
};
