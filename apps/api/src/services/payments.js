// Xử lý một báo có theo contracts/payment-webhook.md, bước 2 đến 5, trong một giao dịch.
const { moKhoa } = require('./unlock');

const MA_DON = /(?=(TV[2-9A-HJKMNP-Z]{8}))/g;

async function timDon(tx, noiDung) {
  // Ngân hàng có thể chèn chữ hoặc dấu cách: bỏ hết rồi thử mọi vị trí giống mã đơn.
  const sach = String(noiDung).toUpperCase().replace(/[^A-Z0-9]/g, '');
  for (const [, code] of sach.matchAll(MA_DON)) {
    const { rows } = await tx.query('SELECT * FROM orders WHERE code = $1 FOR UPDATE', [code]);
    if (rows[0]) return rows[0];
  }
  return null;
}

async function xuLyBaoCo({ db, jobs, provider, baoCo, raw = {} }) {
  const kq = await db.giaoDich(async (tx) => {
    const { rows } = await tx.query(
      `INSERT INTO payments (provider, provider_txn_id, amount, content, raw, status) VALUES ($1, $2, $3, $4, $5, 'lech')
       ON CONFLICT (provider, provider_txn_id) DO NOTHING RETURNING id`,
      [provider, baoCo.providerTxnId, baoCo.amount, baoCo.content, JSON.stringify(raw)],
    );
    if (!rows[0]) return { ketQua: 'trung', bai: [] };

    const don = await timDon(tx, baoCo.content);
    if (!don) return { ketQua: 'lech', bai: [] };
    await tx.query('UPDATE payments SET order_id = $1 WHERE id = $2', [don.id, rows[0].id]);
    if (don.status !== 'cho' || don.amount !== baoCo.amount) return { ketQua: 'lech', bai: [] };

    const bai = await moKhoa(tx, don);
    if (!bai) return { ketQua: 'lech', bai: [] };
    await tx.query("UPDATE payments SET status = 'khop' WHERE id = $1", [rows[0].id]);
    return { ketQua: 'khop', bai };
  });

  kq.bai.forEach((id) => jobs.chay(id));
  return kq.ketQua;
}

module.exports = { xuLyBaoCo };
