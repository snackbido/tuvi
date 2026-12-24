const crypto = require('crypto');
const { ApiError } = require('../errors');
const { lapLaSoDaKiem, kiemThongTinSinh } = require('./input');
const { timNguoiMua, taoNguoiMua, khongThay } = require('./buyer-auth');
const { tinhTien } = require('./pricing');
const { laPhanCung } = require('../core/cung');
const { moKhoa } = require('./unlock');

// Không có 0/O, 1/I/L để tránh gõ nhầm.
const CHU = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const taoMaDon = () => `TV${Array.from({ length: 8 }, () => CHU[crypto.randomInt(CHU.length)]).join('')}`;

/** Ảnh mã VietQR (https://www.vietqr.io/danh-sach-api/link-tao-ma-nhanh/). Chưa cấu hình tài khoản thì để trống. */
function linkQr(nganHang, amount, noiDung) {
  if (!nganHang.bankId || !nganHang.soTaiKhoan) return '';
  const q = new URLSearchParams({ amount: String(amount), addInfo: noiDung });
  if (nganHang.tenTaiKhoan) q.set('accountName', nganHang.tenTaiKhoan);
  return `https://img.vietqr.io/image/${encodeURIComponent(nganHang.bankId)}-${encodeURIComponent(nganHang.soTaiKhoan)}-compact2.svg?${q}`;
}

async function taoDon({ db, cauHinh, vao = {}, ma, jobs }) {
  if (vao.dongYLuu !== true) throw new ApiError(400, 'CAN_DONG_Y', 'Cần bạn đồng ý lưu ngày giờ sinh để đọc lại bài đã mua', { truong: 'dongYLuu' });
  const muon = [...new Set(Array.isArray(vao.parts) ? vao.parts : [])];
  const theoCung = muon.length > 0 && muon.every(laPhanCung);
  if (!theoCung && (!muon.length || muon.some((p) => !cauHinh.gia.moBan.includes(p)))) throw new ApiError(400, 'DU_LIEU_SAI', 'Phần muốn mua chưa đúng hoặc chưa mở bán', { truong: 'parts' });

  // Bài theo cung không phụ thuộc năm xem: ghi năm 0.
  const thongTin = theoCung ? { ...vao, namXem: undefined } : vao;
  const tt = kiemThongTinSinh(thongTin);
  if (!theoCung && tt.namXem === undefined) throw new ApiError(400, 'DU_LIEU_SAI', 'Hãy chọn năm xem', { truong: 'namXem' });
  lapLaSoDaKiem(thongTin); // năm xem phải nằm trong các đại hạn
  const nam = theoCung ? 0 : tt.namXem;

  const kq = await db.giaoDich(async (tx) => {
    let nguoi = await timNguoiMua(tx, ma);
    let maMoi = ma;
    if (!nguoi) { nguoi = await taoNguoiMua(tx); maMoi = nguoi.ma; }

    await tx.query(
      'INSERT INTO charts (buyer_id, birth_date, birth_time, gender, consent_at) VALUES ($1, $2, $3, $4, now()) ON CONFLICT (buyer_id, birth_date, birth_time, gender) DO NOTHING',
      [nguoi.id, tt.ngay, tt.gio, tt.gioiTinh],
    );
    const { rows: [laSo] } = await tx.query(
      'SELECT id FROM charts WHERE buyer_id = $1 AND birth_date = $2 AND birth_time = $3 AND gender = $4 FOR UPDATE',
      [nguoi.id, tt.ngay, tt.gio, tt.gioiTinh],
    );
    const { rows: co } = await tx.query('SELECT part FROM entitlements WHERE chart_id = $1 AND view_year = $2', [laSo.id, nam]);
    const daCo = co.map((r) => r.part);
    // Chọn cả gói mà đã có vài phần thì chỉ bán phần còn thiếu.
    const chon = muon.filter((p) => !daCo.includes(p));
    if (!chon.length) throw new ApiError(409, 'DA_MUA', 'Phần này bạn đã mua rồi');

    const { rows: [{ tong }] } = await tx.query(
      "SELECT COALESCE(SUM(amount), 0)::int AS tong FROM orders WHERE chart_id = $1 AND view_year = $2 AND status = 'da_tra'",
      [laSo.id, nam],
    );
    const amount = tinhTien({ gia: cauHinh.gia, chon, daCo, daTra: tong });

    // Đơn chờ giống hệt thì dùng lại.
    const { rows: [cu] } = await tx.query(
      "SELECT code FROM orders WHERE chart_id = $1 AND view_year = $2 AND status = 'cho' AND amount = $3 AND parts @> $4::text[] AND parts <@ $4::text[]",
      [laSo.id, nam, amount, chon],
    );
    let code = cu?.code;
    let bai = [];
    if (!code) {
      code = taoMaDon();
      const { rows: [don] } = await tx.query(
        'INSERT INTO orders (code, buyer_id, chart_id, view_year, parts, amount) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
        [code, nguoi.id, laSo.id, nam, chon, amount],
      );
      if (amount === 0) bai = (await moKhoa(tx, don)) || [];
    }
    return { code, amount, ma: maMoi, bai };
  });

  kq.bai.forEach((id) => jobs.chay(id));
  return {
    code: kq.code,
    amount: kq.amount,
    qr: kq.amount > 0 ? linkQr(cauHinh.nganHang, kq.amount, kq.code) : '',
    lienKet: `${cauHinh.webUrl}/#ma=${kq.ma}`,
    giaLap: cauHinh.paymentMode === 'fake',
  };
}

async function trangThaiDon(db, code, buyerId) {
  const { rows } = await db.query('SELECT status FROM orders WHERE code = $1 AND buyer_id = $2', [code, buyerId]);
  if (!rows[0]) throw khongThay();
  return { status: rows[0].status };
}

module.exports = { taoDon, trangThaiDon, taoMaDon, linkQr };
