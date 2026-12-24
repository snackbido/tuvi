const test = require('node:test');
const assert = require('node:assert/strict');
const { goiGemini } = require('../src/core/gemini');

const PROMPT = { heThong: 'a', nguoiDung: 'b' };
const OPTS = { apiKey: 'khoa-gia', model: 'gia', thinkingLevel: 'low', choThuLai: [1, 1, 1], fallbackModel: '' };
const tot = () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'ok' }] } }] }));
const quaTai = () => new Response('qua tai', { status: 503 });

function giaFetch(t, traLoi) {
  const goi = [];
  t.mock.method(globalThis, 'fetch', async (url, o) => { goi.push(JSON.parse(o.body)); return traLoi(goi.length); });
  return goi;
}

test('gặp 503 thì thử lại, gửi kèm mức suy luận', async (t) => {
  const goi = giaFetch(t, (lan) => (lan < 3 ? quaTai() : tot()));
  assert.equal((await goiGemini(PROMPT, OPTS)).text, 'ok');
  assert.equal(goi.length, 3);
  assert.deepEqual(goi[0].generationConfig.thinkingConfig, { thinkingLevel: 'low' });
});

test('503 mãi thì dừng sau 4 lần', async (t) => {
  const goi = giaFetch(t, quaTai);
  await assert.rejects(goiGemini(PROMPT, OPTS), /503/);
  assert.equal(goi.length, 4);
});

test('lỗi khác không thử lại', async (t) => {
  const goi = giaFetch(t, () => new Response('het han muc', { status: 429 }));
  await assert.rejects(goiGemini(PROMPT, OPTS), /429/);
  assert.equal(goi.length, 1);
});

test('mô hình chính quá tải thì chuyển sang mô hình dự phòng', async (t) => {
  const url = [];
  t.mock.method(globalThis, 'fetch', async (u) => { url.push(u); return u.includes('/models/du-phong:') ? tot() : quaTai(); });
  const kq = await goiGemini(PROMPT, { ...OPTS, fallbackModel: 'du-phong' });
  assert.equal(kq.model, 'du-phong');
  assert.equal(url.length, 3);
});

test('mô hình chính không trả lời thì chuyển sang dự phòng, không gọi lại mô hình chính', async (t) => {
  const url = [];
  t.mock.method(globalThis, 'fetch', async (u, { signal }) => {
    url.push(u);
    if (u.includes('/models/du-phong:')) return tot();
    // Giữ tiến trình sống: bộ đếm của AbortSignal.timeout không tự giữ.
    const giu = setTimeout(() => {}, 5000);
    return new Promise((_, loi) => signal.addEventListener('abort', () => { clearTimeout(giu); loi(signal.reason); }));
  });
  const kq = await goiGemini(PROMPT, { ...OPTS, fallbackModel: 'du-phong', timeoutMs: 20 });
  assert.equal(kq.model, 'du-phong');
  assert.equal(url.length, 2);
});

test('không có dự phòng thì hết giờ vẫn báo lỗi', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => { throw new DOMException('het gio', 'TimeoutError'); });
  await assert.rejects(goiGemini(PROMPT, OPTS), { name: 'TimeoutError' });
});
