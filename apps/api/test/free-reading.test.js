const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');
const { config } = require('../src/config');
const { taoGioiHan, khoBoNho, khoPostgres } = require('../src/services/rate-limit');
const { mucCua } = require('../src/core/prompt');

const THONG_TIN = { ngay: '2002-11-3', gio: '22:30', gioiTinh: 'nam', namXem: 2026 };
const bai = (noiDung) => JSON.stringify({ tieuDe: 'T', tomTat: 'Tóm tắt', phan: [{ muc: 'Tổng quan', noiDung, luat: [] }], phe: 'P', luuY: 'Tham khảo' });
const TOT = bai('Bạn điềm đạm [CU025].');

// Mô hình giả: trả lần lượt các câu trong danh sách, câu cuối lặp lại.
function moHinhGia(...cau) {
  const goi = [];
  const fn = async (prompt) => {
    goi.push(prompt);
    const c = cau[Math.min(goi.length, cau.length) - 1];
    if (c instanceof Error) throw c;
    return { text: c, model: 'gia' };
  };
  return { fn, goi };
}

async function dungMayChu(t, moHinh, toiDa = 5) {
  const gioiHan = taoGioiHan({ kho: khoBoNho(), toiDa, biMat: 'x', action: 'thu' });
  const server = createApp({ readings: { goiMoHinh: moHinh.fn, gioiHan } }).listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  t.after(() => server.close());
  return async (body = THONG_TIN) => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/api/readings/free`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return { status: res.status, body: await res.json() };
  };
}

test('bài miễn phí không lộ vận hạn, cả trong lời nhắn lẫn phản hồi', async (t) => {
  const m = moHinhGia(TOT);
  const goi = await dungMayChu(t, m);
  const r = await goi();
  assert.equal(r.status, 200);
  const luat = JSON.stringify(r.body.luatKhop);
  assert.ok(!luat.includes('"han":'));
  assert.ok(!r.body.luatKhop.some((l) => l.id.startsWith('VH')));
  const { heThong, nguoiDung } = m.goi[0];
  assert.ok(!heThong.includes('Vận hạn;'));
  assert.ok(!/Năm xem|### (Đại hạn|Lưu niên|Tiểu hạn)|\[VH\d+\]/.test(nguoiDung));
  assert.ok(!mucCua('tong_quat').includes('Vận hạn'));
});

test('quá giới hạn thì 429 kèm thời gian, dữ liệu sai không tính lượt', async (t) => {
  const m = moHinhGia(TOT);
  const goi = await dungMayChu(t, m);
  assert.equal((await goi({ ...THONG_TIN, gio: '99:00' })).status, 400);
  for (let i = 0; i < 5; i++) assert.equal((await goi()).status, 200);
  const r = await goi();
  assert.equal(r.status, 429);
  assert.equal(r.body.ma, 'QUA_GIOI_HAN');
  assert.ok(r.body.thuLaiSau > 0 && r.body.thuLaiSau <= 3600);
  assert.equal(m.goi.length, 5);
});

test('mã lạ: tạo lại một lần rồi nhận bài đúng', async (t) => {
  const m = moHinhGia(bai('Ý bịa [ZZ999].'), TOT);
  const goi = await dungMayChu(t, m);
  assert.equal((await goi()).status, 200);
  assert.equal(m.goi.length, 2);
});

test('mục không dẫn mã hoặc mục Vận hạn: báo lỗi, vẫn kèm lá số', async (t) => {
  const vanHan = JSON.stringify({ phan: [{ muc: 'Vận hạn', noiDung: 'Năm tốt [CU025].' }] });
  for (const cau of [bai('Bạn sẽ giàu.'), vanHan, 'không phải JSON']) {
    const m = moHinhGia(cau);
    const goi = await dungMayChu(t, m);
    const r = await goi();
    assert.equal(r.status, 503);
    assert.equal(r.body.ma, 'LUAN_LOI');
    assert.equal(r.body.laSo.cung.length, 12);
    assert.equal(m.goi.length, 2);
  }
});

test('mô hình lỗi thì không mất lượt', async (t) => {
  const m = moHinhGia(new Error('Gemini báo lỗi 503: quá tải'), TOT);
  const goi = await dungMayChu(t, m, 1);
  assert.equal((await goi()).status, 503);
  assert.equal((await goi()).status, 200);
});

test('bộ đếm trên Postgres (chỉ chạy khi có TEST_DATABASE_URL)', { skip: !config.testDatabaseUrl }, async (t) => {
  assert.notEqual(config.testDatabaseUrl, config.databaseUrl);
  const { Pool } = require('pg');
  const fs = require('node:fs');
  const path = require('node:path');
  const pool = new Pool({ connectionString: config.testDatabaseUrl });
  const client = await pool.connect();
  t.after(async () => { await client.query('ROLLBACK'); client.release(); await pool.end(); });
  await client.query('BEGIN');
  await client.query('CREATE SCHEMA thu_dem');
  await client.query('SET LOCAL search_path TO thu_dem, public');
  await client.query(fs.readFileSync(path.join(__dirname, '../src/db/migrations/001_rate_hits.sql'), 'utf8'));
  const xin = taoGioiHan({ kho: khoPostgres((s, p) => client.query(s, p)), toiDa: 1, biMat: 'x', action: 'thu' });
  const a = await xin('1.2.3.4');
  assert.equal(a.duocPhep, true);
  assert.equal((await xin('1.2.3.4')).duocPhep, false);
  await a.hoanLai();
  await a.hoanLai();
  assert.equal((await xin('1.2.3.4')).duocPhep, true);
});
