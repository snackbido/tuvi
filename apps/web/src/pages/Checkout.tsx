import { type BangGia, type DonHang, LoiApi, type Phan, type ThongTinSinh, type TrangThaiDon } from '@tuvi/shared';
import { type FormEvent, useEffect, useState } from 'react';
import { api, layMa, lienKetRieng, luuMa } from '../api';
import PrivateLink from '../components/PrivateLink';

const TEN: Record<Phan, string> = { dai_han: 'Đại hạn', luu_nien: 'Lưu niên', tieu_han: 'Tiểu hạn' };
const tien = (n: number) => `${n.toLocaleString('vi-VN')} đ`;
const loiCua = (e: unknown, macDinh: string) => (e instanceof LoiApi ? e.message : macDinh);

function Payment({ don, onDaTra, onHuy }: { don: DonHang; onDaTra: () => void; onHuy: () => void }) {
  const [trangThai, setTrangThai] = useState<TrangThaiDon>(don.amount === 0 ? 'da_tra' : 'cho');
  const [loi, setLoi] = useState('');

  useEffect(() => {
    if (trangThai === 'da_tra') onDaTra();
    if (trangThai !== 'cho') return;
    const hen = setInterval(() => {
      api.trangThaiDon(don.code).then((r) => { setLoi(''); setTrangThai(r.status); }, (e) => setLoi(loiCua(e, 'Chưa kiểm tra được thanh toán')));
    }, 3000);
    return () => clearInterval(hen);
  }, [trangThai, don.code, onDaTra]);

  if (trangThai === 'da_tra') return <p className="paid" role="status">Đã nhận thanh toán. Bài luận đang được viết ở mục Bài đã mua bên dưới.</p>;

  return (
    <div className="payment">
      {trangThai === 'cho' ? (
        <>
          {don.qr ? <img className="qr" src={don.qr} alt={`Mã VietQR chuyển ${tien(don.amount)}, nội dung ${don.code}`} /> : <p className="minor">Máy chủ chưa cấu hình tài khoản nhận tiền nên chưa có mã QR.</p>}
          <dl className="pay-info">
            <dt>Số tiền</dt><dd>{tien(don.amount)}</dd>
            <dt>Nội dung</dt><dd><strong>{don.code}</strong></dd>
          </dl>
          <p className="minor" role="status">Chuyển đúng số tiền và nội dung. Trang tự cập nhật khi nhận được tiền.</p>
          {don.giaLap && (
            <button type="button" className="button button-quiet" onClick={() => api.giaLapThanhToan(don.code).catch((e) => setLoi(loiCua(e, 'Không giả lập được')))}>
              Giả lập đã chuyển khoản (chỉ khi phát triển)
            </button>
          )}
        </>
      ) : (
        <p className="notice">Đơn này không còn hiệu lực. Đừng chuyển khoản theo mã cũ.</p>
      )}
      {loi && <p className="notice" role="alert">{loi}</p>}
      <PrivateLink url={don.lienKet.replace(/^.*#ma=/, lienKetRieng(''))} />
      <button type="button" className="button button-quiet" onClick={onHuy}>Chọn lại</button>
    </div>
  );
}

export default function Checkout({ thongTin, namXem, onDaTra }: { thongTin: ThongTinSinh; namXem?: number; onDaTra: () => void }) {
  const [gia, setGia] = useState<BangGia | null>(null);
  const [chon, setChon] = useState<Phan[]>([]);
  const [dongY, setDongY] = useState(false);
  const [dangGui, setDangGui] = useState(false);
  const [loi, setLoi] = useState('');
  const [don, setDon] = useState<DonHang | null>(null);
  const [lanTai, setLanTai] = useState(0);

  useEffect(() => {
    api.bangGia().then((g) => { setGia(g); setLoi(''); }, (e) => setLoi(loiCua(e, 'Chưa tải được bảng giá')));
  }, [lanTai]);

  const moBan = gia?.phan.filter((p) => p.moBan).map((p) => p.ma) ?? [];
  const tronGoi = moBan.length > 1 && moBan.every((p) => chon.includes(p));
  const tong = gia ? (tronGoi ? gia.tronGoi : chon.reduce((t, p) => t + gia.le[p], 0)) : 0;

  async function taoDon(e: FormEvent) {
    e.preventDefault();
    if (!chon.length) return setLoi('Hãy chọn ít nhất một phần');
    if (!dongY) return setLoi('Cần bạn đồng ý lưu thông tin để đọc lại bài đã mua');
    setDangGui(true);
    setLoi('');
    try {
      const d = await api.taoDon({ ...thongTin, namXem, parts: chon, dongYLuu: true });
      const ma = d.lienKet.split('#ma=')[1];
      if (ma && ma !== layMa()) luuMa(ma);
      setDon(d);
    } catch (err) {
      setLoi(loiCua(err, 'Chưa tạo được đơn, hãy thử lại'));
    } finally {
      setDangGui(false);
    }
  }

  return (
    <section aria-labelledby="van-han">
      <h2 className="section-title" id="van-han">Vận hạn{namXem ? ` năm ${namXem}` : ''}</h2>
      {!namXem && <p className="minor">Hãy chọn năm xem nằm trong các đại hạn để mua phần vận hạn.</p>}
      {namXem && don && <Payment don={don} onDaTra={onDaTra} onHuy={() => setDon(null)} />}
      {namXem && !don && !gia && (
        <>
          <p className="minor" role="status">{loi || 'Đang tải bảng giá...'}</p>
          {loi && <button type="button" className="button button-quiet" onClick={() => setLanTai((n) => n + 1)}>Tải lại</button>}
        </>
      )}
      {namXem && !don && gia && (
        <form className="checkout" onSubmit={taoDon} onChange={() => setLoi('')}>
          <ul className="locked">
            {gia.phan.map((p) => (
              <li key={p.ma}>
                <label className="locked-item">
                  <input type="checkbox" disabled={!p.moBan} checked={chon.includes(p.ma)} onChange={(e) => setChon(e.target.checked ? [...chon, p.ma] : chon.filter((x) => x !== p.ma))} />
                  <span><strong>{TEN[p.ma]}</strong><span className="minor">{p.moTa}</span></span>
                </label>
                <span>{p.moBan ? tien(gia.le[p.ma]) : 'Chưa mở bán'}</span>
              </li>
            ))}
          </ul>
          {moBan.length > 1 && (
            <button type="button" className="button button-quiet" aria-pressed={tronGoi} onClick={() => setChon(tronGoi ? [] : moBan)}>
              Trọn gói {moBan.map((p) => TEN[p].toLowerCase()).join(' và ')}: {tien(gia.tronGoi)}
            </button>
          )}
          <p className="total">Tạm tính: <strong>{tien(tong)}</strong>. Nếu đã mua lẻ, trọn gói chỉ tính phần chênh lệch.</p>
          <label className="consent">
            <input type="checkbox" checked={dongY} onChange={(e) => setDongY(e.target.checked)} />
            <span>Tôi đồng ý lưu ngày giờ sinh và giới tính trên cơ sở dữ liệu đám mây (Neon) để đọc lại bài đã mua. Lá số được gửi cho dịch vụ AI Gemini của Google để viết bài.</span>
          </label>
          <button type="submit" className="button" disabled={dangGui}>{dangGui ? 'Đang tạo đơn...' : 'Tạo mã thanh toán'}</button>
          {loi && <p className="notice" role="alert">{loi}</p>}
        </form>
      )}
    </section>
  );
}
