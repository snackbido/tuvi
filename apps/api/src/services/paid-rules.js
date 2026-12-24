// Luật cho bài trả phí: nguyên tắc chung và luật khớp ở đúng cung hạn hoặc đúng cung đang luận.
const { CUNG, laPhanCung } = require('../core/cung');
const { locGoc } = require('./free-rules');
const NHAN = { dai_han: 'đại hạn', luu_nien: 'lưu niên', tieu_han: 'tiểu hạn' };

function luatTraPhi(khop, loai) {
  if (laPhanCung(loai)) {
    return locGoc(khop)
      .map((r) => ({ ...r, noi: r.noi.filter((n) => n.chung || n.cung === CUNG[loai]) }))
      .filter((r) => r.noi.length > 0);
  }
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
