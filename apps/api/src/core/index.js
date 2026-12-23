// Hàm chính để gắn vào web: luanGiai({ ngay, gio, gioiTinh, namXem }) -> bài luận có dẫn mã luật.
const path = require('path');
const { lapLaSo } = require('./la-so');
const { chonLuat } = require('./chon-luat');
const { taoPrompt } = require('./prompt');
const { goiGemini } = require('./gemini');

const KHO = require(process.env.KHO_LUAT || path.join(__dirname, '..', '..', 'kho-luat', 'luat.json'));

function docJson(text) {
  const t = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/```$/, '');
  try { return JSON.parse(t); } catch { const m = t.match(/\{[\s\S]*\}/); if (m) try { return JSON.parse(m[0]); } catch { /* bỏ qua */ } }
  return null;
}

// Kiểm tra mã luật mô hình dẫn có nằm trong số luật đã đưa không.
function kiemDanChieu(baiLuan, khop) {
  const coThat = new Set(khop.map((r) => r.id));
  const daDan = new Set();
  const all = JSON.stringify(baiLuan);
  for (const m of all.matchAll(/\b([A-Z]{2}\d?\d{3})\b/g)) daDan.add(m[1]);
  const laMa = [...daDan].filter((id) => !coThat.has(id));
  return { daDan: [...daDan].filter((id) => coThat.has(id)), laMa };
}

/**
 * @param {object} vao { ngay: '2002-11-3', gio: '22:30', gioiTinh: 'nam'|'nu', namXem?: 2026, ghiChu?: string, tuyChon?: {...} }
 * @param {object} opts { goiMoHinh: true|false, model, apiKey }
 */
async function luanGiai(vao, opts = {}) {
  if (!/^\d{4}-\d{1,2}-\d{1,2}$/.test(vao.ngay || '')) throw new Error('ngay phải dạng YYYY-M-D (dương lịch)');
  const laSo = lapLaSo({ ...vao, namXem: vao.namXem || new Date().getFullYear() });
  const { khop, loi } = chonLuat(laSo, KHO);
  const prompt = taoPrompt(laSo, khop, { ghiChuThem: vao.ghiChu });
  const ketQua = { laSo, soLuatKhop: khop.length, luatKhop: khop.map(({ id, ten, y, tc, ts, nguon, noi, nhay }) => ({ id, ten, y, tc, ts, nguon, noi, nhay })), loiLuat: loi, prompt };
  if (opts.goiMoHinh === false) return ketQua;
  const tl = await goiGemini(prompt, opts);
  const bai = docJson(tl.text);
  ketQua.moHinh = tl.model;
  ketQua.baiLuan = bai || { tho: tl.text };
  ketQua.danChieu = kiemDanChieu(ketQua.baiLuan, khop);
  ketQua.usage = tl.usage;
  return ketQua;
}

module.exports = { luanGiai, lapLaSo, chonLuat, taoPrompt, KHO };
