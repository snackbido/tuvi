// Bước 2: chọn các luật trong kho khớp với lá số.
// Mỗi luật có dk (điều kiện) viết theo một ngôn ngữ nhỏ, xem README mục "Cách viết điều kiện luật".
const { saoTrongCung, viTriSao, CHI, CHINH_TINH } = require('./la-so');

const chuanChi = (c) => (c === 'Tỵ' ? 'Tị' : c);
const SANG = new Set(['Miếu', 'Vượng', 'Đắc', 'Lợi']);
const HAM = new Set(['Hãm', 'Bất']);
const KHONG = ['Tuần', 'Triệt', 'Địa Không', 'Thiên Không'];
const CUNG_ALIAS = { 'Tử Nữ': 'Tử Tức', 'Giải Ách': 'Tật Ách', 'Thê': 'Phu Thê', 'Phu': 'Phu Thê' };
const KHOA_BIET = new Set(['pv', 'tai', 'tai2', 'taiMot', 'taiMot2', 'khongTai', 'hoi', 'hoiMot', 'hoiMot2', 'khongHoi', 'hoiSo', 'tamHop', 'doi', 'doiMot', 'giap', 'giapMot',
  'sang', 'ham', 'chi', 'khongChi', 'can', 'chiNam', 'gt', 'vcd', 'don', 'ngay', 'gioChi', 'thanCu', 'than', 'menh', 'phuThe', 'or', 'luonDua', 'menhYeu', 'canBanMenh',
  'chinhHam', 'chinhSang', 'tamKhong', 'hanCo']);

function taoBoi(laSo) {
  const goc = laSo.cung.map((_, z) => saoTrongCung(laSo, z));
  // Với cung hạn (đại hạn, lưu niên, tiểu hạn): thêm sao lưu niên và các Hóa của đại hạn, lưu niên.
  const han = laSo.han;
  const voiHan = (z) => {
    const s = new Set(goc[z]);
    if (!han) return s;
    han.luuNien.saoLuu[z].forEach((x) => s.add(x));
    for (const [hoa, sao] of [...Object.entries(han.daiHan.hoa), ...Object.entries(han.luuNien.hoa)]) {
      if (goc[z].has(sao)) { s.add(hoa); s.add(hoa + ' (hạn)'); }
    }
    return s;
  };
  return { goc, voiHan };
}

function doSang(laSo, ten) {
  const z = viTriSao(laSo, ten);
  if (z < 0) return null;
  const s = laSo.cung[z].sao.find((x) => x.ten === ten);
  return s ? s.doSang : null;
}

function chinhTinhCua(laSo, z) { return laSo.cung[z].sao.filter((s) => CHINH_TINH.includes(s.ten)); }

function giaiPv(laSo, pv) {
  const ds = [].concat(pv === undefined ? 'Mệnh' : pv);
  const out = [];
  for (const p of ds) {
    if (p === '*') for (let z = 0; z < 12; z++) out.push({ z, kieu: 'goc' });
    else if (p === 'Mệnh') out.push({ z: laSo.menh, kieu: 'goc' });
    else if (p === 'Thân') out.push({ z: laSo.than, kieu: 'goc' });
    else if (p === 'MenhThan') { out.push({ z: laSo.menh, kieu: 'goc' }); if (laSo.than !== laSo.menh) out.push({ z: laSo.than, kieu: 'goc' }); }
    else if (p === 'Hạn') {
      if (laSo.han) {
        out.push({ z: laSo.han.daiHan.cung, kieu: 'han', han: 'đại hạn' });
        out.push({ z: laSo.han.luuNien.cung, kieu: 'han', han: 'lưu niên' });
        out.push({ z: laSo.han.tieuHan.cung, kieu: 'han', han: 'tiểu hạn' });
      }
    } else {
      const ten = CUNG_ALIAS[p] || p;
      const z = laSo.cung.findIndex((c) => c.ten === ten);
      if (z >= 0) out.push({ z, kieu: 'goc' });
    }
  }
  // Bỏ trùng; hai loại hạn rơi vào cùng một cung thì gộp nhãn (ví dụ "lưu niên, tiểu hạn").
  const gop = new Map();
  for (const o of out) {
    const k = o.z + o.kieu;
    if (!gop.has(k)) gop.set(k, { ...o });
    else if (o.han && !gop.get(k).han.split(', ').includes(o.han)) gop.get(k).han += ', ' + o.han;
  }
  return [...gop.values()];
}

const tamPhuong = (z) => [z, (z + 4) % 12, (z + 8) % 12, (z + 6) % 12];

// Đánh giá dk trên cung z. ctx: { laSo, boi, kieu }
function kiem(dk, z, ctx) {
  const { laSo, boi } = ctx;
  const S = (i) => (ctx.kieu === 'han' && i === z ? boi.voiHan(i) : boi.goc[i]);
  const uni = (ids) => { const u = new Set(); ids.forEach((i) => S(i).forEach((x) => u.add(x))); return u; };
  const co = (set, ds) => ds.every((x) => set.has(x));
  const mot = (set, ds) => ds.some((x) => set.has(x));
  for (const [k, v] of Object.entries(dk)) {
    if (v === undefined) continue;
    if (!KHOA_BIET.has(k)) return false; // khóa lạ: coi như không khớp cho an toàn
    const cung = laSo.cung[z];
    switch (k) {
      case 'pv': case 'luonDua': case 'canBanMenh': break;
      case 'tai': case 'tai2': if (!co(S(z), v)) return false; break;
      case 'taiMot': case 'taiMot2': if (!mot(S(z), v)) return false; break;
      case 'khongTai': if (mot(S(z), v)) return false; break;
      case 'hoi': if (!co(uni(tamPhuong(z)), v)) return false; break;
      case 'hoiMot': case 'hoiMot2': if (!mot(uni(tamPhuong(z)), v)) return false; break;
      case 'khongHoi': if (mot(uni(tamPhuong(z)), v)) return false; break;
      case 'hoiSo': { const u = uni(tamPhuong(z)); if (new Set(v.sao.filter((x) => u.has(x))).size < v.it) return false; break; }
      case 'tamHop': if (!co(uni([(z + 4) % 12, (z + 8) % 12]), v)) return false; break;
      case 'doi': if (!co(S((z + 6) % 12), v)) return false; break;
      case 'doiMot': if (!mot(S((z + 6) % 12), v)) return false; break;
      case 'giap': {
        const a = S((z + 11) % 12); const b = S((z + 1) % 12);
        if (v.length === 1) { if (!(a.has(v[0]) && b.has(v[0]))) return false; break; }
        if (!((a.has(v[0]) && b.has(v[1])) || (a.has(v[1]) && b.has(v[0])))) return false; break;
      }
      case 'giapMot': {
        const a = S((z + 11) % 12); const b = S((z + 1) % 12);
        const [l1, l2 = l1] = v;
        if (!((mot(a, l1) && mot(b, l2)) || (mot(a, l2) && mot(b, l1)))) return false; break;
      }
      case 'sang': if (!v.every((x) => SANG.has(doSang(laSo, x)))) return false; break;
      case 'ham': if (!v.every((x) => HAM.has(doSang(laSo, x)))) return false; break;
      case 'chi': if (!v.map(chuanChi).includes(cung.chi)) return false; break;
      case 'khongChi': if (v.map(chuanChi).includes(cung.chi)) return false; break;
      case 'can': if (!v.includes(laSo.sinh.canNam)) return false; break;
      case 'chiNam': if (!v.map(chuanChi).includes(laSo.sinh.chiNam)) return false; break;
      case 'gt': if ((v === 'nam') !== (laSo.sinh.gioiTinh === 'nam')) return false; break;
      case 'vcd': if ((chinhTinhCua(laSo, z).length === 0) !== v) return false; break;
      case 'don': if ((chinhTinhCua(laSo, z).length === 1) !== v) return false; break;
      case 'ngay': if (laSo.sinh.sinhNgay !== v) return false; break;
      case 'gioChi': if (!v.map(chuanChi).includes(laSo.sinh.gioChi)) return false; break;
      case 'thanCu': if (![].concat(v).map((t) => CUNG_ALIAS[t] || t).includes(laSo.cung[laSo.than].ten)) return false; break;
      case 'than': if (!kiem(v, laSo.than, { ...ctx, kieu: 'goc' })) return false; break;
      case 'menh': if (!kiem(v, laSo.menh, { ...ctx, kieu: 'goc' })) return false; break;
      case 'phuThe': { const pz = laSo.cung.findIndex((c) => c.ten === 'Phu Thê'); if (!kiem(v, pz, { ...ctx, kieu: 'goc' })) return false; break; }
      case 'or': if (!v.some((sub) => kiem(sub, z, ctx))) return false; break;
      case 'chinhHam': { const ct = chinhTinhCua(laSo, z); const yeu = ct.length > 0 && ct.every((s) => HAM.has(s.doSang)); if (yeu !== v) return false; break; }
      case 'chinhSang': { const ct = chinhTinhCua(laSo, z); if (ct.some((s) => SANG.has(s.doSang)) !== v) return false; break; }
      case 'menhYeu': { const ct = chinhTinhCua(laSo, laSo.menh); const yeu = ct.length === 0 || ct.every((s) => !SANG.has(s.doSang)); if (yeu !== v) return false; break; }
      case 'tamKhong': { const u = uni(tamPhuong(z)); const ok = KHONG.filter((x) => u.has(x)).length >= 3 && mot(S(z), KHONG); if (ok !== v) return false; break; }
      case 'hanCo': {
        if (!laSo.han) return false;
        const ds = [laSo.han.daiHan.cung, laSo.han.luuNien.cung, laSo.han.tieuHan.cung];
        if (!ds.some((h) => mot(boi.voiHan(h), v))) return false; break;
      }
      default: return false;
    }
  }
  return true;
}

/**
 * Trả về danh sách luật khớp, mỗi luật kèm nơi khớp (cung nào, gốc hay hạn).
 */
function chonLuat(laSo, kho) {
  const boi = taoBoi(laSo);
  const khop = [];
  const loi = [];
  for (const r of kho.luat) {
    if (r.dk.luonDua) { khop.push({ ...r, noi: [{ chung: true }] }); continue; }
    const noi = [];
    for (const o of giaiPv(laSo, r.dk.pv)) {
      try {
        if (kiem(r.dk, o.z, { laSo, boi, kieu: o.kieu })) noi.push({ cung: laSo.cung[o.z].ten, chi: laSo.cung[o.z].chi, ...(o.han ? { han: o.han } : {}) });
      } catch (e) { loi.push(`${r.id}: ${e.message}`); }
    }
    if (noi.length) khop.push({ ...r, noi });
  }
  return { khop, loi };
}

module.exports = { chonLuat, kiem, giaiPv, SANG, HAM, tamPhuong, chinhTinhCua };
