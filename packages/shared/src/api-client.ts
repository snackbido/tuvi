// Hàm gọi API dùng chung cho web và mobile, theo specs/001-tuvi-paid-unlock/contracts/api.md.
import type { BaiDaMua, BangGia, DonHang, LaSoDaMua, LuanMienPhi, Phan, ThongTinSinh, TrangThaiDon, XemTruoc } from './types';

export * from './types';

export class LoiApi extends Error {
  constructor(message: string, readonly ma: string, readonly status: number, readonly truong?: string, readonly thuLaiSau?: number) {
    super(message);
    this.name = 'LoiApi';
  }
}

export function taoApiClient({ base = '', layMa }: { base?: string; layMa?: () => string | null | undefined } = {}) {
  async function goi<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
    const headers: Record<string, string> = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const ma = layMa?.();
    if (ma) headers.Authorization = `Bearer ${ma}`;
    let res: Response;
    try {
      res = await fetch(`${base}/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    } catch {
      throw new LoiApi('Không kết nối được máy chủ, hãy kiểm tra mạng rồi thử lại', 'MAT_KET_NOI', 0);
    }
    const data = await res.json().catch(() => null);
    if (!res.ok || data === null) {
      throw new LoiApi(data?.loi ?? 'Máy chủ gặp lỗi, thử lại sau', data?.ma ?? 'LOI_MAY_CHU', res.status, data?.truong, data?.thuLaiSau);
    }
    return data as T;
  }
  const id = encodeURIComponent;
  return {
    xemTruoc: (v: ThongTinSinh) => goi<XemTruoc>('POST', '/charts/preview', v),
    luanMienPhi: (v: ThongTinSinh) => goi<LuanMienPhi>('POST', '/readings/free', v),
    bangGia: () => goi<BangGia>('GET', '/prices'),
    taoDon: (v: ThongTinSinh & { parts: Phan[]; dongYLuu: true }) => goi<DonHang>('POST', '/orders', v),
    trangThaiDon: (code: string) => goi<{ status: TrangThaiDon }>('GET', `/orders/${id(code)}`),
    laSoCuaToi: () => goi<LaSoDaMua[]>('GET', '/me/charts'),
    baiDaMua: (bai: string) => goi<BaiDaMua>('GET', `/me/readings/${id(bai)}`),
    taoLaiBai: (bai: string) => goi<unknown>('POST', `/me/readings/${id(bai)}/retry`),
    guiMa: (email: string) => goi<unknown>('POST', '/verify/send', { email }),
    xacNhanMa: (email: string, code: string) => goi<{ phien: string }>('POST', '/verify/confirm', { email, code }),
    giaLapThanhToan: (code: string) => goi<unknown>('POST', `/dev/orders/${id(code)}/pay`),
  };
}
