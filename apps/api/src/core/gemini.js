// Gọi Gemini API (REST generateContent). Khóa lấy từ biến môi trường GEMINI_API_KEY, không ghi trong mã.
const URL_GOC = process.env.GEMINI_API_BASE || 'https://generativelanguage.googleapis.com/v1beta';

// Mô hình quá tải (503) thường hết sau vài giây: chờ rồi gọi lại.
const CHO_THU_LAI = [3000, 8000, 15000];
const nghi = (ms) => new Promise((r) => setTimeout(r, ms));

async function goiGemini({ heThong, nguoiDung }, opts = {}) {
  const key = opts.apiKey || process.env.GEMINI_API_KEY;
  if (!key) throw new Error('Thiếu GEMINI_API_KEY (đặt trong biến môi trường của máy chủ).');
  const model = opts.model || process.env.GEMINI_MODEL || 'gemini-3.8-flash';
  const url = `${URL_GOC}/models/${encodeURIComponent(model)}:generateContent`;
  const muc = opts.thinkingLevel || process.env.GEMINI_THINKING_LEVEL || 'low';
  const goiMotLan = async (body) => {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(opts.timeoutMs || 120000),
    });
    const text = await res.text();
    return { ok: res.ok, status: res.status, text };
  };
  const goi = async (body) => {
    const cho = opts.choThuLai || CHO_THU_LAI;
    let r = await goiMotLan(body);
    for (let i = 0; r.status === 503 && i < cho.length; i++) {
      await nghi(cho[i]);
      r = await goiMotLan(body);
    }
    return r;
  };
  // Lần 1: có systemInstruction và yêu cầu trả JSON.
  let r = await goi({
    systemInstruction: { parts: [{ text: heThong }] },
    contents: [{ role: 'user', parts: [{ text: nguoiDung }] }],
    generationConfig: { temperature: opts.temperature ?? 0.6, responseMimeType: 'application/json', thinkingConfig: { thinkingLevel: muc } },
  });
  // Nếu API đổi dạng tham số và báo 400, thử lại dạng đơn giản nhất.
  if (r.status === 400) {
    r = await goi({ contents: [{ role: 'user', parts: [{ text: `${heThong}\n\n${nguoiDung}` }] }] });
  }
  if (!r.ok) throw new Error(`Gemini báo lỗi ${r.status}: ${r.text.slice(0, 500)}`);
  const data = JSON.parse(r.text);
  const out = (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
  if (!out) throw new Error('Gemini không trả nội dung: ' + r.text.slice(0, 300));
  return { model, text: out, usage: data.usageMetadata };
}

module.exports = { goiGemini };
