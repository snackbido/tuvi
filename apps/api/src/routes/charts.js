const express = require('express');
const { chonLuat } = require('../core/chon-luat');
const { lapLaSoDaKiem } = require('../services/input');
const { luatMienPhi } = require('../services/free-rules');
const KHO = require('../../kho-luat/luat.json');

const router = express.Router();

// Không lưu gì: lá số chỉ được tính rồi trả về.
router.post('/preview', (req, res) => {
  const laSo = lapLaSoDaKiem(req.body);
  res.json({ laSo, luatKhop: luatMienPhi(chonLuat(laSo, KHO).khop) });
});

module.exports = router;
