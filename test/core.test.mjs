// Chạy: node --test test/core.test.mjs   — dữ liệu giả
import test from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const C = globalThis.LauBoCore = require('../assets/js/core.js'); const Api = require('../assets/js/api.js');
const T = Date.parse('2027-01-10T10:00:00+07:00');
const chu = { ten: 'Chủ', quyen: 'chu' }, nv = { ten: 'NV', quyen: 'nhanvien' };
const moi = () => ({ noi: [
  { ma_noi: 'L600', ten: '600', gia_ban: 600000, gia_von: 420000, dang_ban: true, thanh_phan: [] },
  { ma_noi: 'L800', ten: '800', gia_ban: 800000, gia_von: 600000, dang_ban: true, thanh_phan: [] },
  { ma_noi: 'LX', ten: 'x', gia_ban: 1, dang_ban: false, thanh_phan: [] }], dinh_luong: [{ ma_noi: 'L600', ten: 'Đuôi', luong: 1, don_vi: 'g' }], don: [], chi: [] });
let k = 0;
const P = (o = {}) => ({ req_id: 'r' + ++k, ten: 'Khách A', sdt: '0900000001', hinh_thuc: 'giao', dia_chi: 'Số 1 phố X', ngay_nhan: '2027-01-10', gio_nhan: '18:00', mon: [{ ma_noi: 'L600', so_luong: 1 }], ...o });
const go = (db, a, p, nguoi = null, now = T) => C.xuLy(a, p, { db, now, nguoi });

test('gửi 2 lần cùng mã chỉ ra 1 đơn; mã tăng dần', () => { const db = moi(), p = P(); const a = go(db, 'dat-hang', p), b = go(db, 'dat-hang', p); assert.equal(a.ma, b.ma); assert.equal(db.don.length, 1); assert.equal(go(db, 'dat-hang', P({ sdt: '0900000002' })).ma, 'LB270110-02'); });
test('giá lấy từ quán, bỏ qua giá khách gửi', () => { const db = moi(); assert.equal(go(db, 'dat-hang', P({ mon: [{ ma_noi: 'L600', so_luong: 2, gia_ban: 1 }], phi_ship: -5 })).tong, 1200000); });
test('dữ liệu sai bị chặn, không ghi dòng nào', () => { const db = moi();
  for (const o of [{ ten: '' }, { sdt: '123' }, { sdt: '1900000001' }, { dia_chi: '' }, { ngay_nhan: '2027-01-09' }, { ngay_nhan: '2027-02-30' }, { ngay_nhan: '2027-06-01' }, { gio_nhan: '09:59' }, { gio_nhan: '25:00' }, { mon: [] }, { mon: null },
    { mon: [{ ma_noi: 'L600', so_luong: -1 }] }, { mon: [{ ma_noi: 'L600', so_luong: 1.5 }] }, { mon: [{ ma_noi: 'L600', so_luong: 21 }] }, { mon: [{ ma_noi: 'LX', so_luong: 1 }] }, { mon: [{ ma_noi: '??', so_luong: 1 }] }, { website: 'bot' }, { req_id: '' }])
    assert.throws(() => go(db, 'dat-hang', P(o)), undefined, JSON.stringify(o)); assert.equal(db.don.length, 0); });
test('SĐT +84 và có dấu cách; tự đến lấy không cần địa chỉ', () => { const db = moi(); go(db, 'dat-hang', P({ sdt: '+84 900 000 001', hinh_thuc: 'lay', dia_chi: '' })); assert.equal(db.don[0].sdt, '0900000001'); });
test('chặn 1 SĐT gửi quá 3 đơn chờ và quá 300 đơn/10 phút', () => { const db = moi(); for (let i = 0; i < 3; i++) go(db, 'dat-hang', P()); assert.throws(() => go(db, 'dat-hang', P()));
  for (let i = 0; i < 297; i++) go(db, 'dat-hang', P({ sdt: '0900001' + String(i).padStart(3, '0') })); assert.throws(() => go(db, 'dat-hang', P({ sdt: '0900000099' }))); go(db, 'dat-hang', P({ sdt: '0900000099' }), null, T + 600001); });
test('cổng công khai không lộ đơn, giá vốn; chưa đăng nhập bị chặn', () => { const db = moi(); assert.ok(!JSON.stringify(go(db, 'menu', {})).includes('gia_von'));
  for (const a of ['don-ds', 'don-tao', 'don-trang-thai', 'don-ship', 'don-thu', 'phieu-can', 'so-ngay', 'chi-them', 'chi-xoa', 'tong-quan']) assert.throws(() => go(db, a, {}), /đăng nhập/); assert.throws(() => go(db, 'constructor', {})); });
test('nhân viên: không thấy giá vốn/lãi ở mọi phản hồi, không vào sổ tiền', () => { const db = moi(), { ma } = go(db, 'dat-hang', P());
  const ra = [go(db, 'don-trang-thai', { ma, den: 'xac_nhan' }, nv), go(db, 'don-ds', {}, nv), go(db, 'don-ship', { ma, phi_ship: 20000 }, nv), go(db, 'phieu-can', { ma }, nv), go(db, 'don-tao', P(), nv)];
  assert.ok(!/gia_von|lai_gop/.test(JSON.stringify(ra))); assert.equal(db.don[0].mon[0].gia_von, 420000);
  for (const a of ['don-thu', 'so-ngay', 'chi-them', 'chi-xoa', 'tong-quan']) assert.throws(() => go(db, a, { ma }, nv), /chủ quán/); });
test('luồng trạng thái: không nhảy cóc, đã thu thì không hủy', () => { const db = moi(), { ma } = go(db, 'dat-hang', P()); assert.throws(() => go(db, 'don-trang-thai', { ma, den: 'da_giao' }, chu)); assert.throws(() => go(db, 'don-thu', { ma, cach: 'tien_mat' }, chu));
  go(db, 'don-trang-thai', { ma, den: 'xac_nhan' }, chu); go(db, 'don-thu', { ma, cach: 'tien_mat' }, chu); assert.throws(() => go(db, 'don-trang-thai', { ma, den: 'huy' }, chu), /thu tiền/); go(db, 'don-thu', { ma, bo: true }, chu); go(db, 'don-trang-thai', { ma, den: 'huy' }, chu); });
test('đổi giá sau khi xác nhận không làm đổi đơn cũ', () => { const db = moi(), { ma } = go(db, 'dat-hang', P()); go(db, 'don-trang-thai', { ma, den: 'xac_nhan' }, chu); db.noi[0].gia_ban = 1; db.noi[0].gia_von = 1; assert.equal(go(db, 'don-ds', {}, chu).don[0].lai_gop, 180000); });
test('sổ ngày: tính theo ngày đặt dù thu hôm sau, ship tách khỏi lãi, thiếu giá vốn thì lãi = null, xóa mềm', () => { const db = moi(), d = go(db, 'don-tao', P({ phi_ship: 30000 }), chu); go(db, 'don-trang-thai', { ma: d.ma, den: 'xac_nhan' }, chu);
  const mai = T + 86400000; go(db, 'don-thu', { ma: d.ma, cach: 'chuyen_khoan' }, chu, mai); go(db, 'chi-them', { req_id: 'c', ngay: '2027-01-10', nhom: 'Gia vị', so_tien: 500000 }, chu);
  let s = go(db, 'so-ngay', { ngay: '2027-01-10' }, chu); assert.deepEqual([s.tien_hang, s.phi_ship, s.tong_thu, s.chuyen_khoan, s.chua_thu, s.lai_gop, s.chenh_lech], [600000, 30000, 630000, 630000, 0, 180000, 130000]);
  assert.equal(go(db, 'so-ngay', { ngay: '2027-01-11' }, chu).tong_thu, 0); go(db, 'chi-xoa', { id: 'c' }, chu); assert.equal(go(db, 'so-ngay', { ngay: '2027-01-10' }, chu).tong_chi, 0); assert.equal(db.chi.length, 1);
  db.don[0].mon[0].gia_von = null; assert.equal(go(db, 'so-ngay', { ngay: '2027-01-10' }, chu).lai_gop, null); });
test('khách vừa đặt là có doanh thu, cả đơn cho ngày sau; hủy mới trừ; khôi phục thì tính lại', () => { const db = moi(), { ma } = go(db, 'dat-hang', P({ ngay_nhan: '2027-01-12' })), so = () => go(db, 'so-ngay', { ngay: '2027-01-10' }, chu), tq = () => go(db, 'tong-quan', { den: '2027-01-10' }, chu).tong;
  let s = so(); assert.deepEqual([s.tong_thu, s.chua_thu, s.don_chua_thu, s.don_moi, s.so_noi, s.lai_gop, s.thu[0].da_thu], [600000, 600000, 1, 1, 1, 180000, false]); assert.equal(tq().tien_hang, 600000); assert.equal(go(db, 'so-ngay', { ngay: '2027-01-12' }, chu).tong_thu, 0);
  go(db, 'don-trang-thai', { ma, den: 'xac_nhan' }, chu); s = so(); assert.deepEqual([s.tong_thu, s.don_moi], [600000, 0]);
  go(db, 'don-trang-thai', { ma, den: 'huy' }, chu); s = so(); assert.deepEqual([s.tong_thu, s.chua_thu, s.so_noi, s.thu.length], [0, 0, 0, 0]); assert.equal(tq().tien_hang, 0); go(db, 'don-trang-thai', { ma, den: 'moi' }, chu); assert.equal(so().tong_thu, 600000); });
test('khoản chi sai bị chặn', () => { const db = moi(); for (const o of [{ so_tien: '' }, { so_tien: 0 }, { so_tien: -1 }, { so_tien: 'abc' }, { nhom: 'x' }, { ngay: '2027-01-11' }]) assert.throws(() => go(db, 'chi-them', { req_id: 'z', ngay: '2027-01-10', nhom: 'Khác', so_tien: 1000, ...o }, chu)); });
test('mốc lãi 200k đúng ranh; ngày theo giờ VN', () => { const db = moi(), n = go(db, 'tong-quan', { den: '2027-01-10', so_ngay: 7 }, chu).noi; assert.deepEqual(n.map(x => x.dat), [false, true, null]); assert.equal(C.gioVN(Date.parse('2027-01-09T17:30:00Z')).ngay, '2027-01-10'); });
test('dữ liệu mẫu dựng được ở mọi giờ trong ngày', () => { for (const h of ['00:05', '12:00', '23:58']) { const db = Api.mau(Date.parse('2026-12-31T' + h + ':00+07:00')); assert.equal(db.don.length, 20); } });
test('quán nhập đơn đã giao hôm trước: vào sổ đúng ngày giao, có lãi, ghi nhật ký; khách vẫn bị chặn ngày cũ', () => { const db = moi(), o = { ngay_nhan: '2027-01-09', xong: true, thu: 'tien_mat', phi_ship: 20000, sdt: '', dia_chi: '' }; assert.throws(() => go(db, 'dat-hang', P({ ...o, sdt: '0900000001', dia_chi: 'Số 1 phố X' })), /đã qua/);
  const p = P(o), d = go(db, 'don-tao', p, chu); go(db, 'don-tao', p, chu); assert.equal(db.don.length, 1); assert.deepEqual([d.trang_thai, d.thu.ngay, d.sdt, d.lai_gop, d.phien_ban, d.nhat_ky.length], ['da_giao', '2027-01-09', '', 180000, 1, 1]); assert.match(d.nhat_ky[0].viec, /đã giao 09\/01\/2027, thu 620000 tiền mặt/);
  assert.equal(go(db, 'so-ngay', { ngay: '2027-01-09' }, chu).tong_thu, 620000); assert.equal(go(db, 'so-ngay', { ngay: '2027-01-10' }, chu).tong_thu, 0); });
test('quán nhập đơn: ngày cũ phải là đã giao, ngày tới thì chưa giao, lùi tối đa 45 ngày; giờ đã qua hôm nay vẫn nhận; đơn chốt qua điện thoại có giá vốn', () => { const db = moi();
  for (const o of [{ ngay_nhan: '2027-01-09' }, { ngay_nhan: '2027-01-11', xong: true }, { ngay_nhan: '2026-11-25', xong: true }, { xong: true, thu: 'chua_ro' }, { sdt: '123' }, { dia_chi: '' }]) assert.throws(() => go(db, 'don-tao', P(o), chu), undefined, JSON.stringify(o)); assert.equal(db.don.length, 0);
  assert.ok(go(db, 'don-tao', P({ ngay_nhan: '2026-11-26', xong: true }), chu)); const d = go(db, 'don-tao', P({ gio_nhan: '08:00', da_chot: true }), chu); assert.deepEqual([d.trang_thai, d.lai_gop, d.thu], ['xac_nhan', 180000, null]); });
test('nhân viên nhập được đơn đã giao nhưng không ghi thu, không thấy giá vốn; khách gửi xong, da_chot, thu thì bỏ qua', () => { const db = moi(); assert.throws(() => go(db, 'don-tao', P({ xong: true, thu: 'tien_mat' }), nv), /chủ quán/); assert.ok(!/gia_von|lai_gop/.test(JSON.stringify(go(db, 'don-tao', P({ xong: true }), nv))));
  go(db, 'dat-hang', P({ xong: true, da_chot: true, thu: 'tien_mat' })); assert.deepEqual([db.don[1].trang_thai, db.don[1].thu, db.don[1].mon[0].gia_von], ['moi', null, null]); });
