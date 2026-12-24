// Bước 3: ghép lá số và các luật đã khớp thành lời nhắn cho mô hình.
const { CHINH_TINH } = require('./la-so');
const { CUNG, laPhanCung } = require('./cung');
const { moTaSatTinh, xetPhaBoi } = require('./sat-tinh');

const MUC_LUAN = ['Tổng quan', 'Tính cách và tài năng', 'Công danh, sự nghiệp', 'Tiền bạc', 'Gia đạo và tình cảm', 'Sức khỏe', 'Vận hạn', 'Lời khuyên'];

// loai 'tong_quat' là bài miễn phí: chỉ tổng quan lá số, không có khối năm xem. Từng cung và vận hạn là bài riêng.
const MUC_TONG_QUAT = ['Tổng quan', 'Tính cách và tài năng', 'Lời khuyên'];
const MUC_CUNG = ['Tổng quan', 'Điểm mạnh và điều cần lưu tâm', 'Lời khuyên'];
const MUC_HAN = ['Tổng quan giai đoạn', 'Công việc và tiền bạc', 'Gia đạo và tình cảm', 'Sức khỏe', 'Lời khuyên'];
const BAI_HAN = { dai_han: 'đại hạn', luu_nien: 'lưu niên', tieu_han: 'tiểu hạn' };
const mucCua = (loai) => {
  if (BAI_HAN[loai]) return MUC_HAN;
  if (laPhanCung(loai)) return MUC_CUNG;
  return loai === 'tong_quat' ? MUC_TONG_QUAT : MUC_LUAN;
};

const heThongCho = (muc) => `Bạn là người luận giải tử vi cho một trang web. Bạn chỉ được luận từ LÁ SỐ và các LUẬT được đưa bên dưới; không dùng kiến thức ngoài, không bịa sao hay cách cục.

Quy tắc:
1. Mỗi ý luận phải dẫn mã luật làm căn cứ, viết trong ngoặc vuông ngay sau ý, ví dụ: "Bạn có khiếu văn chương [PT001]". Không có luật thì không nói.
2. Các luật có thể trái nhau. Khi trái nhau, nói rõ cả hai mặt và cân theo: sao miếu vượng hay hãm, luật nặng (ts 3) hơn luật nhẹ (ts 1), nhiều luật cùng hướng hơn một luật lẻ. Luật ghi "nguyên tắc chung" dùng để cân nhắc, không phải lời đoán.
3. Viết tiếng Việt, giọng ấm áp, rõ ràng, xưng "bạn". Đây là thông tin tham khảo theo sách cổ, không phải lời phán chắc chắn; gợi hướng làm, không dọa.
4. Không đoán chết, tai nạn, bệnh nặng, tù tội, tự hại hay chuyện đạo đức của người xem. Luật đánh dấu NHẠY chỉ được nói nhẹ thành lời khuyên giữ gìn sức khỏe, cẩn trọng, làm đúng luật. Mục Sức khỏe chỉ gợi ý giữ gìn chung và khuyên đi khám khi cần.
5. Không phán xét đức hạnh, chuyện làm lẽ, trinh tiết, "sát phu", "khắc chồng". Với nữ mệnh, dùng lời trung tính như với nam.
6. Không chép nguyên văn câu phú dài; diễn lại bằng lời thường.
7. Khối ĐỐI CHIẾU SÁT TINH đã được tính sẵn, đừng tự tính lại. Trước khi kết luận về một cung, cân ý tốt và ý xấu theo khối này:
   - Sát tinh thế nặng (hãm) làm giảm ý tốt nhiều hơn; thế nhẹ (sáng) thì ảnh hưởng nhẹ, có khi thành sức bật [NT003]. Sát tinh tại cung nặng hơn sát tinh ở tam hợp, xung chiếu.
   - Có sao cứu thì nói cả mặt cản trở lẫn mặt được nâng đỡ. Cung không có sát tinh thì đừng nói là bị phá.
   - Mệnh, Thân có ghi "Thế" thì đưa vào bài và dẫn mã đi kèm; NT007, NT008 chỉ được dẫn cho ý này. Ở các cung khác, chỉ nêu ảnh hưởng của sát tinh khi có luật nhắc tới sao đó và dẫn mã luật ấy.
   - Diễn đạt thành điều cần lưu tâm và cách xử sự, không dọa, không dùng chữ "sát tinh" mà không giải thích.
8. Trả về đúng một đối tượng JSON, không có chữ nào ngoài JSON, theo khuôn:
{"tieuDe": "...", "tomTat": "2-3 câu", "phan": [{"muc": "<tên mục>", "noiDung": "đoạn văn có dẫn [mã luật]", "luat": ["mã", "..."]}], "phe": "một hình ảnh 4-8 chữ gói lá số, kèm một câu giải thích", "luuY": "một câu nhắc đây là tham khảo"}
Các mục theo thứ tự, chép đúng y tên mục: ${muc.join('; ')}. Mục nào có ý, kể cả Lời khuyên, cũng phải có ít nhất một [mã luật] trong noiDung. Mục nào không có luật thì ghi ngắn là chưa đủ căn cứ.`;

function moTaSao(s) {
  let t = s.ten;
  if (s.doSang) t += ` (${s.doSang})`;
  if (s.hoa) t += ` [${s.hoa}]`;
  return t;
}

function moTaLaSo(laSo, { boHan, chiHan } = {}) {
  const L = [];
  const s = laSo.sinh;
  L.push(`Sinh dương lịch ${s.duongLich}, ${s.gio}; ${s.amLich}; Bát tự ${s.canChi}; ${s.amDuong}.`);
  L.push(`Bản mệnh: ${s.banMenh}. Cục: ${s.cuc}. Mệnh chủ: ${s.menhChu}. Thân chủ: ${s.thanChu}.`);
  L.push(`Mệnh ở ${laSo.cung[laSo.menh].chi}; Thân cư ${laSo.cung[laSo.than].ten} (${laSo.cung[laSo.than].chi}).`);
  L.push('', 'Mười hai cung (độ sáng: Miếu > Vượng > Đắc > Lợi > Bình > Bất > Hãm):');
  for (let k = 0; k < 12; k++) {
    const z = (laSo.menh + k) % 12; // đi từ cung Mệnh
    const c = laSo.cung[z];
    const chinh = c.sao.filter((x) => CHINH_TINH.includes(x.ten));
    const phu = c.sao.filter((x) => x.loai === 'phu');
    const nho = c.sao.filter((x) => x.loai === 'nho').map((x) => x.ten);
    const vong = c.sao.filter((x) => ['trangSinh', 'bacSi', 'thaiTue'].includes(x.loai)).map((x) => x.ten);
    L.push(`- ${c.ten}${c.laThan ? ' (Thân cư)' : ''}, ${c.can} ${c.chi}, đại hạn ${c.daiHan.join('–')} tuổi: chính tinh ${chinh.length ? chinh.map(moTaSao).join(', ') : 'vô chính diệu'}; phụ tinh ${phu.map(moTaSao).join(', ') || 'không'}; sao nhỏ ${nho.join(', ') || 'không'}; vòng ${vong.join(', ')}.`);
  }
  if (laSo.han && !boHan) {
    const h = laSo.han;
    const hoa = (o) => Object.entries(o).map(([k, v]) => `${v} ${k}`).join(', ');
    L.push('', `Năm xem ${h.namXem} (tuổi âm ${h.tuoiAm}):`);
    if (!chiHan || chiHan === 'dai_han') L.push(`- Đại hạn ở cung ${laSo.cung[h.daiHan.cung].ten} (${h.daiHan.canChi}, ${laSo.cung[h.daiHan.cung].daiHan.join('–')} tuổi); tứ hóa đại hạn: ${hoa(h.daiHan.hoa)}.`);
    if (!chiHan || chiHan === 'luu_nien') L.push(`- Lưu niên ${h.luuNien.canChi} ở cung ${laSo.cung[h.luuNien.cung].ten} (${laSo.cung[h.luuNien.cung].chi}); tứ hóa lưu niên: ${hoa(h.luuNien.hoa)}.`);
    if (!chiHan || chiHan === 'tieu_han') L.push(`- Tiểu hạn ở cung ${laSo.cung[h.tieuHan.cung].ten} (${laSo.cung[h.tieuHan.cung].chi}).`);
    const luu = h.luuNien.saoLuu.map((ds, z) => (ds.length ? `${laSo.cung[z].ten}: ${ds.join(', ')}` : '')).filter(Boolean);
    if (!chiHan || chiHan === 'luu_nien') L.push(`- Sao lưu: ${luu.join('; ')}.`);
    L.push(`- Ghi chú: ${h.ghi}`);
  }
  return L.join('\n');
}

const TC = { cat: 'tốt', hung: 'xấu', trung: 'trung tính' };
function dongLuat(r, laSo) {
  let t = `- [${r.id}] (${TC[r.tc] || r.tc}, ts ${r.ts}${r.nhay ? ', NHẠY' : ''}) ${r.ten}: ${r.y}`;
  if (r.ghi) t += ` Ghi chú: ${r.ghi}`;
  if (r.phaBoi) t += ` Đối chiếu sao phá: ${xetPhaBoi(laSo, r).map((x) => `ở ${x.cung} ${x.sao.length ? `cách bị giảm vì có ${x.sao.join(', ')}` : 'không gặp sao phá, cách giữ nguyên'}`).join('; ')}.`;
  return t;
}

const tenHan = (han, nam) => ({ 'đại hạn': 'Đại hạn', 'lưu niên': `Lưu niên ${nam}`, 'tiểu hạn': `Tiểu hạn ${nam}` })[han];

function moTaLuat(laSo, khop) {
  const nhom = new Map();
  const them = (k, r) => { if (!nhom.has(k)) nhom.set(k, []); nhom.get(k).push(r); };
  for (const r of khop) {
    if (r.noi[0].chung) { them('Nguyên tắc chung (để cân nhắc, không phải lời đoán)', r); continue; }
    const goc = r.noi.filter((n) => !n.han); const han = r.noi.filter((n) => n.han);
    if (goc.length > 3) them('Luật khớp ở nhiều cung', { ...r, ghi: [r.ghi, `khớp ở: ${goc.map((n) => n.cung).join(', ')}`].filter(Boolean).join('; ') });
    else goc.forEach((n) => them(`Cung ${n.cung} (${n.chi})`, r));
    // Nhãn có thể gộp nhiều hạn cùng một cung, ví dụ "đại hạn, lưu niên".
    han.forEach((n) => them(`${n.han.split(', ').map((h) => tenHan(h, laSo.han.namXem)).join(' và ')}: cung ${n.cung} (${n.chi})`, r));
  }
  const thuTu = (k) => (k.startsWith('Nguyên tắc') ? 0 : k.includes(' Mệnh ') ? 1 : k.startsWith('Cung') ? 2 : k.startsWith('Luật') ? 3 : 4);
  const keys = [...nhom.keys()].sort((a, b) => thuTu(a) - thuTu(b));
  const out = [];
  for (const k of keys) {
    out.push(`\n### ${k}`);
    const seen = new Set();
    nhom.get(k).forEach((r) => { if (!seen.has(r.id)) { seen.add(r.id); out.push(dongLuat(r, laSo)); } });
  }
  return out.join('\n');
}

function taoPrompt(laSo, khop, { ghiChuThem, loai } = {}) {
  const user = [
    '## LÁ SỐ', moTaLaSo(laSo, { boHan: loai === 'tong_quat' || laPhanCung(loai), chiHan: BAI_HAN[loai] ? loai : undefined }),
    '', '## ĐỐI CHIẾU SÁT TINH', 'Tính theo sao gốc của lá số. Sát tinh: Kình Dương, Đà La, Hỏa Tinh, Linh Tinh, Địa Không, Địa Kiếp.',
    moTaSatTinh(laSo, loai),
    '', '## LUẬT ĐÃ KHỚP VỚI LÁ SỐ', 'Mỗi luật: [mã] (tốt/xấu/trung tính, ts = độ nặng 1–3) tên: ý nghĩa. Nguồn của mọi luật: Tử Vi Đẩu Số Toàn Thư (bản dịch Vũ Tài Lục), đã diễn ý.',
    moTaLuat(laSo, khop),
    ghiChuThem ? `\n## YÊU CẦU THÊM CỦA NGƯỜI XEM\n${ghiChuThem}` : '',
    '\nHãy viết bài luận theo đúng các quy tắc và khuôn JSON.',
  ].join('\n');
  let rieng = '';
  if (BAI_HAN[loai]) rieng = `\nBài này chỉ luận ${BAI_HAN[loai]} của năm xem. Không luận các giai đoạn khác.`;
  else if (laPhanCung(loai)) rieng = `\nBài này chỉ luận cung ${CUNG[loai]}. Dùng các cung khác để hiểu thế tam hợp, xung chiếu, nhưng không luận riêng cung nào khác và không nói về vận hạn. Ít luật thì viết ngắn, không kéo dài cho đủ.`;
  else if (loai === 'tong_quat') rieng = '\nBài này chỉ là tổng quan lá số qua Mệnh và Thân. Không luận riêng từng cung khác và không nói về vận hạn.';
  return { heThong: heThongCho(mucCua(loai)) + rieng, nguoiDung: user };
}

module.exports = { taoPrompt, MUC_LUAN, mucCua };
