// Chạy thử: node chay-thu.js [ngày] [giờ] [nam|nu] [năm xem]
// Không có GEMINI_API_KEY thì dừng trước khi gọi API và ghi prompt ra out/.
const fs = require('fs'); const path = require('path');
const { luanGiai } = require('./src/core/index');
const [ngay = '2002-11-3', gio = '22:30', gioiTinh = 'nam', namXem = '2026'] = process.argv.slice(2);
(async () => {
  const coKhoa = !!process.env.GEMINI_API_KEY;
  const kq = await luanGiai({ ngay, gio, gioiTinh, namXem: Number(namXem) }, { goiMoHinh: coKhoa });
  const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'la-so.json'), JSON.stringify(kq.laSo, null, 1));
  fs.writeFileSync(path.join(OUT, 'luat-khop.json'), JSON.stringify(kq.luatKhop, null, 1));
  fs.writeFileSync(path.join(OUT, 'prompt.md'), `# Lời nhắn hệ thống\n\n${kq.prompt.heThong}\n\n# Lời nhắn người dùng\n\n${kq.prompt.nguoiDung}\n`);
  console.log(`Lá số ${ngay} ${gio} ${gioiTinh}, xem năm ${namXem}: ${kq.soLuatKhop} luật khớp; lỗi luật: ${kq.loiLuat.length}.`);
  if (!coKhoa) { console.log('Chưa có GEMINI_API_KEY nên chưa gọi Gemini. Đã ghi out/la-so.json, out/luat-khop.json, out/prompt.md.'); return; }
  fs.writeFileSync(path.join(OUT, 'bai-luan.json'), JSON.stringify(kq.baiLuan, null, 1));
  console.log('Mô hình:', kq.moHinh, '| mã luật lạ do mô hình tự đặt:', kq.danChieu.laMa);
})().catch((e) => { console.error(e.message); process.exit(1); });
