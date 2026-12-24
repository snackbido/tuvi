const { CUNG, laPhanCung } = require('../core/cung');

// Giá và quy tắc trọn gói (data-model.md "Quy tắc giá").
const PHAN = {
  dai_han: 'Giai đoạn mười năm bạn đang đi qua.',
  luu_nien: 'Diễn biến của năm bạn chọn xem.',
  tieu_han: 'Góc nhìn thứ hai cho năm bạn chọn xem.',
};

const MO_TA_CUNG = {
  cung_menh: 'Con người, khí chất và nền tảng cuộc đời.',
  cung_phu_mau: 'Mối quan hệ với cha mẹ, bề trên.',
  cung_phuc_duc: 'Phúc phần, đời sống tinh thần, họ hàng.',
  cung_dien_trach: 'Nhà cửa, đất đai, tài sản tích lũy.',
  cung_quan_loc: 'Công việc, sự nghiệp, học hành.',
  cung_no_boc: 'Bạn bè, đồng nghiệp, người dưới quyền.',
  cung_thien_di: 'Đi xa, giao tiếp, môi trường bên ngoài.',
  cung_tat_ach: 'Những điều nên giữ gìn về sức khỏe.',
  cung_tai_bach: 'Tiền bạc, cách kiếm và giữ tiền.',
  cung_tu_tuc: 'Con cái và mối quan hệ với con.',
  cung_phu_the: 'Hôn nhân, tình cảm, người bạn đời.',
  cung_huynh_de: 'Anh chị em và sự hỗ trợ lẫn nhau.',
};

const bangGia = (gia) => ({
  le: gia.le,
  tronGoi: gia.tronGoi,
  phan: Object.entries(PHAN).map(([ma, moTa]) => ({ ma, moTa, moBan: gia.moBan.includes(ma) })),
  cung: { ...gia.cung, phan: Object.keys(CUNG).map((ma) => ({ ma, moTa: MO_TA_CUNG[ma] })) },
});

/** Số phải trả cho các phần muốn mua, biết đã có phần nào và đã trả bao nhiêu cho cùng lá số và năm (bài theo cung: năm 0). */
function tinhTien({ gia, chon, daCo = [], daTra = 0 }) {
  if (chon.every(laPhanCung)) {
    // Mua nhiều cung không bao giờ đắt hơn gói 12 cung.
    return Math.min(chon.length * gia.cung.le, Math.max(0, gia.cung.tronGoi - daTra));
  }
  const le = chon.reduce((t, p) => t + gia.le[p], 0);
  const duGoi = gia.moBan.length > 1 && gia.moBan.every((p) => chon.includes(p) || daCo.includes(p));
  return duGoi ? Math.min(le, Math.max(0, gia.tronGoi - daTra)) : le;
}

module.exports = { PHAN, bangGia, tinhTien };
