const express = require('express');
const { ApiError } = require('../errors');
const { batBuocNguoiMua, docMa } = require('../services/buyer-auth');
const { taoDon, trangThaiDon } = require('../services/orders');
const { bangGia } = require('../services/pricing');

module.exports = function taoOrders({ db, cauHinh, jobs, xinTaoDon }) {
  const router = express.Router();

  router.get('/prices', (req, res) => res.json(bangGia(cauHinh.gia)));

  router.post('/orders', async (req, res) => {
    const luot = await xinTaoDon(req.ip);
    if (!luot.duocPhep) throw new ApiError(429, 'QUA_GIOI_HAN', 'Bạn tạo đơn quá nhiều lần, hãy thử lại sau', { thuLaiSau: luot.thuLaiSau });
    res.status(201).json(await taoDon({ db, cauHinh, vao: req.body, ma: docMa(req), jobs }));
  });

  router.get('/orders/:code', batBuocNguoiMua(db), async (req, res) => {
    res.json(await trangThaiDon(db, req.params.code, req.nguoiMua.id));
  });

  return router;
};
