// Máy chủ thử với Postgres nhúng (PGlite) và mô hình giả: không đụng Neon hay Gemini.
const fs = require('node:fs');
const path = require('node:path');
const { createApp } = require('../src/app');
const { config } = require('../src/config');
const { PGlite } = require('@electric-sql/pglite');

const THONG_TIN = { ngay: '2002-11-3', gio: '22:30', gioiTinh: 'nam', namXem: 2026 };
const CAU_HINH = {
  ...config,
  paymentMode: 'fake',
  isProduction: false,
  adminToken: 'quan-tri-thu',
  webUrl: 'http://web.thu',
  nganHang: { bankId: '970415', soTaiKhoan: '123456', tenTaiKhoan: 'THU' },
  gia: { le: { dai_han: 49000, luu_nien: 39000, tieu_han: 29000 }, tronGoi: 69000, moBan: ['dai_han', 'luu_nien'], cung: { le: 19000, tronGoi: 149000 } },
};

// Trả bài hợp lệ dùng đúng một mã có trong lời nhắn.
const moHinhTot = () => {
  const goi = [];
  const fn = async (prompt) => {
    goi.push(prompt);
    const ma = prompt.nguoiDung.match(/- \[([A-Z]{2}\d?\d{3})\]/)[1];
    return { model: 'gia', text: JSON.stringify({ tieuDe: 'T', phan: [{ muc: 'Lời khuyên', noiDung: `Ý [${ma}].`, luat: [ma] }] }) };
  };
  fn.goi = goi;
  return fn;
};

async function dungMayChu(t, { goiMoHinh = moHinhTot(), cauHinh = CAU_HINH } = {}) {
  const pg = await PGlite.create();
  const thuMuc = path.join(__dirname, '../src/db/migrations');
  for (const f of fs.readdirSync(thuMuc).filter((x) => x.endsWith('.sql')).sort()) await pg.exec(fs.readFileSync(path.join(thuMuc, f), 'utf8'));
  const db = { query: (s, p) => pg.query(s, p), giaoDich: (fn) => pg.transaction((tx) => fn(tx)) };
  const app = createApp({ db, cauHinh, goiMoHinh: (p, o) => goiMoHinh(p, o), xinTaoDon: async () => ({ duocPhep: true }) });
  const server = app.listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  t.after(async () => { await app.locals.jobs.choXong(); server.close(); await pg.close(); });

  async function goi(method, url, { body, ma, auth } = {}) {
    const headers = {};
    if (body) headers['Content-Type'] = 'application/json';
    if (ma || auth) headers.Authorization = auth || `Bearer ${ma}`;
    const res = await fetch(`http://127.0.0.1:${server.address().port}/api${url}`, { method, headers, body: body && JSON.stringify(body) });
    return { status: res.status, body: await res.json() };
  }

  async function mua(parts, ma, them = {}) {
    const r = await goi('POST', '/orders', { body: { ...THONG_TIN, parts, dongYLuu: true, ...them }, ma });
    return { ...r, ma: r.body.lienKet?.split('#ma=')[1] };
  }
  const traTien = async (code) => {
    const r = await goi('POST', `/dev/orders/${code}/pay`);
    await app.locals.jobs.choXong();
    return r;
  };
  const baoCo = (providerTxnId, amount, content) => goi('POST', '/payments/webhook/fake', { body: { providerTxnId, amount, content } });
  const bai = async (ma) => (await goi('GET', '/me/charts', { ma })).body.flatMap((c) => c.bai);

  return { goi, mua, traTien, baoCo, bai, db, app };
}

module.exports = { dungMayChu, moHinhTot, THONG_TIN, CAU_HINH };
