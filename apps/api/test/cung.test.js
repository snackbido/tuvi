const test = require('node:test');
const assert = require('node:assert/strict');
const { dungMayChu, moHinhTot, THONG_TIN } = require('./helpers');
const { lapLaSo, chonLuat, KHO } = require('../src/core');
const { CUNG } = require('../src/core/cung');
const { docCauHinh } = require('../src/config');
const { locMienPhi } = require('../src/services/free-rules');
const { luatTraPhi } = require('../src/services/paid-rules');

const TAT_CA = Object.keys(CUNG);

test('mua một cung: chỉ cung đó mở, lời nhắn chỉ có luật của cung đó, không gắn năm', async (t) => {
  const mh = moHinhTot();
  const s = await dungMayChu(t, { goiMoHinh: mh });
  const don = await s.mua(['cung_tai_bach']);
  assert.equal(don.body.amount, 19000);
  assert.deepEqual(await s.bai(don.ma), []);
  await s.traTien(don.body.code);
  const [bai, ...khac] = await s.bai(don.ma);
  assert.deepEqual([bai.phan, bai.namXem, bai.trangThai, khac.length], ['cung_tai_bach', null, 'xong', 0]);
  const nhom = [...mh.goi[0].nguoiDung.matchAll(/^### (.*)$/gm)].map((m) => m[1]);
  assert.ok(nhom.every((n) => n.startsWith('Nguyên tắc chung') || n.startsWith('Cung Tài Bạch')), nhom.join());
  assert.ok(!mh.goi[0].nguoiDung.includes('Năm xem'));
  // Đổi năm xem vẫn là phần đã mua.
  assert.equal((await s.mua(['cung_tai_bach'], don.ma, { namXem: 2027 })).status, 409);
});

test('gói 12 cung: đã có vài cung thì chỉ trả chênh lệch, tạo đủ 12 bài, gọi mô hình tối đa 3 bài một lúc', async (t) => {
  let dang = 0; let dinh = 0;
  const tot = moHinhTot();
  const s = await dungMayChu(t, { goiMoHinh: async (p) => {
    dinh = Math.max(dinh, ++dang);
    await new Promise((r) => setTimeout(r, 10));
    dang--;
    return tot(p);
  } });
  const a = await s.mua(['cung_menh']);
  await s.traTien(a.body.code);
  const goi = await s.mua(TAT_CA, a.ma);
  assert.equal(goi.body.amount, 130000);
  await s.traTien(goi.body.code);
  const bai = await s.bai(a.ma);
  assert.equal(bai.length, 12);
  assert.ok(bai.every((b) => b.trangThai === 'xong'));
  assert.equal(dinh, 3);
  assert.equal((await s.mua(TAT_CA, a.ma)).status, 409);
});

test('mua lẻ nhiều cung không đắt hơn gói; tiền theo cung không trừ vào vận hạn', async (t) => {
  const s = await dungMayChu(t);
  const a = await s.mua(TAT_CA.slice(0, 8));
  assert.equal(a.body.amount, 149000);
  await s.traTien(a.body.code);
  assert.equal((await s.mua(['dai_han', 'luu_nien'], a.ma)).body.amount, 69000);
  assert.equal((await s.mua(TAT_CA, a.ma)).body.amount, 0); // đã trả đủ giá gói: mở luôn phần còn lại
  await s.app.locals.jobs.choXong();
  assert.equal((await s.bai(a.ma)).length, 12);
});

test('không trộn cung với vận hạn trong một đơn, không nhận mã cung lạ; mua cung không cần năm xem', async (t) => {
  const s = await dungMayChu(t);
  assert.equal((await s.mua(['cung_menh', 'dai_han'])).status, 400);
  assert.equal((await s.mua(['cung_la'])).status, 400);
  assert.equal((await s.mua(['cung_menh'], undefined, { namXem: undefined })).status, 201);
});

test('bảng giá có 12 cung; gói đắt hơn mua lẻ thì từ chối cấu hình', async (t) => {
  const s = await dungMayChu(t);
  const { body } = await s.goi('GET', '/prices');
  assert.deepEqual([body.cung.le, body.cung.tronGoi, body.cung.phan.length], [19000, 149000, 12]);
  assert.ok(body.cung.phan.every((p) => p.moTa));
  assert.throws(() => docCauHinh({ GIA_CUNG: '10000', GIA_GOI_CUNG: '120000' }), /GIA_GOI_CUNG/);
});

test('phản hồi miễn phí không có luật riêng của cung khác; mỗi cung đều có luật của mình', async () => {
  for (let i = 0; i < 60; i++) {
    const laSo = lapLaSo({ ngay: `${1950 + i}-${(i % 12) + 1}-${(i % 28) + 1}`, gio: i % 13, gioiTinh: i % 2 ? 'nam' : 'nu', namXem: 2026 });
    const { khop } = chonLuat(laSo, KHO);
    for (const r of locMienPhi(khop)) {
      const pv = [].concat(r.dk.pv ?? 'Mệnh');
      assert.ok(r.noi.every((n) => n.chung || n.cung === 'Mệnh' || pv.every((p) => ['Mệnh', 'Thân', 'MenhThan'].includes(p))), r.id);
    }
    for (const [ma, ten] of Object.entries(CUNG)) {
      const luat = luatTraPhi(khop, ma);
      assert.ok(luat.some((r) => r.noi.some((n) => n.cung === ten)), `${THONG_TIN.ngay} ${ten}`);
      assert.ok(luat.every((r) => r.loai !== 'vanHan' && r.noi.every((n) => !n.han)));
    }
  }
});
