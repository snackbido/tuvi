// Mở khóa một đơn trong giao dịch đang chạy. Trả về id các bài cần tạo, hoặc null nếu trùng phần đã mua.
async function moKhoa(tx, don) {
  // Khóa lá số để hai đơn cùng lá số không chen nhau.
  await tx.query('SELECT id FROM charts WHERE id = $1 FOR UPDATE', [don.chart_id]);
  const { rows: co } = await tx.query('SELECT part FROM entitlements WHERE chart_id = $1 AND view_year = $2', [don.chart_id, don.view_year]);
  if (don.parts.some((p) => co.some((c) => c.part === p))) return null;

  await tx.query("UPDATE orders SET status = 'da_tra', paid_at = now() WHERE id = $1", [don.id]);
  const bai = [];
  for (const part of don.parts) {
    await tx.query('INSERT INTO entitlements (chart_id, view_year, part, order_id) VALUES ($1, $2, $3, $4)', [don.chart_id, don.view_year, part, don.id]);
    const { rows } = await tx.query(
      'INSERT INTO readings (chart_id, view_year, part) VALUES ($1, $2, $3) ON CONFLICT (chart_id, view_year, part) DO NOTHING RETURNING id',
      [don.chart_id, don.view_year, part],
    );
    if (rows[0]) bai.push(rows[0].id);
  }
  // Đơn chờ khác trùng phần vừa mua không còn hợp lệ.
  await tx.query(
    "UPDATE orders SET status = 'huy' WHERE chart_id = $1 AND view_year = $2 AND status = 'cho' AND id <> $3 AND parts && $4::text[]",
    [don.chart_id, don.view_year, don.id, don.parts],
  );
  return bai;
}

module.exports = { moKhoa };
