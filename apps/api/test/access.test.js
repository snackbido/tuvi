const test = require('node:test');
const assert = require('node:assert/strict');
const { dungMayChu, CAU_HINH } = require('./helpers');

test('không mã, mã sai, mã của người khác đều là 404', async (t) => {
  const s = await dungMayChu(t);
  const a = await s.mua(['dai_han']);
  await s.traTien(a.body.code);
  const [bai] = await s.bai(a.ma);
  const b = await s.mua(['dai_han']); // người khác, cùng ngày giờ sinh
  assert.notEqual(a.ma, b.ma);
  assert.equal(b.body.amount, 49000);
  assert.deepEqual(await s.bai(b.ma), []);

  for (const ma of [undefined, 'x'.repeat(43), b.ma]) {
    assert.equal((await s.goi('GET', `/me/readings/${bai.id}`, { ma })).status, 404);
    assert.equal((await s.goi('POST', `/me/readings/${bai.id}/retry`, { ma })).status, 404);
    assert.equal((await s.goi('GET', `/orders/${a.body.code}`, { ma })).status, 404);
  }
  assert.equal((await s.goi('GET', '/me/readings/khong-phai-uuid', { ma: a.ma })).status, 404);
  assert.equal((await s.goi('GET', `/me/readings/${bai.id}`, { ma: a.ma })).status, 200);
});

test('mã liên kết chỉ được lưu dạng băm', async (t) => {
  const s = await dungMayChu(t);
  const a = await s.mua(['dai_han']);
  const { rows } = await s.db.query('SELECT link_token_hash FROM buyers');
  assert.notEqual(rows[0].link_token_hash, a.ma);
  assert.equal(rows[0].link_token_hash.length, 64);
});

test('khu quản trị cần đúng ADMIN_TOKEN', async (t) => {
  const s = await dungMayChu(t);
  assert.equal((await s.goi('GET', '/admin/orders')).status, 404);
  assert.equal((await s.goi('GET', '/admin/orders', { auth: 'Bearer sai' })).status, 404);
  assert.equal((await s.goi('GET', '/admin/orders', { auth: 'Bearer quan-tri-thu' })).status, 200);
});

for (const [ten, cauHinh] of [
  ['không ở chế độ giả lập', { ...CAU_HINH, paymentMode: '' }],
  ['ở production', { ...CAU_HINH, isProduction: true }],
]) {
  test(`${ten}: không có đường giả lập thanh toán`, async (t) => {
    const s = await dungMayChu(t, { cauHinh });
    const a = await s.mua(['dai_han']);
    assert.equal((await s.goi('POST', `/dev/orders/${a.body.code}/pay`)).status, 404);
    assert.equal((await s.baoCo('A', 49000, a.body.code)).status, 404);
  });
}
