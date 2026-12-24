// Đọc và kiểm biến môi trường. Tệp .env (nếu có) không ghi đè biến đã đặt sẵn.
const fs = require('fs');
const path = require('path');

const ENV_FILE = path.join(__dirname, '..', '.env');

function soNguyenDuong(env, ten, macDinh) {
  const n = Number(env[ten] || macDinh);
  if (!Number.isInteger(n) || n < 1) throw new Error(`${ten} không hợp lệ`);
  return n;
}

// Giá tạm, chủ dự án đổi bằng biến môi trường. Tiểu hạn chỉ mở bán sau khi duyệt luật (tasks.md T043).
function docGia(env) {
  const le = {
    dai_han: soNguyenDuong(env, 'GIA_DAI_HAN', 49000),
    luu_nien: soNguyenDuong(env, 'GIA_LUU_NIEN', 39000),
    tieu_han: soNguyenDuong(env, 'GIA_TIEU_HAN', 29000),
  };
  const moBan = (env.PHAN_MO_BAN || 'dai_han,luu_nien').split(',').map((s) => s.trim()).filter(Boolean);
  if (moBan.some((p) => !Object.hasOwn(le, p))) throw new Error('PHAN_MO_BAN không hợp lệ');
  const tronGoi = soNguyenDuong(env, 'GIA_TRON_GOI', 69000);
  if (moBan.length > 1 && tronGoi >= moBan.reduce((t, p) => t + le[p], 0)) throw new Error('GIA_TRON_GOI phải rẻ hơn tổng giá lẻ các phần đang bán');
  const cung = { le: soNguyenDuong(env, 'GIA_CUNG', 19000), tronGoi: soNguyenDuong(env, 'GIA_GOI_CUNG', 149000) };
  if (cung.tronGoi >= cung.le * 12) throw new Error('GIA_GOI_CUNG phải rẻ hơn 12 lần GIA_CUNG');
  return { le, tronGoi, moBan, cung };
}

function docCauHinh(env) {
  const port = Number(env.PORT || 8000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT không hợp lệ');
  const paymentMode = env.PAYMENT_MODE || '';
  const isProduction = env.NODE_ENV === 'production';
  if (paymentMode === 'fake' && isProduction) throw new Error('Không được dùng PAYMENT_MODE=fake khi NODE_ENV=production');
  for (const ten of ['DATABASE_URL', 'TEST_DATABASE_URL']) {
    if (env[ten] && !/[?&]sslmode=(require|verify-ca|verify-full)\b/.test(env[ten])) {
      throw new Error(`${ten} phải có sslmode=require`);
    }
  }
  return Object.freeze({
    port,
    host: env.HOST || '127.0.0.1',
    corsOrigin: env.CORS_ORIGIN || '',
    databaseUrl: env.DATABASE_URL || '',
    testDatabaseUrl: env.TEST_DATABASE_URL || '',
    adminToken: env.ADMIN_TOKEN || '',
    paymentMode,
    isProduction,
    webUrl: (env.WEB_URL || 'http://localhost:5173').replace(/\/$/, ''),
    nganHang: { bankId: env.VIETQR_BANK_ID || '', soTaiKhoan: env.VIETQR_ACCOUNT_NO || '', tenTaiKhoan: env.VIETQR_ACCOUNT_NAME || '' },
    gia: docGia(env),
    freeReadingsPerHour: soNguyenDuong(env, 'FREE_READINGS_PER_HOUR', 5),
    // Khóa để băm địa chỉ IP; phải ổn định qua các lần khởi động và không đoán được.
    ipHashSecret: env.IP_HASH_SECRET || env.DATABASE_URL || 'chi-dung-khi-khong-co-co-so-du-lieu',
  });
}

if (fs.existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);

module.exports = { config: docCauHinh(process.env), docCauHinh };
