import { type BaiDaMua, type LaSoDaMua, LoiApi, type Phan } from '@tuvi/shared';
import { useCallback, useEffect, useState } from 'react';
import { api, layMa, lienKetRieng } from '../api';
import PrivateLink from '../components/PrivateLink';
import { BaiLuanView } from '../components/Reading';

const TEN: Record<Phan, string> = { dai_han: 'Đại hạn', luu_nien: 'Lưu niên', tieu_han: 'Tiểu hạn' };
const loiCua = (e: unknown) => (e instanceof LoiApi ? e.message : 'Chưa tải được, hãy thử lại');

function Item({ bai, onThuLai }: { bai: LaSoDaMua['bai'][number]; onThuLai: () => void }) {
  const [noiDung, setNoiDung] = useState<BaiDaMua | null>(null);
  const [mo, setMo] = useState(false);
  const [loi, setLoi] = useState('');

  async function doc() {
    setMo(!mo);
    if (noiDung) return;
    setLoi('');
    try { setNoiDung(await api.baiDaMua(bai.id)); } catch (e) { setLoi(loiCua(e)); }
  }

  return (
    <li>
      <div className="bought-row">
        <strong>{TEN[bai.phan]} {bai.namXem}</strong>
        {bai.trangThai === 'xong' && <button type="button" className="button button-quiet" aria-expanded={mo} onClick={doc}>{mo ? 'Thu gọn' : 'Đọc bài'}</button>}
        {bai.trangThai === 'dang_tao' && <span className="minor" role="status">Đang viết, có thể mất một đến hai phút</span>}
        {bai.trangThai === 'loi' && (
          <>
            <span className="error">Tạo bài bị lỗi, bạn không bị tính thêm tiền</span>
            <button type="button" className="button button-quiet" onClick={() => api.taoLaiBai(bai.id).then(onThuLai, (e) => setLoi(loiCua(e)))}>Thử lại</button>
          </>
        )}
      </div>
      {loi && <p className="notice" role="alert">{loi}</p>}
      {mo && noiDung && <BaiLuanView baiLuan={noiDung.noiDung} luat={new Map(noiDung.luat.map((l) => [l.id, l]))} />}
    </li>
  );
}

export default function MyReadings({ lamMoi }: { lamMoi: number }) {
  const [ds, setDs] = useState<LaSoDaMua[] | null>(null);
  const [loi, setLoi] = useState('');
  const ma = layMa();

  const tai = useCallback(() => {
    if (!layMa()) return;
    api.laSoCuaToi().then((r) => { setDs(r); setLoi(''); }, (e) => setLoi(loiCua(e)));
  }, []);

  useEffect(tai, [tai, lamMoi, ma]);

  // Còn bài đang viết thì hỏi lại định kỳ.
  const dangViet = ds?.some((c) => c.bai.some((b) => b.trangThai === 'dang_tao'));
  useEffect(() => {
    if (!dangViet) return;
    const hen = setInterval(tai, 4000);
    return () => clearInterval(hen);
  }, [dangViet, tai]);

  if (!ma || (!loi && !ds?.length)) return null;

  return (
    <section aria-labelledby="da-mua">
      <h2 className="section-title" id="da-mua">Bài đã mua</h2>
      {loi && (
        <>
          <p className="notice" role="alert">{loi}</p>
          <button type="button" className="button button-quiet" onClick={tai}>Tải lại</button>
        </>
      )}
      {ds?.map((c) => (
        <div key={c.id}>
          <p className="minor">Sinh ngày {c.ngay.split('-').reverse().join('/')}, {c.gio}, {c.gioiTinh === 'nam' ? 'nam' : 'nữ'}</p>
          <ul className="bought">{c.bai.map((b) => <Item key={b.id} bai={b} onThuLai={tai} />)}</ul>
        </div>
      ))}
      {!!ds?.length && <PrivateLink url={lienKetRieng(ma)} />}
    </section>
  );
}
