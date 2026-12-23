// Luật cho bài trả phí: nguyên tắc chung và luật khớp ở đúng cung hạn đó.
const NHAN = { dai_han: 'đại hạn', luu_nien: 'lưu niên', tieu_han: 'tiểu hạn' };

function luatTraPhi(khop, loai) {
  const nhan = NHAN[loai];
  if (!nhan) throw new Error('Loại bài không đúng');
  return khop.flatMap((r) => {
    if (r.noi.some((n) => n.chung)) return [r];
    // Nhãn có thể gộp nhiều hạn, ví dụ "đại hạn, lưu niên": chỉ giữ nhãn đang bán.
    const noi = r.noi.filter((n) => n.han?.split(', ').includes(nhan)).map((n) => ({ ...n, han: nhan }));
    return noi.length ? [{ ...r, noi }] : [];
  });
}

module.exports = { luatTraPhi, NHAN };
