// Tạo bài trả phí ở nền (research.md mục 9). Trạng thái nằm trong bảng readings.
const { chonLuat } = require('../core/chon-luat');
const { lapLaSo } = require('../core/la-so');
const { taoPrompt, mucCua } = require('../core/prompt');
const { luatTraPhi } = require('./paid-rules');
const { taoBaiLuan } = require('./reading-check');
const KHO = require('../../kho-luat/luat.json');

const TOI_DA_CUNG_LUC = 3;

function taoJobs({ db, goiMoHinh }) {
  const dangChay = new Map();
  // Gói 12 cung tạo 12 bài một lúc: chỉ gọi mô hình vài bài mỗi lượt để khỏi vượt hạn mức.
  let dangGoi = 0;
  const hangCho = [];
  async function theoLuot(fn) {
    if (dangGoi >= TOI_DA_CUNG_LUC) await new Promise((r) => hangCho.push(r));
    else dangGoi++;
    try { return await fn(); } finally {
      // Nhường chỗ cho bài kế tiếp, không thì trả chỗ.
      const ke = hangCho.shift();
      if (ke) ke(); else dangGoi--;
    }
  }

  async function viet(id) {
    const { rows: [r] } = await db.query(
      `SELECT r.part, r.view_year, c.birth_date::text AS ngay, c.birth_time AS gio, c.gender
       FROM readings r JOIN charts c ON c.id = r.chart_id WHERE r.id = $1 AND r.status = 'dang_tao'`,
      [id],
    );
    if (!r) return;
    const [nam, thang, ngay] = r.ngay.split('-').map(Number);
    const laSo = lapLaSo({ ngay: `${nam}-${thang}-${ngay}`, gio: r.gio, gioiTinh: r.gender, namXem: r.view_year || undefined });
    const khop = luatTraPhi(chonLuat(laSo, KHO).khop, r.part);
    const { baiLuan, model } = await taoBaiLuan({ prompt: taoPrompt(laSo, khop, { loai: r.part }), khop, mucChoPhep: mucCua(r.part), goiMoHinh });
    // Bản chụp các luật được dẫn, để đọc lại không đổi khi kho luật đổi.
    const daDan = new Set(JSON.stringify(baiLuan).match(/\b[A-Z]{2}\d?\d{3}\b/g));
    const luat = khop.filter((l) => daDan.has(l.id)).map(({ id: ma, ten, y, tc, ts, nguon, noi, nhay }) => ({ id: ma, ten, y, tc, ts, nguon, noi, nhay }));
    await db.query(
      "UPDATE readings SET status = 'xong', content = $2, rules = $3, model = $4 WHERE id = $1 AND status = 'dang_tao'",
      [id, JSON.stringify(baiLuan), JSON.stringify(luat), model],
    );
  }

  function chay(id) {
    if (dangChay.has(id)) return;
    const viec = theoLuot(() => viet(id))
      .catch(async (e) => {
        console.error('Không tạo được bài trả phí:', e.lyDo || e.code || e.name);
        await db.query("UPDATE readings SET status = 'loi' WHERE id = $1 AND status = 'dang_tao'", [id]).catch(() => {});
      })
      .finally(() => dangChay.delete(id));
    dangChay.set(id, viec);
  }

  return {
    chay,
    async chayLai() {
      const { rows } = await db.query("SELECT id FROM readings WHERE status = 'dang_tao'");
      rows.forEach((r) => chay(r.id));
    },
    choXong: () => Promise.all([...dangChay.values()]),
  };
}

module.exports = { taoJobs };
