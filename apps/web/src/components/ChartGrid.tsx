import type { Cung, LaSo, Sao } from '@tuvi/shared';
import type { CSSProperties } from 'react';

// Vị trí 12 cung trên khung 4x4 của lá số truyền thống: [hàng, cột].
const VI_TRI: Record<string, [number, number]> = {
  'Tị': [1, 1], 'Ngọ': [1, 2], 'Mùi': [1, 3], 'Thân': [1, 4], 'Thìn': [2, 1], 'Dậu': [2, 4],
  'Mão': [3, 1], 'Tuất': [3, 4], 'Dần': [4, 1], 'Sửu': [4, 2], 'Tý': [4, 3], 'Hợi': [4, 4],
};

function DanhSachSao({ sao, className }: { sao: Sao[]; className: string }) {
  if (!sao.length) return null;
  return (
    <p className={className}>
      {sao.map((s, i) => (
        <span key={s.ten}>
          {i > 0 && ', '}
          {s.ten}
          {s.doSang && ` (${s.doSang})`}
          {s.hoa && <span className="transform"> {s.hoa}</span>}
        </span>
      ))}
    </p>
  );
}

function OCung({ laSo, cung, z }: { laSo: LaSo; cung: Cung; z: number }) {
  const [row, col] = VI_TRI[cung.chi];
  const { han } = laSo;
  const nhanHan = han
    ? [z === han.daiHan.cung && 'đại hạn đang chạy', z === han.luuNien.cung && `lưu niên ${han.namXem}`, z === han.tieuHan.cung && `tiểu hạn ${han.namXem}`].filter(Boolean)
    : [];
  const chinh = cung.sao.filter((s) => s.loai === 'chinh');
  return (
    <li className={`palace${z === laSo.menh ? ' is-menh' : ''}${nhanHan.length ? ' is-han' : ''}`} style={{ '--row': row, '--col': col } as CSSProperties}>
      <div className="palace-head">
        <h3 className="palace-name">{cung.ten}{cung.laThan && ' (Thân)'}</h3>
        <span>{cung.can} {cung.chi}</span>
      </div>
      {chinh.length ? <DanhSachSao sao={chinh} className="major" /> : <p className="major">Vô chính diệu</p>}
      <DanhSachSao sao={cung.sao.filter((s) => s.loai === 'phu')} className="secondary" />
      <DanhSachSao sao={cung.sao.filter((s) => s.loai !== 'chinh' && s.loai !== 'phu')} className="minor" />
      <p className="minor">{[`Đại hạn ${cung.daiHan.join(' đến ')} tuổi`, ...nhanHan].join(', ')}</p>
    </li>
  );
}

export default function ChartGrid({ laSo }: { laSo: LaSo }) {
  const s = laSo.sinh;
  const dong: [string, string][] = [
    ['Dương lịch', `${s.duongLich}, ${s.gio}`],
    ['Âm lịch', s.amLich],
    ['Bát tự', s.canChi],
    ['Âm dương', s.amDuong],
    ['Bản mệnh', s.banMenh],
    ['Cục', s.cuc],
    ['Mệnh chủ', s.menhChu],
    ['Thân chủ', s.thanChu],
  ];
  if (laSo.han) dong.push([`Năm ${laSo.han.namXem}`, `tuổi âm ${laSo.han.tuoiAm}, lưu niên ${laSo.han.luuNien.canChi}`]);
  // Đọc từ cung Mệnh trên điện thoại; màn rộng xếp lại theo khung 4x4.
  const thuTu = laSo.cung.map((_, k) => (laSo.menh + k) % 12);
  return (
    <ul className="chart">
      <li className="summary">
        <dl>
          {dong.map(([nhan, gt]) => (
            <div key={nhan} style={{ display: 'contents' }}>
              <dt>{nhan}</dt>
              <dd>{gt}</dd>
            </div>
          ))}
        </dl>
      </li>
      {thuTu.map((z) => <OCung key={z} laSo={laSo} cung={laSo.cung[z]} z={z} />)}
    </ul>
  );
}
