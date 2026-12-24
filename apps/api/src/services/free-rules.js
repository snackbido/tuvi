// Luật được phép trả cho người chưa mua: chỉ phần tổng quan, không có vận hạn hay luật riêng của từng cung (FR-009).
const dungHanCo = (dk) => Boolean(dk) && typeof dk === 'object' && Object.entries(dk).some(([k, v]) => k === 'hanCo' || dungHanCo(v));

/** Luật của lá số gốc, bỏ mọi thứ thuộc vận hạn. */
function locGoc(khop) {
  return khop
    .filter((r) => r.loai !== 'vanHan' && !dungHanCo(r.dk))
    .map((r) => ({ ...r, noi: r.noi.filter((n) => !n.han) }))
    .filter((r) => r.noi.length > 0);
}

const MENH_THAN = ['Mệnh', 'Thân', 'MenhThan'];
/** Luật viết riêng cho Mệnh, Thân. Thân cư cung nào thì luật riêng của cung ấy vẫn không tính. */
const choMenhThan = (r) => [].concat(r.dk.pv ?? 'Mệnh').every((p) => MENH_THAN.includes(p));

/** Luật cho bài tổng quan miễn phí: nguyên tắc chung, cung Mệnh và Thân. Giữ đủ trường để viết lời nhắn. */
function locMienPhi(khop) {
  return locGoc(khop)
    .map((r) => (choMenhThan(r) ? r : { ...r, noi: r.noi.filter((n) => n.chung || n.cung === 'Mệnh') }))
    .filter((r) => r.noi.length > 0);
}

/** Bản rút gọn được phép gửi ra trình duyệt. */
const luatMienPhi = (khop) => locMienPhi(khop).map(({ id, ten, y, tc, ts, nguon, noi, nhay }) => ({ id, ten, y, tc, ts, nguon, noi, nhay }));

module.exports = { locGoc, locMienPhi, luatMienPhi };
