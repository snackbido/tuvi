const express = require('express');
const { chonLuat } = require('../core/chon-luat');
const { taoPrompt, mucCua } = require('../core/prompt');
const { goiGemini } = require('../core/gemini');
const { config } = require('../config');
const { query } = require('../db');
const { ApiError } = require('../errors');
const { lapLaSoDaKiem } = require('../services/input');
const { locMienPhi, luatMienPhi } = require('../services/free-rules');
const { taoBaiLuan, LoiLuan } = require('../services/reading-check');
const { taoGioiHan, khoPostgres } = require('../services/rate-limit');
const KHO = require('../../kho-luat/luat.json');

module.exports = function taoReadings({ goiMoHinh = goiGemini, gioiHan } = {}) {
  const xin = gioiHan || taoGioiHan({ kho: khoPostgres(query), toiDa: config.freeReadingsPerHour, biMat: config.ipHashSecret, action: 'luan_mien_phi' });
  const router = express.Router();

  router.post('/free', async (req, res) => {
    const laSo = lapLaSoDaKiem(req.body); // dữ liệu sai thì không tính vào giới hạn
    const { khop } = chonLuat(laSo, KHO);
    const luatKhop = luatMienPhi(khop);
    const loiLuan = () => new ApiError(503, 'LUAN_LOI', 'Chưa viết được bài luận, bạn thử lại sau ít phút', { laSo, luatKhop });

    let luot;
    try {
      luot = await xin(req.ip);
    } catch (e) {
      // Không đếm được thì không gọi mô hình.
      console.error('Không đếm được giới hạn:', e.code || e.name);
      throw loiLuan();
    }
    if (!luot.duocPhep) {
      const phut = Math.ceil(luot.thuLaiSau / 60);
      throw new ApiError(429, 'QUA_GIOI_HAN', `Bạn đã xin luận nhiều lần, hãy thử lại sau ${phut} phút`, { thuLaiSau: luot.thuLaiSau });
    }

    const choMienPhi = locMienPhi(khop);
    try {
      const { baiLuan } = await taoBaiLuan({
        prompt: taoPrompt(laSo, choMienPhi, { loai: 'tong_quat' }),
        khop: choMienPhi,
        mucChoPhep: mucCua('tong_quat'),
        goiMoHinh,
      });
      res.json({ laSo, luatKhop, baiLuan });
    } catch (e) {
      if (!(e instanceof LoiLuan)) throw e;
      if (e.lyDo === 'goi_mo_hinh') await luot.hoanLai().catch(() => {});
      throw loiLuan();
    }
  });

  return router;
};
