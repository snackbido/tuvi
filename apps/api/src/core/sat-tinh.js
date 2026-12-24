// Đối chiếu sát tinh: tính sẵn sao nào phá, sao nào cứu ở từng cung để mô hình không phải tự dò.
// Sát tinh ở hai cung kề không liệt kê: các luật có điều kiện giap trong kho đã tự xét.
// Căn cứ trong kho luật: NT002 (tam hợp, xung chiếu), NT003 (miếu hãm), NT007 (thành, phá), NT008 (cứu khí).
const { saoTrongCung, CHI } = require('./la-so');
const { CUNG } = require('./cung');
const { SANG, HAM, tamPhuong, chinhTinhCua } = require('./chon-luat');

// NT007 và NT008 chỉ kể bốn sao này; Không Kiếp được nêu riêng, không tự làm đổi kết luận.
const TU_SAT = ['Kình Dương', 'Đà La', 'Hỏa Tinh', 'Linh Tinh'];
const KHONG_KIEP = ['Địa Không', 'Địa Kiếp'];
const SAT_TINH = [...TU_SAT, ...KHONG_KIEP];
const CUU_TINH = ['Hóa Khoa', 'Hóa Quyền', 'Hóa Lộc', 'Lộc Tồn', 'Thiên Khôi', 'Thiên Việt'];

const satO = (laSo, z) => laSo.cung[z].sao.filter((s) => SAT_TINH.includes(s.ten)).map((s) => ({
  ten: s.ten, doSang: s.doSang || '', the: SANG.has(s.doSang) ? 'nhẹ' : HAM.has(s.doSang) ? 'nặng' : '',
}));

/** Thế của cung Mệnh hoặc Thân theo NT007, NT008; null khi không đủ điều kiện của hai luật này. */
function xetThe(laSo, z, coTuSat, coCuu) {
  const chinh = chinhTinhCua(laSo, z);
  if (chinh.some((s) => SANG.has(s.doSang))) {
    const y = coTuSat ? (coCuu ? 'thành nhưng có vết' : 'bị phá cách') : (coCuu ? 'thành cách' : 'chưa thành, chờ hạn');
    return { ma: 'NT007', y };
  }
  const coSat = (i) => laSo.cung[i].sao.some((s) => TU_SAT.includes(s.ten));
  const banCungHung = coSat(z) || (chinh.length > 0 && chinh.every((s) => HAM.has(s.doSang)));
  if (banCungHung && tamPhuong(z).slice(1).some(coSat)) {
    return { ma: 'NT008', y: coCuu ? 'vừa có sao cứu vừa có sao phá' : 'có sao phá, chưa có sao cứu' };
  }
  return null;
}

function doiChieuCung(laSo, z) {
  const [ban, hop1, hop2, xung] = tamPhuong(z);
  const sat = { taiCung: satO(laSo, ban), tamHop: [...satO(laSo, hop1), ...satO(laSo, hop2)], xungChieu: satO(laSo, xung) };
  const hoi = new Set(tamPhuong(z).flatMap((i) => [...saoTrongCung(laSo, i)]));
  const cuu = CUU_TINH.filter((s) => hoi.has(s));
  const laMenhThan = z === laSo.menh || z === laSo.than;
  return { z, ...sat, cuu, the: laMenhThan ? xetThe(laSo, z, TU_SAT.some((s) => hoi.has(s)), cuu.length > 0) : null };
}

/** Các sao phá có thật ở bản cung và tam phương của từng nơi luật khớp. */
function xetPhaBoi(laSo, r) {
  return r.noi.filter((n) => n.chi).map((n) => {
    const co = new Set(tamPhuong(CHI.indexOf(n.chi)).flatMap((i) => [...saoTrongCung(laSo, i)]));
    return { cung: n.cung, sao: r.phaBoi.filter((s) => co.has(s)) };
  });
}

const HAN = { dai_han: 'daiHan', luu_nien: 'luuNien', tieu_han: 'tieuHan' };
const ghiSat = (s) => `${s.ten}${s.doSang ? ` (${s.doSang}${s.the ? `, thế ${s.the}` : ''})` : ''}`;

/** Khối chữ cho lời nhắn: bài tổng quan xét Mệnh, Thân; bài vận hạn hay bài theo cung xét thêm đúng cung đó. */
function moTaSatTinh(laSo, loai) {
  const rieng = HAN[loai] ? [laSo.han[HAN[loai]].cung] : CUNG[loai] ? [laSo.cung.findIndex((c) => c.ten === CUNG[loai])] : [];
  const cacCung = rieng.length || loai === 'tong_quat'
    ? [...new Set([...rieng, laSo.menh, laSo.than])]
    : Array.from({ length: 12 }, (_, k) => (laSo.menh + k) % 12);
  return cacCung.map((z) => {
    const d = doiChieuCung(laSo, z);
    const c = laSo.cung[z];
    const nhom = [['tại cung', d.taiCung], ['tam hợp', d.tamHop], ['xung chiếu', d.xungChieu]]
      .filter(([, ds]) => ds.length).map(([ten, ds]) => `${ten} ${ds.map(ghiSat).join(', ')}`);
    return `- ${c.ten}${c.laThan ? ' (Thân cư)' : ''} (${c.chi}): sát tinh: ${nhom.join('; ') || 'không có'}. Sao cứu: ${d.cuu.join(', ') || 'không có'}.${d.the ? ` Thế: ${d.the.y} [${d.the.ma}].` : ''}`;
  }).join('\n');
}

module.exports = { SAT_TINH, doiChieuCung, xetPhaBoi, moTaSatTinh };
