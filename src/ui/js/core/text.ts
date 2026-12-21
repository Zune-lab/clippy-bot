/* chữ thường, bỏ dấu, chỉ còn chữ số và một khoảng trắng giữa các từ: dùng để so khớp câu gõ */
export const plain = (t: string) =>
  t
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
