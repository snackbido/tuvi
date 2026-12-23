// Giới hạn số lần gọi theo bản băm địa chỉ IP, cửa sổ cố định một giờ (research.md mục 8).
const crypto = require('crypto');

const MOT_GIO = 3600000;

const khoPostgres = (query) => ({
  async tang(ipHash, action, batDau) {
    const { rows } = await query(
      `INSERT INTO rate_hits (ip_hash, action, window_start, count) VALUES ($1, $2, $3, 1)
       ON CONFLICT (ip_hash, action, window_start) DO UPDATE SET count = rate_hits.count + 1
       RETURNING count`,
      [ipHash, action, batDau],
    );
    // Dọn các cửa sổ cũ khi có người mới bắt đầu cửa sổ.
    if (rows[0].count === 1) await query("DELETE FROM rate_hits WHERE window_start < now() - interval '1 day'");
    return rows[0].count;
  },
  async giam(ipHash, action, batDau) {
    await query('UPDATE rate_hits SET count = count - 1 WHERE ip_hash = $1 AND action = $2 AND window_start = $3 AND count > 0', [ipHash, action, batDau]);
  },
});

function khoBoNho() {
  const dem = new Map();
  const khoa = (...k) => k.map(String).join('|');
  return {
    async tang(...k) { const n = (dem.get(khoa(...k)) || 0) + 1; dem.set(khoa(...k), n); return n; },
    async giam(...k) { dem.set(khoa(...k), Math.max(0, (dem.get(khoa(...k)) || 0) - 1)); },
  };
}

function taoGioiHan({ kho, toiDa, biMat, action, bayGio = () => Date.now() }) {
  return async function xin(ip) {
    const now = bayGio();
    const batDau = new Date(Math.floor(now / MOT_GIO) * MOT_GIO);
    const ipHash = crypto.createHmac('sha256', biMat).update(String(ip)).digest('hex');
    const lan = await kho.tang(ipHash, action, batDau);
    return {
      duocPhep: lan <= toiDa,
      thuLaiSau: Math.ceil((batDau.getTime() + MOT_GIO - now) / 1000),
      hoanLai: () => kho.giam(ipHash, action, batDau),
    };
  };
}

module.exports = { taoGioiHan, khoPostgres, khoBoNho };
