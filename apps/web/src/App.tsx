import { type LaSo, LoiApi, type ThongTinSinh } from '@tuvi/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, nhanMaTuDiaChi } from './api';
import ChartGrid from './components/ChartGrid';
import Reading from './components/Reading';
import BirthForm, { type LoiTruong } from './pages/BirthForm';
import Checkout from './pages/Checkout';
import MyReadings from './pages/MyReadings';

nhanMaTuDiaChi();

export default function App() {
  // lan tăng mỗi lần lập lá số để phần luận bắt đầu lại.
  const [xem, setXem] = useState<{ laSo: LaSo; thongTin: ThongTinSinh; lan: number } | null>(null);
  const soLan = useRef(0);
  const [dangGui, setDangGui] = useState(false);
  const [loiTruong, setLoiTruong] = useState<LoiTruong>({});
  const [loiChung, setLoiChung] = useState('');
  const ketQua = useRef<HTMLElement>(null);
  const [lamMoi, setLamMoi] = useState(0);
  const taiLaiBaiMua = useCallback(() => setLamMoi((n) => n + 1), []);

  // Dán liên kết riêng vào đúng tab đang mở.
  useEffect(() => {
    const doi = () => { if (nhanMaTuDiaChi()) taiLaiBaiMua(); };
    window.addEventListener('hashchange', doi);
    return () => window.removeEventListener('hashchange', doi);
  }, [taiLaiBaiMua]);

  async function lapLaSo(v: ThongTinSinh) {
    setDangGui(true);
    setLoiChung('');
    try {
      const { laSo } = await api.xemTruoc(v);
      setXem({ laSo, thongTin: v, lan: ++soLan.current });
      requestAnimationFrame(() => ketQua.current?.scrollIntoView({ block: 'start' }));
    } catch (e) {
      // Bỏ lá số cũ để không bị hiểu là kết quả của thông tin vừa nhập.
      setXem(null);
      if (e instanceof LoiApi && e.truong) setLoiTruong({ [e.truong]: e.message });
      else setLoiChung(e instanceof LoiApi ? e.message : 'Không lập được lá số, hãy thử lại');
    } finally {
      setDangGui(false);
    }
  }

  return (
    <main className="page">
      <h1 className="title">Lập lá số tử vi</h1>
      <p className="lead">Nhập ngày giờ sinh để xem 12 cung. Lập lá số không lưu lại thông tin của bạn.</p>
      <BirthForm dangGui={dangGui} loi={loiTruong} onGui={lapLaSo} onLoi={setLoiTruong} />
      {loiChung && <p className="notice" role="alert">{loiChung}</p>}
      <section ref={ketQua}>
        {xem ? (
          <>
            <h2 className="section-title">Lá số của bạn</h2>
            <ChartGrid laSo={xem.laSo} />
            <h2 className="section-title">Tổng quan lá số</h2>
            <Reading key={xem.lan} thongTin={xem.thongTin} />
            <Checkout key={`cung-${xem.lan}`} nhom="cung" thongTin={xem.thongTin} onDaTra={taiLaiBaiMua} />
            <Checkout key={`han-${xem.lan}`} nhom="han" thongTin={xem.thongTin} namXem={xem.laSo.han?.namXem} onDaTra={taiLaiBaiMua} />
          </>
        ) : (
          <p className="empty">Lá số sẽ hiện ở đây sau khi bạn điền đủ ngày, giờ và giới tính.</p>
        )}
      </section>
      <MyReadings lamMoi={lamMoi} />
    </main>
  );
}
