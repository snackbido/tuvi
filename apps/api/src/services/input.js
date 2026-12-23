// Kiểm thông tin sinh và lập lá số, lỗi chỉ rõ trường sai.
const { lapLaSo } = require('../core/la-so');
const { ApiError } = require('../errors');

const sai = (truong, loi) => new ApiError(400, 'DU_LIEU_SAI', loi, { truong });

function kiemThongTinSinh(vao = {}, homNay = new Date()) {
  const m = typeof vao.ngay === 'string' && vao.ngay.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) throw sai('ngay', 'Ngày sinh chưa đúng, hãy nhập đủ ngày, tháng, năm');
  const [nam, thang, ngay] = m.slice(1).map(Number);
  const d = new Date(Date.UTC(nam, thang - 1, ngay));
  if (d.getUTCFullYear() !== nam || d.getUTCMonth() !== thang - 1 || d.getUTCDate() !== ngay) throw sai('ngay', 'Ngày sinh không có trên lịch');
  if (nam < 1900) throw sai('ngay', 'Chỉ lập được lá số cho người sinh từ năm 1900');
  if (d.getTime() > homNay.getTime() + 86400000) throw sai('ngay', 'Ngày sinh không được ở tương lai');

  if (typeof vao.gio !== 'string' || !/^([01]?\d|2[0-3]):[0-5]\d$/.test(vao.gio)) throw sai('gio', 'Giờ sinh phải dạng giờ:phút, từ 00:00 đến 23:59');
  if (vao.gioiTinh !== 'nam' && vao.gioiTinh !== 'nu') throw sai('gioiTinh', 'Hãy chọn giới tính');

  const coNamXem = vao.namXem !== undefined && vao.namXem !== null && vao.namXem !== '';
  if (coNamXem && !(Number.isInteger(vao.namXem) && vao.namXem >= 1900 && vao.namXem <= 2200)) throw sai('namXem', 'Năm xem chưa đúng');

  return { ngay: `${nam}-${thang}-${ngay}`, gio: vao.gio, gioiTinh: vao.gioiTinh, namXem: coNamXem ? vao.namXem : undefined };
}

const trongDaiHan = (laSo) => {
  const tuoi = laSo.han.tuoiAm;
  return laSo.cung.some((c) => tuoi >= c.daiHan[0] && tuoi <= c.daiHan[1]);
};

/** Không chọn năm xem: lấy năm nay, nếu năm nay ngoài các đại hạn thì chỉ lập lá số gốc. */
function lapLaSoDaKiem(vao, homNay = new Date()) {
  const tt = kiemThongTinSinh(vao, homNay);
  const laSo = lapLaSo({ ...tt, namXem: tt.namXem ?? homNay.getFullYear() });
  if (trongDaiHan(laSo)) return laSo;
  if (tt.namXem !== undefined) {
    const dau = Math.min(...laSo.cung.map((c) => c.daiHan[0]));
    const cuoi = Math.max(...laSo.cung.map((c) => c.daiHan[1]));
    const namGoc = laSo.han.namXem - laSo.han.tuoiAm + 1;
    throw sai('namXem', `Năm xem phải từ ${namGoc + dau - 1} đến ${namGoc + cuoi - 1}`);
  }
  return lapLaSo({ ...tt, namXem: undefined });
}

module.exports = { kiemThongTinSinh, lapLaSoDaKiem };
