// Mười hai cung có bài luận riêng: mã phần dùng trong đơn hàng và tên cung trên lá số.
const CUNG = {
  cung_menh: 'Mệnh', cung_phu_mau: 'Phụ Mẫu', cung_phuc_duc: 'Phúc Đức', cung_dien_trach: 'Điền Trạch',
  cung_quan_loc: 'Quan Lộc', cung_no_boc: 'Nô Bộc', cung_thien_di: 'Thiên Di', cung_tat_ach: 'Tật Ách',
  cung_tai_bach: 'Tài Bạch', cung_tu_tuc: 'Tử Tức', cung_phu_the: 'Phu Thê', cung_huynh_de: 'Huynh Đệ',
};
const laPhanCung = (phan) => typeof phan === 'string' && Object.hasOwn(CUNG, phan);

module.exports = { CUNG, laPhanCung };
