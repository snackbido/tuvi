const express = require('express');
const { ApiError } = require('../errors');
const { batBuocNguoiMua, khongThay } = require('../services/buyer-auth');

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

module.exports = function taoMe({ db, jobs }) {
  const router = express.Router();
  router.use(batBuocNguoiMua(db));

  // Chỉ bài thuộc lá số của người đang hỏi; còn lại đều là "không tìm thấy".
  async function baiCuaToi(req) {
    if (!UUID.test(req.params.id)) throw khongThay();
    const { rows } = await db.query(
      `SELECT r.id, r.status, r.content, r.rules FROM readings r JOIN charts c ON c.id = r.chart_id
       JOIN entitlements e ON e.chart_id = r.chart_id AND e.view_year = r.view_year AND e.part = r.part
       WHERE r.id = $1 AND c.buyer_id = $2`,
      [req.params.id, req.nguoiMua.id],
    );
    if (!rows[0]) throw khongThay();
    return rows[0];
  }

  router.get('/charts', async (req, res) => {
    const { rows } = await db.query(
      `SELECT c.id, c.birth_date::text AS ngay, c.birth_time AS gio, c.gender, r.id AS bai, r.part, r.view_year, r.status
       FROM charts c JOIN readings r ON r.chart_id = c.id WHERE c.buyer_id = $1 ORDER BY c.created_at, r.view_year, r.part`,
      [req.nguoiMua.id],
    );
    const laSo = new Map();
    for (const d of rows) {
      if (!laSo.has(d.id)) laSo.set(d.id, { id: d.id, ngay: d.ngay, gio: d.gio, gioiTinh: d.gender, bai: [] });
      laSo.get(d.id).bai.push({ id: d.bai, phan: d.part, namXem: d.view_year || null, trangThai: d.status });
    }
    res.json([...laSo.values()]);
  });

  router.get('/readings/:id', async (req, res) => {
    const bai = await baiCuaToi(req);
    if (bai.status !== 'xong') throw new ApiError(409, 'CHUA_XONG', bai.status === 'loi' ? 'Bài này tạo bị lỗi, bạn bấm thử lại' : 'Bài đang được viết', { trangThai: bai.status });
    res.json({ noiDung: bai.content, luat: bai.rules });
  });

  router.post('/readings/:id/retry', async (req, res) => {
    const bai = await baiCuaToi(req);
    const { rows } = await db.query("UPDATE readings SET status = 'dang_tao' WHERE id = $1 AND status = 'loi' RETURNING id", [bai.id]);
    if (!rows[0]) throw new ApiError(409, 'KHONG_CAN_THU_LAI', 'Bài này không ở trạng thái lỗi');
    jobs.chay(bai.id);
    res.status(202).json({ trangThai: 'dang_tao' });
  });

  return router;
};
