export type GioiTinh = 'nam' | 'nu';
export type PhanHan = 'dai_han' | 'tieu_han' | 'luu_nien';
export type PhanCung =
  | 'cung_menh' | 'cung_phu_mau' | 'cung_phuc_duc' | 'cung_dien_trach' | 'cung_quan_loc' | 'cung_no_boc'
  | 'cung_thien_di' | 'cung_tat_ach' | 'cung_tai_bach' | 'cung_tu_tuc' | 'cung_phu_the' | 'cung_huynh_de';
export type Phan = PhanCung | PhanHan;

/** Tên hiển thị, theo thứ tự hiện trong danh sách bài. */
export const TEN_PHAN: Record<Phan, string> = {
  cung_menh: 'Cung Mệnh', cung_phu_mau: 'Cung Phụ Mẫu', cung_phuc_duc: 'Cung Phúc Đức', cung_dien_trach: 'Cung Điền Trạch',
  cung_quan_loc: 'Cung Quan Lộc', cung_no_boc: 'Cung Nô Bộc', cung_thien_di: 'Cung Thiên Di', cung_tat_ach: 'Cung Tật Ách',
  cung_tai_bach: 'Cung Tài Bạch', cung_tu_tuc: 'Cung Tử Tức', cung_phu_the: 'Cung Phu Thê', cung_huynh_de: 'Cung Huynh Đệ',
  dai_han: 'Đại hạn', luu_nien: 'Lưu niên', tieu_han: 'Tiểu hạn',
};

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
  le: Record<PhanHan, number>;
  tronGoi: number;
  phan: { ma: PhanHan; moTa: string; moBan: boolean }[];
  /** Bài theo cung: một giá cho mỗi cung và giá gói đủ 12 cung. */
  cung: { le: number; tronGoi: number; phan: { ma: PhanCung; moTa: string }[] };
}
export interface DonHang { code: string; amount: number; qr: string; lienKet: string; giaLap: boolean }
export type TrangThaiDon = 'cho' | 'da_tra' | 'that_bai' | 'huy';
export type TrangThaiBai = 'dang_tao' | 'xong' | 'loi';
export interface LaSoDaMua {
  id: string;
  ngay: string;
  gio: string;
  gioiTinh: GioiTinh;
  /** namXem là null với bài theo cung. */
  bai: { id: string; phan: Phan; namXem: number | null; trangThai: TrangThaiBai }[];
}
export interface BaiDaMua { noiDung: BaiLuan; luat: Luat[] }
