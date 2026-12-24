const test = require('node:test');
const assert = require('node:assert/strict');
const { lapLaSo, chonLuat, taoPrompt, KHO } = require('../src/core');
const { SAT_TINH, doiChieuCung, xetPhaBoi } = require('../src/core/sat-tinh');

// Lá số giả: Mệnh ở Tý (0), Thân ở Sửu (1); tam hợp của Mệnh là 4 và 8, xung là 6.
function laSoGia(sao) {
  const cung = Array.from({ length: 12 }, () => ({ sao: [] }));
  for (const [z, ten, doSang = '', hoa = ''] of sao) cung[z].sao.push({ ten, doSang, hoa });
  return { menh: 0, than: 1, cung };
}
const the = (...sao) => doiChieuCung(laSoGia(sao), 0).the;

test('Mệnh có chính tinh sáng: thành, phá, thành có vết, chờ hạn (NT007)', () => {
  const tot = [0, 'Tử Vi', 'Miếu'];
  assert.deepEqual(the(tot), { ma: 'NT007', y: 'chưa thành, chờ hạn' });
  assert.equal(the(tot, [4, 'Thiên Khôi']).y, 'thành cách');
  assert.equal(the(tot, [6, 'Đà La', 'Hãm']).y, 'bị phá cách');
  assert.equal(the(tot, [6, 'Đà La', 'Hãm'], [8, 'Vũ Khúc', 'Bình', 'Hóa Lộc']).y, 'thành nhưng có vết');
  assert.equal(the(tot, [4, 'Địa Không']).y, 'chưa thành, chờ hạn', 'Không Kiếp không nằm trong NT007');
});

test('Mệnh và tam phương đều có hung: xét sao cứu (NT008)', () => {
  const xau = [[0, 'Thiên Cơ', 'Hãm'], [6, 'Hỏa Tinh', 'Hãm']];
  assert.deepEqual(the(...xau), { ma: 'NT008', y: 'có sao phá, chưa có sao cứu' });
  assert.equal(the(...xau, [4, 'Lộc Tồn']).y, 'vừa có sao cứu vừa có sao phá');
  assert.equal(the([0, 'Thiên Cơ', 'Hãm']), null);
});

test('phân đúng vị trí và thế nặng nhẹ', () => {
  const d = doiChieuCung(laSoGia([[0, 'Kình Dương', 'Miếu'], [4, 'Đà La', 'Hãm'], [6, 'Địa Kiếp'], [11, 'Linh Tinh', 'Hãm'], [2, 'Hỏa Tinh', 'Hãm']]), 0);
  assert.deepEqual(d.taiCung, [{ ten: 'Kình Dương', doSang: 'Miếu', the: 'nhẹ' }]);
  assert.equal(d.tamHop[0].the, 'nặng');
  assert.deepEqual([d.xungChieu[0].ten, d.xungChieu[0].the], ['Địa Kiếp', '']);
  assert.equal(JSON.stringify(d).includes('Linh Tinh'), false, 'cung kề không tính');
});

test('sao phá cách chỉ tính ở bản cung và tam phương', () => {
  const laSo = laSoGia([[4, 'Đà La'], [3, 'Kình Dương'], [6, 'Cự Môn', '', 'Hóa Kỵ']]);
  const r = { phaBoi: ['Kình Dương', 'Đà La', 'Hóa Kỵ'], noi: [{ cung: 'Mệnh', chi: 'Tý' }] };
  assert.deepEqual(xetPhaBoi(laSo, r), [{ cung: 'Mệnh', sao: ['Đà La', 'Hóa Kỵ'] }]);
});

test('nhiều lá số thật: đủ sáu sát tinh, lời nhắn đúng phạm vi, mã thế luôn có trong luật', () => {
  for (let i = 0; i < 60; i++) {
    const laSo = lapLaSo({ ngay: `${1950 + i}-${(i % 12) + 1}-${(i % 28) + 1}`, gio: i % 13, gioiTinh: i % 2 ? 'nam' : 'nu', namXem: 2026 });
    const co = laSo.cung.flatMap((c) => c.sao.map((s) => s.ten)).filter((t) => SAT_TINH.includes(t));
    assert.deepEqual(co.sort(), [...SAT_TINH].sort());
    const { khop } = chonLuat(laSo, KHO);
    const khoi = (loai) => taoPrompt(laSo, khop, { loai }).nguoiDung.split('## ĐỐI CHIẾU SÁT TINH')[1].split('## LUẬT')[0];
    assert.equal(khoi(undefined).match(/^- /gm).length, 12);
    assert.ok(khoi('tong_quat').match(/^- /gm).length <= 2, 'tổng quan chỉ xét Mệnh, Thân');
    assert.match(khoi('cung_tai_bach'), /^\S*\s*[^]*?\n- Tài Bạch/);
    assert.doesNotMatch(khoi('tong_quat'), /hạn(?! ?\[NT007)/i, 'không lộ cung hạn');
    assert.ok(khoi('luu_nien').match(/^- /gm).length <= 3);
    for (const [ma] of khoi('tong_quat').matchAll(/NT\d{3}/g)) assert.ok(khop.some((r) => r.id === ma));
  }
});
