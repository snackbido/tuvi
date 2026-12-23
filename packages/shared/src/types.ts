export type GioiTinh = 'nam' | 'nu';
export type Phan = 'dai_han' | 'tieu_han' | 'luu_nien';

export interface ThongTinSinh {
  /** Ngày dương lịch, dạng YYYY-M-D */
  ngay: string;
  /** HH:MM */
  gio: string;
  gioiTinh: GioiTinh;
  namXem?: number;
}

export interface Sao {
  ten: string;
  loai: 'chinh' | 'phu' | 'nho' | 'trangSinh' | 'bacSi' | 'thaiTue';
  doSang?: string;
  hoa?: string;
}

export interface Cung {
  chi: string;
  can: string;
  ten: string;
  laThan: boolean;
  daiHan: [number, number];
  sao: Sao[];
}

export interface LaSo {
  sinh: {
    duongLich: string; gio: string; gioiTinh: string; amLich: string; canChi: string; amDuong: string;
    banMenh: string; cuc: string; menhChu: string; thanChu: string;
  };
  menh: number;
  than: number;
  cung: Cung[];
  han?: {
    namXem: number;
    tuoiAm: number;
    daiHan: { cung: number; canChi: string };
    luuNien: { cung: number; canChi: string };
    tieuHan: { cung: number };
  };
}

export interface Luat {
  id: string;
  ten: string;
  y: string;
  tc: 'cat' | 'hung' | 'trung';
  ts: number;
  nhay?: boolean;
  nguon: { sach: string; muc: string };
  noi: { chung?: boolean; cung?: string; chi?: string; han?: string }[];
}

export interface BaiLuan {
  tieuDe?: string;
  tomTat?: string;
  phan?: { muc: string; noiDung: string; luat: string[] }[];
  phe?: string;
  luuY?: string;
}

export interface XemTruoc { laSo: LaSo; luatKhop: Luat[] }
export interface LuanMienPhi extends XemTruoc { baiLuan: BaiLuan }
export interface BangGia {
  le: Record<Phan, number>;
  tronGoi: number;
  phan: { ma: Phan; moTa: string; moBan: boolean }[];
}
export interface DonHang { code: string; amount: number; qr: string; lienKet: string; giaLap: boolean }
export type TrangThaiDon = 'cho' | 'da_tra' | 'that_bai' | 'huy';
export type TrangThaiBai = 'dang_tao' | 'xong' | 'loi';
export interface LaSoDaMua {
  id: string;
  ngay: string;
  gio: string;
  gioiTinh: GioiTinh;
  bai: { id: string; phan: Phan; namXem: number; trangThai: TrangThaiBai }[];
}
export interface BaiDaMua { noiDung: BaiLuan; luat: Luat[] }
