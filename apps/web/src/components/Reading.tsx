import { type BaiLuan, LoiApi, type Luat, type ThongTinSinh } from '@tuvi/shared';
import { useState } from 'react';
import { api } from '../api';

const NHOM_MA = /\[([A-Z]{2}\d?\d{3}(?:\s*,\s*[A-Z]{2}\d?\d{3})*)\]/g;

/** Đoạn văn có mã luật bấm được; luật đang chọn hiện ngay dưới đoạn. */
function Doan({ text, luat }: { text: string; luat: Map<string, Luat> }) {
  const [chon, setChon] = useState<{ id: string; viTri: number } | null>(null);
  const manh = text.split(NHOM_MA); // vị trí lẻ là nhóm mã
  const r = chon && luat.get(chon.id);
  return (
    <>
      <p>
        {manh.map((m, i) =>
          i % 2 === 0
            ? m
            : m.split(/\s*,\s*/).map((id) => {
                const dangMo = chon?.viTri === i && chon.id === id;
                return (
                  <button key={`${i}-${id}`} type="button" className="code" aria-expanded={dangMo} onClick={() => setChon(dangMo ? null : { id, viTri: i })}>
                    {id}
                  </button>
                );
              }),
        )}
      </p>
      {r && (
        <div className="source">
          <strong>{r.id}: {r.ten}</strong>
          <p>{r.y}</p>
          <p className="minor">
            Khớp ở: {r.noi.map((n) => (n.chung ? 'nguyên tắc chung' : `${n.cung} (${n.chi})`)).join(', ')}. Nguồn: {r.nguon.muc}. {r.nguon.sach} (diễn ý).
          </p>
        </div>
      )}
    </>
  );
}

export default function Reading({ thongTin }: { thongTin: ThongTinSinh }) {
  const [dangGui, setDangGui] = useState(false);
  const [loi, setLoi] = useState('');
  const [kq, setKq] = useState<{ baiLuan: BaiLuan; luat: Map<string, Luat> } | null>(null);

  async function xinLuan() {
    setDangGui(true);
    setLoi('');
    try {
      const r = await api.luanMienPhi(thongTin);
      setKq({ baiLuan: r.baiLuan, luat: new Map(r.luatKhop.map((l) => [l.id, l])) });
    } catch (e) {
      setLoi(e instanceof LoiApi ? e.message : 'Chưa viết được bài luận, hãy thử lại');
    } finally {
      setDangGui(false);
    }
  }

  if (!kq) {
    return (
      <div className="reading-start">
        <p className="minor">Bài luận tổng quát miễn phí. Lá số, gồm ngày giờ sinh, được gửi cho dịch vụ AI Gemini của Google để viết bài.</p>
        <button type="button" className="button" onClick={xinLuan} disabled={dangGui}>
          {dangGui ? 'Đang viết bài luận...' : loi ? 'Thử lại' : 'Xem luận giải'}
        </button>
        {dangGui && <p className="minor" role="status">Việc này có thể mất một đến hai phút, bạn đừng đóng trang.</p>}
        {loi && <p className="notice" role="alert">{loi}</p>}
      </div>
    );
  }

  return <BaiLuanView baiLuan={kq.baiLuan} luat={kq.luat} />;
}

export function BaiLuanView({ baiLuan: b, luat }: { baiLuan: BaiLuan; luat: Map<string, Luat> }) {
  return (
    <article className="reading">
      {b.tieuDe && <h3 className="reading-title">{b.tieuDe}</h3>}
      {b.phe && <p className="motto">{b.phe}</p>}
      {b.tomTat && <Doan text={b.tomTat} luat={luat} />}
      {b.phan?.map((p) => (
        <section key={p.muc}>
          <h4>{p.muc}</h4>
          <Doan text={p.noiDung} luat={luat} />
        </section>
      ))}
      <p className="minor">{b.luuY} Bài luận dựa trên sách cổ, chỉ để tham khảo.</p>
    </article>
  );
}
