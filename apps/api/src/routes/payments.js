const crypto = require('crypto');
const express = require('express');
const { ApiError } = require('../errors');
const { khongThay } = require('../services/buyer-auth');
const { xuLyBaoCo } = require('../services/payments');

// Bộ giả lập chỉ nhận yêu cầu từ chính máy này.
const tuMayNay = (req) => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.ip);

const boChuyenDoi = {
  fake: {
    xacThuc: tuMayNay,
    doi: (body) => ({ providerTxnId: String(body?.providerTxnId || ''), amount: body?.amount, content: String(body?.content || ''), paidAt: body?.paidAt }),
  },
};

module.exports = function taoPayments({ db, cauHinh, jobs }) {
  const router = express.Router();
  // Chưa có nhà cung cấp thật: ngoài chế độ giả lập thì không có đường nào ở đây.
  if (cauHinh.paymentMode !== 'fake' || cauHinh.isProduction) return router;

  router.post('/payments/webhook/:provider', async (req, res) => {
    const bo = Object.hasOwn(boChuyenDoi, req.params.provider) ? boChuyenDoi[req.params.provider] : null;
    if (!bo) throw khongThay();
    if (!bo.xacThuc(req)) throw new ApiError(401, 'KHONG_XAC_THUC', 'Không xác thực được');
    const baoCo = bo.doi(req.body);
    if (!baoCo.providerTxnId || !Number.isInteger(baoCo.amount) || baoCo.amount < 0 || baoCo.amount > 2000000000) {
      throw new ApiError(400, 'DU_LIEU_SAI', 'Báo có thiếu hoặc sai trường');
    }
    res.json({ ketQua: await xuLyBaoCo({ db, jobs, provider: req.params.provider, baoCo, raw: req.body }) });
  });

  router.post('/dev/orders/:code/pay', async (req, res) => {
    if (!tuMayNay(req)) throw khongThay();
    const { rows: [don] } = await db.query('SELECT code, amount FROM orders WHERE code = $1', [req.params.code]);
    if (!don) throw khongThay();
    const baoCo = { providerTxnId: crypto.randomUUID(), amount: don.amount, content: don.code };
    res.json({ ketQua: await xuLyBaoCo({ db, jobs, provider: 'fake', baoCo, raw: { giaLap: true } }) });
  });

  return router;
};
