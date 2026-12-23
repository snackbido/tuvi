// Gọi mô hình và chỉ nhận bài có căn cứ: đọc được, không có mã lạ, mục nào có ý thì có mã (research.md mục 9).
const MA = /\b[A-Z]{2}\d?\d{3}\b/g;
const CHUA_DU = /chưa đủ căn cứ/i;

function docJson(text) {
  const t = String(text).trim().replace(/^```(?:json)?\s*/i, '').replace(/```$/, '');
  try { return JSON.parse(t); } catch { /* thử lấy khối ngoài cùng */ }
  const m = t.match(/\{[\s\S]*\}/);
  if (m) { try { return JSON.parse(m[0]); } catch { /* không đọc được */ } }
  return null;
}

const chuoi = (v) => (typeof v === 'string' ? v : '');

/** Trả về bài đã lọc trường, hoặc null nếu bài không đạt. */
function kiemBai(tho, khop, mucChoPhep) {
  const bai = docJson(tho);
  if (!bai || !Array.isArray(bai.phan) || bai.phan.length === 0) return null;
  const coThat = new Set(khop.map((r) => r.id));
  if ((JSON.stringify(bai).match(MA) || []).some((id) => !coThat.has(id))) return null;

  const phan = [];
  for (const p of bai.phan) {
    const muc = chuoi(p?.muc);
    const noiDung = chuoi(p?.noiDung).trim();
    if (!mucChoPhep.includes(muc)) return null;
    const coMa = (noiDung.match(MA) || []).length > 0;
    const ghiThieu = noiDung.length <= 200 && CHUA_DU.test(noiDung);
    if (noiDung && !coMa && !ghiThieu) return null;
    phan.push({ muc, noiDung, luat: Array.isArray(p.luat) ? p.luat.filter((x) => coThat.has(x)) : [] });
  }
  if (!phan.some((p) => (p.noiDung.match(MA) || []).length > 0)) return null;
  return { tieuDe: chuoi(bai.tieuDe), tomTat: chuoi(bai.tomTat), phan, phe: chuoi(bai.phe), luuY: chuoi(bai.luuY) };
}

class LoiLuan extends Error {
  constructor(lyDo) {
    super(lyDo);
    this.name = 'LoiLuan';
    this.lyDo = lyDo; // 'goi_mo_hinh' hoặc 'bai_khong_dat'
  }
}

async function taoBaiLuan({ prompt, khop, mucChoPhep, goiMoHinh }) {
  for (let lan = 0; lan < 2; lan++) {
    let tl;
    try {
      tl = await goiMoHinh(prompt, { timeoutMs: 120000 });
    } catch (e) {
      // Chỉ giữ dòng đầu (mã lỗi), không giữ nội dung trả về.
      console.error('Gọi mô hình lỗi:', String(e.message).split(/[:\n]/)[0]);
      throw new LoiLuan('goi_mo_hinh');
    }
    const baiLuan = kiemBai(tl.text, khop, mucChoPhep);
    if (baiLuan) return { baiLuan, model: tl.model };
  }
  throw new LoiLuan('bai_khong_dat');
}

module.exports = { taoBaiLuan, kiemBai, LoiLuan };
