// Luật được phép trả cho người chưa mua: không có gì thuộc vận hạn (FR-009).
const dungHanCo = (dk) => Boolean(dk) && typeof dk === 'object' && Object.entries(dk).some(([k, v]) => k === 'hanCo' || dungHanCo(v));

/** Luật đầy đủ trường, dùng để viết lời nhắn cho bài miễn phí. */
function locMienPhi(khop) {
  return khop
    .filter((r) => r.loai !== 'vanHan' && !dungHanCo(r.dk))
    .map((r) => ({ ...r, noi: r.noi.filter((n) => !n.han) }))
    .filter((r) => r.noi.length > 0);
}

/** Bản rút gọn được phép gửi ra trình duyệt. */
const luatMienPhi = (khop) => locMienPhi(khop).map(({ id, ten, y, tc, ts, nguon, noi, nhay }) => ({ id, ten, y, tc, ts, nguon, noi, nhay }));

module.exports = { locMienPhi, luatMienPhi };
