/* Cấu hình nhà cung cấp AI (Claude, Gemini) */
import { store } from '../../core/state';
import { late } from '../../core/late';
export const PROV = {
  claude: {
    name: 'Claude',
    def: 'claude-sonnet-5-5',
    ph: 'sk-ant-...',
    note: 'Khóa chỉ lưu trong trình duyệt này và chỉ gửi tới Anthropic.',
  },
  gemini: {
    name: 'Gemini',
    def: 'gemini-3.5-flash',
    ph: 'AIza...',
    note: 'Lấy khóa ở aistudio.google.com/apikey. Khóa chỉ lưu trong trình duyệt này và chỉ gửi tới Google. Ở gói miễn phí, Google có thể dùng nội dung bạn gửi để cải thiện sản phẩm, nên đừng nhập thông tin nhạy cảm.',
  },
};
export const prov = () => (store.ai.provider === 'gemini' ? 'gemini' : 'claude');
late.prov = prov;
export const aiModel = () => store.ai.model || PROV[prov()].def;
