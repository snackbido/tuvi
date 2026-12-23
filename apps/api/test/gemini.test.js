const test = require('node:test');
const assert = require('node:assert/strict');
const { goiGemini } = require('../src/core/gemini');

const PROMPT = { heThong: 'a', nguoiDung: 'b' };
const OPTS = { apiKey: 'khoa-gia', model: 'gia', thinkingLevel: 'low', choThuLai: [1, 1, 1] };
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
