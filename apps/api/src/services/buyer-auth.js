// Người mua được nhận diện bằng mã bí mật 32 byte; máy chủ chỉ giữ bản băm (research.md mục 7).
const crypto = require('crypto');
const { ApiError } = require('../errors');

const bam = (ma) => crypto.createHash('sha256').update(ma).digest('hex');
const docMa = (req) => /^Bearer ([A-Za-z0-9_-]{20,200})$/.exec(req.get('authorization') || '')?.[1] || null;
const khongThay = () => new ApiError(404, 'KHONG_TIM_THAY', 'Không tìm thấy');

async function timNguoiMua(db, ma) {
  if (!ma) return null;
  const { rows } = await db.query('SELECT id FROM buyers WHERE link_token_hash = $1', [bam(ma)]);
  return rows[0] || null;
}

async function taoNguoiMua(db) {
  const ma = crypto.randomBytes(32).toString('base64url');
  const { rows } = await db.query('INSERT INTO buyers (link_token_hash) VALUES ($1) RETURNING id', [bam(ma)]);
  return { id: rows[0].id, ma };
}

/** Không mã hay mã sai đều trả 404, không tiết lộ có gì ở đó. */
const batBuocNguoiMua = (db) => async (req, res, next) => {
  const nguoi = await timNguoiMua(db, docMa(req));
  if (!nguoi) throw khongThay();
  req.nguoiMua = nguoi;
  next();
};

module.exports = { bam, docMa, khongThay, timNguoiMua, taoNguoiMua, batBuocNguoiMua };
