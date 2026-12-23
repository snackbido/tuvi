// Chạy migrations/*.sql theo thứ tự tên, mỗi tệp một lần.
const fs = require('fs');
const path = require('path');
const { giaoDich, dong } = require('./index');

const THU_MUC = path.join(__dirname, 'migrations');

async function migrate() {
  const tep = fs.readdirSync(THU_MUC).filter((f) => f.endsWith('.sql')).sort();
  return giaoDich(async (db) => {
    await db.query('SELECT pg_advisory_xact_lock(727001)'); // chặn hai lần chạy song song
    await db.query('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
    const { rows } = await db.query('SELECT name FROM schema_migrations');
    const daChay = new Set(rows.map((r) => r.name));
    const moi = tep.filter((f) => !daChay.has(f));
    for (const f of moi) {
      await db.query(fs.readFileSync(path.join(THU_MUC, f), 'utf8'));
      await db.query('INSERT INTO schema_migrations (name) VALUES ($1)', [f]);
    }
    return moi;
  });
}

if (require.main === module) {
  migrate()
    .then((moi) => console.log(moi.length ? `Đã chạy: ${moi.join(', ')}` : 'Không có migration mới.'))
    .catch((e) => { console.error(e.message); process.exitCode = 1; })
    .finally(dong);
}

module.exports = { migrate };
