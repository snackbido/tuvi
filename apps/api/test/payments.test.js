const test = require('node:test');
const assert = require('node:assert/strict');
const { dungMayChu, moHinhTot, THONG_TIN } = require('./helpers');

test('mua đại hạn: chỉ đại hạn mở, bài chỉ có luật đại hạn', async (t) => {
  const mh = moHinhTot();
  const s = await dungMayChu(t, { goiMoHinh: mh });
  const don = await s.mua(['dai_han']);
  assert.equal(don.status, 201);
  assert.equal(don.body.amount, 49000);
  assert.match(don.body.code, /^TV[2-9A-Z]{8}$/);
  assert.ok(don.body.qr.includes(don.body.code));
  assert.equal((await s.goi('GET', `/orders/${don.body.code}`, { ma: don.ma })).body.status, 'cho');
  assert.deepEqual(await s.bai(don.ma), []);

  assert.equal((await s.traTien(don.body.code)).body.ketQua, 'khop');
  const bai = await s.bai(don.ma);
  assert.deepEqual(bai.map((b) => [b.phan, b.trangThai]), [['dai_han', 'xong']]);
  const { nguoiDung } = mh.goi[0];
  assert.ok(nguoiDung.includes('### Đại hạn'));
  assert.ok(!/### (Lưu niên|Tiểu hạn)|Lưu niên .* ở cung|Tiểu hạn ở cung|Sao lưu:/.test(nguoiDung));
});

test('báo có lặp lại chỉ xử lý một lần', async (t) => {
  const mh = moHinhTot();
  const s = await dungMayChu(t, { goiMoHinh: mh });
  const don = await s.mua(['luu_nien']);
  assert.equal((await s.baoCo('GD1', 39000, `CT DEN ${don.body.code.toLowerCase()} chuyen tien`)).body.ketQua, 'khop');
  assert.equal((await s.baoCo('GD1', 39000, don.body.code)).body.ketQua, 'trung');
  await s.app.locals.jobs.choXong();
  assert.equal((await s.bai(don.ma)).length, 1);
  assert.equal(mh.goi.length, 1);
  // Trả lần nữa cho đơn đã trả: ghi là lệch để hoàn tiền.
  assert.equal((await s.baoCo('GD2', 39000, don.body.code)).body.ketQua, 'lech');
});

test('sai số tiền hoặc sai nội dung thì không mở khóa', async (t) => {
  const s = await dungMayChu(t);
  const don = await s.mua(['dai_han']);
  assert.equal((await s.baoCo('A', 48000, don.body.code)).body.ketQua, 'lech');
  assert.equal((await s.baoCo('B', 49000, 'chuyen tien')).body.ketQua, 'lech');
  assert.deepEqual(await s.bai(don.ma), []);

  const quanTri = { auth: 'Bearer quan-tri-thu' };
  const lech = (await s.goi('GET', '/admin/payments?status=lech', quanTri)).body;
  assert.equal(lech.length, 2);
  const gan = await s.goi('POST', `/admin/payments/${lech[0].id}/match`, { ...quanTri, body: { code: don.body.code } });
  assert.equal(gan.status, 200);
  await s.app.locals.jobs.choXong();
  assert.equal((await s.bai(don.ma)).length, 1);
});

test('hai đơn cùng phần: trả đơn này thì đơn kia bị hủy', async (t) => {
  const s = await dungMayChu(t);
  const a = await s.mua(['dai_han']);
  const goiCa = await s.mua(['dai_han', 'luu_nien'], a.ma);
  assert.equal(goiCa.body.amount, 69000);
  await s.traTien(a.body.code);
  assert.equal((await s.goi('GET', `/orders/${goiCa.body.code}`, { ma: a.ma })).body.status, 'huy');
  assert.equal((await s.baoCo('X', 69000, goiCa.body.code)).body.ketQua, 'lech');
  assert.equal((await s.mua(['dai_han'], a.ma)).status, 409);
});

test('đã mua lẻ rồi lên trọn gói chỉ trả phần chênh lệch', async (t) => {
  const s = await dungMayChu(t);
  const a = await s.mua(['dai_han']);
  await s.traTien(a.body.code);
  const b = await s.mua(['luu_nien'], a.ma);
  assert.equal(b.body.amount, 20000);
  // Năm khác là lần mua khác, giá đủ.
  assert.equal((await s.mua(['luu_nien'], a.ma, { namXem: 2027 })).body.amount, 39000);
});

test('bắt buộc đồng ý lưu, và không bán phần chưa mở', async (t) => {
  const s = await dungMayChu(t);
  const r = await s.goi('POST', '/orders', { body: { ...THONG_TIN, parts: ['dai_han'] } });
  assert.equal(r.body.ma, 'CAN_DONG_Y');
  assert.equal((await s.mua(['tieu_han'])).status, 400);
  assert.equal((await s.db.query('SELECT count(*)::int AS n FROM charts')).rows[0].n, 0);
});

test('tạo bài lỗi thì thử lại được, không tính tiền thêm', async (t) => {
  let hong = true;
  const tot = moHinhTot();
  const s = await dungMayChu(t, { goiMoHinh: async (p) => { if (hong) throw new Error('Gemini báo lỗi 503: x'); return tot(p); } });
  const don = await s.mua(['dai_han']);
  await s.traTien(don.body.code);
  const [bai] = await s.bai(don.ma);
  assert.equal(bai.trangThai, 'loi');
  assert.equal((await s.goi('GET', `/me/readings/${bai.id}`, { ma: don.ma })).status, 409);
  hong = false;
  assert.equal((await s.goi('POST', `/me/readings/${bai.id}/retry`, { ma: don.ma })).status, 202);
  await s.app.locals.jobs.choXong();
  const doc = await s.goi('GET', `/me/readings/${bai.id}`, { ma: don.ma });
  assert.equal(doc.status, 200);
  assert.ok(doc.body.luat.length > 0);
  assert.equal((await s.db.query('SELECT count(*)::int AS n FROM orders')).rows[0].n, 1);
});

test('bài dở được viết tiếp khi khởi động lại', async (t) => {
  const s = await dungMayChu(t);
  const don = await s.mua(['dai_han']);
  await s.traTien(don.body.code);
  await s.db.query("UPDATE readings SET status = 'dang_tao', content = NULL");
  await s.app.locals.jobs.chayLai();
  await s.app.locals.jobs.choXong();
  assert.equal((await s.bai(don.ma))[0].trangThai, 'xong');
});
