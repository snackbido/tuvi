// Giá và quy tắc trọn gói (data-model.md "Quy tắc giá").
const PHAN = {
  dai_han: 'Giai đoạn mười năm bạn đang đi qua.',
  luu_nien: 'Diễn biến của năm bạn chọn xem.',
  tieu_han: 'Góc nhìn thứ hai cho năm bạn chọn xem.',
};

const bangGia = (gia) => ({
  le: gia.le,
  tronGoi: gia.tronGoi,
  phan: Object.entries(PHAN).map(([ma, moTa]) => ({ ma, moTa, moBan: gia.moBan.includes(ma) })),
});

/** Số phải trả cho các phần muốn mua, biết đã có phần nào và đã trả bao nhiêu cho cùng lá số và năm. */
function tinhTien({ gia, chon, daCo = [], daTra = 0 }) {
  const le = chon.reduce((t, p) => t + gia.le[p], 0);
  const duGoi = gia.moBan.length > 1 && gia.moBan.every((p) => chon.includes(p) || daCo.includes(p));
  return duGoi ? Math.min(le, Math.max(0, gia.tronGoi - daTra)) : le;
}

module.exports = { PHAN, bangGia, tinhTien };
