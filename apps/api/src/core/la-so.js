// Bước 1: lập lá số bằng iztro rồi chuẩn hóa theo cách đọc Việt Nam (tên sao theo sách, Tuần, Triệt, vòng sao).
const { astro } = require('iztro');
const SAO = require('../../kho-luat/sao.json');

const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tị', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
const chuanChi = (c) => (c === 'Tỵ' ? 'Tị' : c);
const tenSao = (n) => SAO.doiTen[n] || n;
const CHINH_TINH = SAO.chinhTinh;

// Giờ sinh "22:30" hoặc số 0..12 kiểu iztro (0 = Tý sớm, 11 = Hợi, 12 = Tý muộn).
function gioIztro(gio) {
  if (typeof gio === 'number') return gio;
  if (/^\d{1,2}$/.test(String(gio))) return Number(gio);
  const m = String(gio).match(/^(\d{1,2}):(\d{2})/);
  if (!m) throw new Error('Giờ sinh phải dạng HH:MM hoặc số 0..12');
  const h = Number(m[1]);
  if (h === 23) return 12;
  return Math.floor((h + 1) / 2);
}

function napAm(can, chi) {
  const n = (((6 * CAN.indexOf(can) - 5 * CHI.indexOf(chi)) % 60) + 60) % 60;
  return SAO.napAm[Math.floor(n / 2)];
}

// Vị trí Tuần, Triệt theo cách Việt (mỗi thứ chiếm 2 cung).
function tuanTriet(can, chi) {
  const c = CAN.indexOf(can); const z = CHI.indexOf(chi);
  const dau = (z - c + 12) % 12;
  const tuan = [(dau + 10) % 12, (dau + 11) % 12];
  const T = [[8, 9], [6, 7], [4, 5], [2, 3], [0, 1]];
  return { tuan, triet: T[c % 5] };
}

// Hỏa Tinh, Linh Tinh theo cách an phổ biến ở Việt Nam (tùy chọn; mặc định giữ cách của iztro, cũng là cách Toàn Thư).
function hoaLinhViet(chiNam, gioIdx, thuan) {
  const nhom = [['Dần', 'Ngọ', 'Tuất', 'Sửu', 'Mão'], ['Thân', 'Tý', 'Thìn', 'Dần', 'Tuất'], ['Tị', 'Dậu', 'Sửu', 'Mão', 'Tuất'], ['Hợi', 'Mão', 'Mùi', 'Dậu', 'Tuất']];
  const n = nhom.find((g) => g.slice(0, 3).includes(chiNam));
  const g = gioIdx === 12 ? 0 : gioIdx;
  return { hoa: (CHI.indexOf(n[3]) + (thuan ? g : -g) + 120) % 12, linh: (CHI.indexOf(n[4]) + (thuan ? -g : g) + 120) % 12 };
}

// Kiếp Sát theo chi năm (iztro không an).
function kiepSat(chiNam) {
  const z = CHI.indexOf(chiNam);
  return [5, 2, 11, 8][z % 4]; // Thân Tý Thìn: Tị; Tị Dậu Sửu: Dần; Dần Ngọ Tuất: Hợi; Hợi Mão Mùi: Thân
}

function doSangTheoSach(sao, chi) {
  const b = SAO.doSangTheoSach[sao];
  if (!b) return null;
  for (const [muc, ds] of Object.entries(b)) if (ds.includes(chi)) return muc;
  return null;
}

/**
 * Lập lá số.
 * @param {object} vao { ngay: 'YYYY-M-D' (dương lịch), gio: '22:30' | 0..12, gioiTinh: 'nam'|'nu', namXem?: số, tuyChon?: { tuan: 'viet'|'iztro', hoaLinh: 'iztro'|'viet', doSang: 'sach'|'iztro' } }
 */
function lapLaSo(vao) {
  const tc = { tuan: 'viet', hoaLinh: 'iztro', doSang: 'sach', ...(vao.tuyChon || {}) };
  const gioIdx = gioIztro(vao.gio);
  const nam = /^(nam|male|m)$/i.test(vao.gioiTinh);
  const chart = astro.bySolar(vao.ngay, gioIdx, nam ? 'male' : 'female', true, 'vi-VN');
  const [canNam, chiNamRaw] = chart.chineseDate.split(' - ')[0].split(' ');
  const chiNam = chuanChi(chiNamRaw);
  const amLich = chart.rawDates.lunarDate;
  const duongCan = CAN.indexOf(canNam) % 2 === 0;

  // 12 cung theo chi, 0 = Tý.
  const cung = new Array(12);
  chart.palaces.forEach((p) => {
    const z = CHI.indexOf(chuanChi(p.earthlyBranch));
    const sao = [];
    const add = (ten, loai, them = {}) => sao.push({ ten, loai, ...them });
    p.majorStars.forEach((s) => add(s.name, 'chinh', { iztroDoSang: s.brightness || '', hoa: s.mutagen ? 'Hóa ' + s.mutagen : '' }));
    p.minorStars.forEach((s) => add(tenSao(s.name), 'phu', { iztroDoSang: s.brightness || '', hoa: s.mutagen ? 'Hóa ' + s.mutagen : '' }));
    p.adjectiveStars.forEach((s) => {
      if (['Tuần Không', 'Triệt Lộ', 'Không Vong'].includes(s.name)) return; // Tuần, Triệt an lại bên dưới
      // iztro có một sao nhỏ cũng tên Phi Liêm (phái Trung Hoa), khác Phi Liêm của vòng Bác Sĩ.
      add(s.name === 'Phi Liêm' ? 'Phi Liêm (sao nhỏ)' : tenSao(s.name), 'nho');
    });
    if (p.changsheng12) add(p.changsheng12, 'trangSinh');
    if (p.boshi12) add(SAO.vongBacSi[p.boshi12] || p.boshi12, 'bacSi');
    if (p.suiqian12) add(SAO.vongThaiTue[p.suiqian12] || p.suiqian12, 'thaiTue');
    cung[z] = { chi: CHI[z], can: p.heavenlyStem, ten: p.name === 'Tử Nữ' ? 'Tử Tức' : p.name, laThan: p.isBodyPalace, daiHan: p.decadal.range, sao };
  });

  // Tuần, Triệt.
  const tt = tuanTriet(canNam, chiNam);
  let tuan = tt.tuan;
  if (tc.tuan === 'iztro') tuan = chart.palaces.filter((p) => p.adjectiveStars.some((s) => s.name === 'Tuần Không')).map((p) => CHI.indexOf(chuanChi(p.earthlyBranch)));
  tuan.forEach((z) => cung[z].sao.push({ ten: 'Tuần', loai: 'nho' }));
  tt.triet.forEach((z) => cung[z].sao.push({ ten: 'Triệt', loai: 'nho' }));
  // Sao suy ra thêm.
  cung[kiepSat(chiNam)].sao.push({ ten: 'Kiếp Sát', loai: 'nho', ghi: 'tự an theo chi năm' });
  cung.forEach((c) => { if (c.sao.some((s) => s.ten === 'Thiên Riêu')) c.sao.push({ ten: 'Thiên Y', loai: 'nho', ghi: 'đồng cung Thiên Riêu' }); });
  // Hỏa Linh theo cách Việt nếu chọn.
  if (tc.hoaLinh === 'viet') {
    const thuan = (duongCan && nam) || (!duongCan && !nam);
    const hl = hoaLinhViet(chiNam, gioIdx, thuan);
    cung.forEach((c) => { c.sao = c.sao.filter((s) => !['Hỏa Tinh', 'Linh Tinh'].includes(s.ten)); });
    cung[hl.hoa].sao.push({ ten: 'Hỏa Tinh', loai: 'phu', iztroDoSang: '' });
    cung[hl.linh].sao.push({ ten: 'Linh Tinh', loai: 'phu', iztroDoSang: '' });
  }
  // Độ sáng: bảng trong sách trước, thiếu thì lấy của iztro.
  cung.forEach((c) => c.sao.forEach((s) => {
    if (!['chinh', 'phu'].includes(s.loai)) return;
    const sach = tc.doSang === 'sach' ? doSangTheoSach(s.ten, c.chi) : null;
    s.doSang = sach || SAO.iztroDoSang[s.iztroDoSang] || '';
    s.doSangNguon = sach ? 'sách' : (s.iztroDoSang ? 'iztro' : '');
  }));

  const menh = cung.findIndex((c) => c.ten === 'Mệnh');
  const than = cung.findIndex((c) => c.laThan);
  const gioChi = CHI[gioIdx === 12 ? 0 : gioIdx];
  const na = napAm(canNam, chiNam);
  const laSo = {
    sinh: {
      duongLich: vao.ngay, gio: `${chart.time} (${chart.timeRange})`, gioChi, gioiTinh: nam ? 'nam' : 'nữ',
      amLich: chart.lunarDate, canChi: chart.chineseDate, canNam, chiNam, amDuong: `${duongCan ? 'Dương' : 'Âm'} ${nam ? 'Nam' : 'Nữ'}`,
      banMenh: na, cuc: chart.fiveElementsClass, menhChu: chart.soul, thanChu: chart.body,
      sinhNgay: ['Mão', 'Thìn', 'Tị', 'Ngọ', 'Mùi', 'Thân'].includes(gioChi),
    },
    tuyChon: tc,
    menh, than, cung,
  };

  // Vận hạn của năm xem.
  if (vao.namXem) {
    const h = chart.horoscope(`${vao.namXem}-6-15`);
    const z = (idx) => (idx + 2) % 12; // iztro: 0 = Dần
    const luu = new Array(12).fill(0).map(() => []);
    h.yearly.stars.forEach((ds, i) => ds.forEach((s) => luu[z(i)].push(tenSao(s.name))));
    const daiHanHoa = {}; const luuNienHoa = {};
    const HOA = ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'];
    h.decadal.mutagen.forEach((s, i) => { daiHanHoa[HOA[i]] = s; });
    h.yearly.mutagen.forEach((s, i) => { luuNienHoa[HOA[i]] = s; });
    const tuoiAm = Number(vao.namXem) - amLich.lunarYear + 1;
    laSo.han = {
      namXem: Number(vao.namXem), tuoiAm,
      daiHan: { cung: z(h.decadal.index), canChi: `${h.decadal.heavenlyStem} ${chuanChi(h.decadal.earthlyBranch)}`, hoa: daiHanHoa },
      luuNien: { cung: z(h.yearly.index), canChi: `${h.yearly.heavenlyStem} ${chuanChi(h.yearly.earthlyBranch)}`, hoa: luuNienHoa, saoLuu: luu },
      tieuHan: { cung: z(h.age.index) },
      ghi: 'Đại hạn tính theo iztro (khởi từ cung Mệnh). Một số sách (bản La Hồng Tiên) khởi từ cung kế bên.',
    };
  }
  return laSo;
}

// Tên sao (đã chuẩn hóa) trong một cung, kể cả các Hóa.
function saoTrongCung(laSo, z) {
  const s = new Set();
  laSo.cung[z].sao.forEach((x) => { s.add(x.ten); if (x.hoa) s.add(x.hoa); });
  return s;
}

function viTriSao(laSo, ten) {
  for (let z = 0; z < 12; z++) for (const s of laSo.cung[z].sao) if (s.ten === ten || s.hoa === ten) return z;
  return -1;
}

module.exports = { lapLaSo, saoTrongCung, viTriSao, CHI, CAN, CHINH_TINH, gioIztro };
