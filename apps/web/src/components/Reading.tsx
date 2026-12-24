import { type BaiLuan, LoiApi, type ThongTinSinh } from '@tuvi/shared';
import { useState } from 'react';
import { api } from '../api';

// Mã luật chỉ để máy chủ kiểm bài có căn cứ, không hiện cho người đọc.
const MA = '[A-Z]{2}\\d?\\d{3}';
const NHOM_MA = new RegExp(`\\s*[[(]\\s*${MA}(?:[\\s,;]+(?:và\\s+)?${MA})*\\s*[\\])]`, 'g');
const boMa = (text = '') => text.replace(NHOM_MA, '').trim();

export default function Reading({ thongTin }: { thongTin: ThongTinSinh }) {
  const [dangGui, setDangGui] = useState(false);
  const [loi, setLoi] = useState('');
  const [kq, setKq] = useState<BaiLuan | null>(null);

  async function xinLuan() {
    setDangGui(true);
    setLoi('');
    try {
      const r = await api.luanMienPhi(thongTin);
      setKq(r.baiLuan);
    } catch (e) {
      setLoi(e instanceof LoiApi ? e.message : 'Chưa viết được bài luận, hãy thử lại');
    } finally {
      setDangGui(false);
    }
  }

  if (!kq) {
    return (
      <div className="reading-start">
        <p className="minor">Bài tổng quan lá số miễn phí. Muốn đọc kỹ từng cung hay vận hạn, xem các mục bên dưới. Lá số, gồm ngày giờ sinh, được gửi cho dịch vụ AI Gemini của Google để viết bài.</p>
        <button type="button" className="button" onClick={xinLuan} disabled={dangGui}>
          {dangGui ? 'Đang viết bài luận...' : loi ? 'Thử lại' : 'Xem luận giải'}
        </button>
        {dangGui && <p className="minor" role="status">Việc này có thể mất một đến hai phút, bạn đừng đóng trang.</p>}
        {loi && <p className="notice" role="alert">{loi}</p>}
      </div>
    );
  }

  return <BaiLuanView baiLuan={kq} />;
}

export function BaiLuanView({ baiLuan: b }: { baiLuan: BaiLuan }) {
  return (
    <article className="reading">
      {b.tieuDe && <h3 className="reading-title">{boMa(b.tieuDe)}</h3>}
      {b.phe && <p className="motto">{boMa(b.phe)}</p>}
      {b.tomTat && <p>{boMa(b.tomTat)}</p>}
      {b.phan?.map((p) => (
        <section key={p.muc}>
          <h4>{p.muc}</h4>
          <p>{boMa(p.noiDung)}</p>
        </section>
      ))}
      <p className="minor">{boMa(b.luuY)} Bài luận dựa trên sách cổ, chỉ để tham khảo.</p>
    </article>
  );
}
