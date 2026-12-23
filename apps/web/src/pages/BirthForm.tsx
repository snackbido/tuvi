import type { GioiTinh, ThongTinSinh } from '@tuvi/shared';
import { type FormEvent, useState } from 'react';

type Truong = 'ngay' | 'gio' | 'gioiTinh' | 'namXem';
export type LoiTruong = Partial<Record<Truong, string>>;

interface Props {
  dangGui: boolean;
  loi: LoiTruong;
  onGui: (v: ThongTinSinh) => void;
  onLoi: (loi: LoiTruong) => void;
}

export default function BirthForm({ dangGui, loi, onGui, onLoi }: Props) {
  const [ngay, setNgay] = useState('');
  const [gio, setGio] = useState('');
  const [gioiTinh, setGioiTinh] = useState<GioiTinh | ''>('');
  const [namXem, setNamXem] = useState(String(new Date().getFullYear()));

  function gui(e: FormEvent) {
    e.preventDefault();
    const thieu: LoiTruong = {};
    if (!ngay) thieu.ngay = 'Hãy nhập ngày sinh';
    if (!gio) thieu.gio = 'Hãy nhập giờ sinh';
    if (!gioiTinh) thieu.gioiTinh = 'Hãy chọn giới tính';
    onLoi(thieu);
    if (!ngay || !gio || !gioiTinh) return;
    onGui({ ngay, gio, gioiTinh, namXem: namXem ? Number(namXem) : undefined });
  }

  const thuocTinhLoi = (t: Truong) => ({ 'aria-invalid': loi[t] ? true : undefined, 'aria-describedby': loi[t] ? `loi-${t}` : undefined });
  const dongLoi = (t: Truong) => loi[t] && <span className="error" id={`loi-${t}`} role="alert">{loi[t]}</span>;

  return (
    <form className="form" onSubmit={gui} noValidate>
      <div className="field">
        <label htmlFor="ngay">Ngày sinh (dương lịch)</label>
        <input className="input" id="ngay" type="date" min="1900-01-01" value={ngay} onChange={(e) => setNgay(e.target.value)} {...thuocTinhLoi('ngay')} />
        {dongLoi('ngay')}
      </div>
      <div className="field">
        <label htmlFor="gio">Giờ sinh</label>
        <input className="input" id="gio" type="time" value={gio} onChange={(e) => setGio(e.target.value)} {...thuocTinhLoi('gio')} />
        {dongLoi('gio')}
      </div>
      <fieldset className="field" {...thuocTinhLoi('gioiTinh')}>
        <legend>Giới tính</legend>
        <div className="choices">
          {(['nam', 'nu'] as const).map((g) => (
            <label className="choice" key={g}>
              <input type="radio" name="gioiTinh" value={g} checked={gioiTinh === g} onChange={() => setGioiTinh(g)} />
              <span>{g === 'nam' ? 'Nam' : 'Nữ'}</span>
            </label>
          ))}
        </div>
        {dongLoi('gioiTinh')}
      </fieldset>
      <div className="field">
        <label htmlFor="namXem">Năm xem</label>
        <input className="input" id="namXem" type="number" inputMode="numeric" value={namXem} onChange={(e) => setNamXem(e.target.value)} {...thuocTinhLoi('namXem')} />
        {dongLoi('namXem')}
      </div>
      <button className="button" type="submit" disabled={dangGui}>{dangGui ? 'Đang lập lá số...' : 'Lập lá số'}</button>
    </form>
  );
}
