import { taoApiClient } from '@tuvi/shared';

const KHOA = 'tuvi_ma';

export const layMa = () => localStorage.getItem(KHOA);
export const luuMa = (ma: string) => localStorage.setItem(KHOA, ma);
export const lienKetRieng = (ma: string) => `${location.origin}/#ma=${ma}`;

/** Mở liên kết riêng: cất mã vào máy rồi xóa khỏi thanh địa chỉ. */
export function nhanMaTuDiaChi() {
  const ma = /^#ma=([A-Za-z0-9_-]{20,200})$/.exec(location.hash)?.[1];
  if (!ma) return false;
  luuMa(ma);
  history.replaceState(null, '', location.pathname + location.search);
  return true;
}

export const api = taoApiClient({ layMa });
