// Kết nối PostgreSQL. Pool chỉ được tạo khi có truy vấn đầu tiên.
const { Pool } = require('pg');
const { config } = require('../config');

let pool;
function layPool() {
  if (!pool) {
    if (!config.databaseUrl) throw new Error('Thiếu DATABASE_URL (xem apps/api/README.md)');
    pool = new Pool({ connectionString: config.databaseUrl });
    // Neon đóng kết nối nhàn rỗi: ghi nhận, không để tiến trình chết.
    pool.on('error', (e) => console.error('Mất kết nối cơ sở dữ liệu:', e.code || e.name));
  }
  return pool;
}

const query = (text, params) => layPool().query(text, params);

async function giaoDich(fn) {
  const client = await layPool().connect();
  try {
    await client.query('BEGIN');
    const kq = await fn(client);
    await client.query('COMMIT');
    return kq;
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

async function dong() { if (pool) await pool.end(); pool = undefined; }

module.exports = { query, giaoDich, dong };
