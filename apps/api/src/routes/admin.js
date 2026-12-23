const crypto = require('crypto');
const express = require('express');
const { ApiError } = require('../errors');
const { khongThay } = require('../services/buyer-auth');
const { moKhoa } = require('../services/unlock');

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const bam = (s) => crypto.createHash('sha256').update(s).digest();

module.exports = function taoAdmin({ db, cauHinh, jobs }) {
  const router = express.Router();
  router.use((req, res, next) => {
    // Chưa đặt ADMIN_TOKEN thì coi như không có khu này.
    if (!cauHinh.adminToken || !crypto.timingSafeEqual(bam(req.get('authorization') || ''), bam(`Bearer ${cauHinh.adminToken}`))) throw khongThay();
    next();
  });

  router.get('/orders', async (req, res) => {
    const { rows } = await db.query('SELECT code, view_year, parts, amount, status, created_at, paid_at FROM orders ORDER BY created_at DESC LIMIT 200');
    res.json(rows);
  });

  router.get('/payments', async (req, res) => {
    const status = req.query.status === 'khop' ? 'khop' : 'lech';
    const { rows } = await db.query('SELECT id, provider, provider_txn_id, amount, content, order_id, status, created_at FROM payments WHERE status = $1 ORDER BY created_at DESC LIMIT 200', [status]);
    res.json(rows);
  });

  // Người vận hành quyết định gắn một giao dịch lệch vào đơn (kể cả khi số tiền khác).
  router.post('/payments/:id/match', async (req, res) => {
    if (!UUID.test(req.params.id)) throw khongThay();
    const bai = await db.giaoDich(async (tx) => {
      const { rows: [gd] } = await tx.query("SELECT id FROM payments WHERE id = $1 AND status = 'lech' FOR UPDATE", [req.params.id]);
      const { rows: [don] } = await tx.query('SELECT * FROM orders WHERE code = $1 FOR UPDATE', [String(req.body?.code || '')]);
      if (!gd || !don) throw khongThay();
      const moi = don.status === 'da_tra' ? null : await moKhoa(tx, don);
      if (!moi) throw new ApiError(409, 'DA_MUA', 'Đơn đã trả hoặc phần này đã được mở, cần hoàn tiền thay vì gắn');
      await tx.query("UPDATE payments SET status = 'khop', order_id = $1 WHERE id = $2", [don.id, gd.id]);
      return moi;
    });
    bai.forEach((id) => jobs.chay(id));
    res.json({ ketQua: 'khop' });
  });

  return router;
};
