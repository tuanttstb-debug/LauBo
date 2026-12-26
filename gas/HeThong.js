/* Nơi DUY NHẤT ghi Sheet. Luật:
   1. Ghi NhatKy TRƯỚC, sổ chính SAU. NhatKy chỉ thêm, không bao giờ sửa → luôn dựng lại được sổ chính.
   2. Thêm: dòng đích phải đang trống. Sửa: tìm theo mã, không theo vị trí. Ghi xong đọc lại để đối chiếu.
   3. Mọi thao tác ghi nằm trong khoa_(). */
var BANG = {
  Noi: ['ma_noi', 'ten', 'gia_ban', 'gia_von', 'dang_ban', 'thanh_phan', 'da_duyet'],
  DinhLuong: ['ma_noi', 'ten', 'luong', 'don_vi', 'da_duyet'],
  DonHang: ['Mã đơn', 'Ngày đặt', 'Giờ đặt', 'Kênh', 'Khách', 'SĐT', 'Cách nhận', 'Địa chỉ', 'Ngày nhận', 'Giờ nhận', 'Món', 'Tiền lẩu', 'Phí ship', 'Trạng thái', 'Ngày thu', 'Cách thu', 'Ghi chú', 'DỮ LIỆU MÁY (không sửa)'],
  ThuChi: ['Mã', 'Ngày', 'Nhóm', 'Số tiền', 'Nội dung', 'Trả bằng', 'Người ghi', 'Đã xóa', 'DỮ LIỆU MÁY (không sửa)'],
  TaiKhoan: ['tai_khoan', 'ten', 'quyen', 'muoi', 'bam', 'dang_dung'],
  NhatKy: ['Lúc', 'Mã yêu cầu', 'API', 'Việc', 'Mã đơn/khoản', 'Người', 'Phiên bản', 'DỮ LIỆU SAU KHI GHI'],
  NhatKyLoi: ['Mã lỗi', 'Lúc', 'Việc', 'Nội dung']
};
var SO = { DonHang: { khoa: 'ma', dong: dongDon_ }, ThuChi: { khoa: 'id', dong: dongChi_ } };
var TIEN_TO = ''; // chỉ khác rỗng khi thử tải: mọi lần ghi rơi vào sheet THU_*, không chạm sổ thật

function nho_() { return CacheService.getScriptCache(); }
function luc_() { return Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm:ss'); }
var DANG_KHOA = false; // 1 lượt chạy gọi lồng nhau thì chỉ khóa 1 lần
function khoa_(viec, choMs) {
  if (DANG_KHOA) return viec();
  var k = LockService.getScriptLock();
  if (!k.tryLock(choMs || 25000)) { var e = loi_('Quán đang có nhiều đơn cùng lúc. Mời bấm gửi lại, đơn không bị ghi trùng.'); e.thu_lai = true; throw e; }
  DANG_KHOA = true; // không gọi SpreadsheetApp ở đây: người chỉ vào lấy kết quả thì không được mở bảng tính
  try { return viec(); } finally { DANG_KHOA = false; k.releaseLock(); }
}

// Chờ khóa HOẶC chờ kết quả do lượt khác làm hộ, cái nào tới trước thì dùng. co() trả null nếu chưa có.
function choHoac_(co, viec) {
  var x = co(); if (x) return x;
  if (DANG_KHOA) return viec();
  var het = Date.now() + 25000, k = LockService.getScriptLock();
  while (Date.now() < het) {
    if (k.tryLock(50)) { DANG_KHOA = true; try { return co() || viec(); } finally { DANG_KHOA = false; k.releaseLock(); } }
    Utilities.sleep(250 + Math.floor(Math.random() * 350));
    x = co(); if (x) return x;
  }
  var e = loi_('Quán đang có nhiều đơn cùng lúc. Mời bấm gửi lại, đơn không bị ghi trùng.'); e.thu_lai = true; throw e;
}

// ----- đọc -----
var SHEET = {};
function sheet_(ten) {
  if (SHEET[ten]) return SHEET[ten];
  var ss = SpreadsheetApp.getActiveSpreadsheet(), rieng = ten !== 'Noi' && ten !== 'DinhLuong' && ten !== 'TaiKhoan', t = (rieng ? TIEN_TO : '') + ten, s = ss.getSheetByName(t);
  if (s) return SHEET[ten] = s;
  if (!TIEN_TO && ten !== 'NhatKy' && ten !== 'NhatKyLoi') throw new Error('Thiếu sheet ' + t + ', cần chạy caiDat');
  if (!DANG_KHOA) return khoa_(function () { return sheet_(ten); }); // 2 lượt cùng tạo thì lượt sau thấy sheet của lượt trước
  s = ss.insertSheet(t); s.getRange(1, 1, 1, BANG[ten].length).setValues([BANG[ten]]).setFontWeight('bold'); s.setFrozenRows(1);
  s.protect().setDescription('Máy ghi, không sửa tay').setWarningOnly(true); SpreadsheetApp.flush();
  return s;
}
function dong_(ten) { var v = sheet_(ten).getDataRange().getValues(); v.shift(); return v.filter(function (r) { return r[0] !== ''; }); }
function duoi_(ten, n) { var s = sheet_(ten), c = s.getLastRow(), d = Math.max(2, c - n + 1); return c < 2 ? [] : s.getRange(d, 1, c - d + 1, BANG[ten].length).getValues().filter(function (r) { return r[0] !== ''; }); }
function dung_(v) { return v === true || String(v).toUpperCase() === 'TRUE'; }
function so_(v) { return v === '' || v == null || isNaN(Number(v)) ? null : Number(v); }
function may_(ten, r) {
  var o; try { o = JSON.parse(r[BANG[ten].length - 1]); } catch (e) { o = null; }
  if (!o || String(o[SO[ten].khoa]) !== String(r[0])) throw new Error('Sheet ' + ten + ', dòng mã ' + r[0] + ': cột DỮ LIỆU MÁY bị sửa hoặc trống');
  return o;
}
function viTri_(ten) { // mã → số dòng; -1 nếu trùng mã
  var s = sheet_(ten), v = {}, c = s.getLastRow();
  if (c > 1) s.getRange(2, 1, c - 1, 1).getValues().forEach(function (r, i) { var m = String(r[0]); if (m) v[m] = Object.prototype.hasOwnProperty.call(v, m) ? -1 : i + 2; });
  return v;
}
// Đệm theo phiên bản dữ liệu, chia khúc vì mỗi ô đệm tối đa 100KB. Mất đệm chỉ chậm hơn, không sai.
function phienBan_() { var n = nho_(), v = n.get(TIEN_TO + 'ver'); if (!v) { v = Utilities.getUuid(); n.put(TIEN_TO + 'ver', v, 21600); } return v; }
function doiPhienBan_() { nho_().put(TIEN_TO + 'ver', Utilities.getUuid(), 21600); }
function qua_(khoa, giay, lay, docThang) {
  var n = nho_(), k = TIEN_TO + khoa, co = function () { return layDem_(n, k); };
  var doc = function () { // đệm trống: 1 lượt đọc Sheet, các lượt khác lấy từ đệm
    var o = lay(), s = JSON.stringify(o), KHUC = 30000, so = Math.ceil(s.length / KHUC), i;
    if (so <= 40) { var m = {}; for (i = 0; i < so; i++) m[k + ':' + i] = s.substr(i * KHUC, KHUC); try { n.putAll(m, giay); n.put(k, String(so), giay); } catch (e) { /* không đệm được thì thôi */ } }
    return { o: o };
  };
  return (docThang ? co() || doc() : choHoac_(co, doc)).o;
}
function layDem_(n, k) {
  var dau = n.get(k);
  if (dau) { var ks = [], i; for (i = 0; i < Number(dau); i++) ks.push(k + ':' + i); var g = n.getAll(ks); if (ks.every(function (x) { return g[x] != null; })) { try { return { o: JSON.parse(ks.map(function (x) { return g[x]; }).join('')) }; } catch (e) { /* đọc lại từ Sheet */ } } }
  return null;
}
function noi_() { return qua_('noi', 60, function () { return dong_('Noi').map(function (r) { return { ma_noi: String(r[0]), ten: String(r[1]), gia_ban: Number(r[2]), gia_von: so_(r[3]), dang_ban: dung_(r[4]), thanh_phan: String(r[5]).split(',').map(function (x) { return x.trim(); }).filter(String), da_duyet: dung_(r[6]) }; }); }); }
function dinhLuong_() { return dong_('DinhLuong').map(function (r) { return { ma_noi: String(r[0]), ten: String(r[1]), luong: so_(r[2]), don_vi: String(r[3]), da_duyet: dung_(r[4]) }; }); }
// Đọc thẳng, không xếp hàng cùng khách: phiên bản chỉ đổi SAU khi ghi xong nên không bao giờ thấy cũ hơn ver.
function tatCaDon_(ver) { return qua_('don' + ver, 600, function () { return dong_('DonHang').map(function (r) { return may_('DonHang', r); }); }, true); }
function tatCaChi_() { return dong_('ThuChi').map(function (r) { return may_('ThuChi', r); }); }

// ----- ghi (chỉ gọi trong khoa_) -----
function themDong_(ten, ds) { themNhieu_([[ten, ds]]); }
// Thêm dòng vào nhiều sheet trong 1 lần đẩy (nhật ký đứng trước), xong đọc lại đối chiếu. kem(): lệnh ghi đi cùng lần đẩy đó.
function themNhieu_(cap, kem) {
  var viec = cap.filter(function (c) { return c[1].length; }).map(function (c) {
    var ds = c[1], s = sheet_(c[0]), h = s.getLastRow() + 1, thieu = h + ds.length - 1 - s.getMaxRows();
    if (thieu > 0) s.insertRowsAfter(s.getMaxRows(), thieu + 500);
    var o = s.getRange(h, 1, ds.length, ds[0].length);
    if (o.getValues().some(function (d) { return d.some(function (x) { return x !== ''; }); })) throw new Error('Sheet ' + s.getName() + ' dòng ' + h + ' không trống, dừng để không ghi đè');
    return { s: s, h: h, ds: ds, o: o };
  });
  viec.forEach(function (v) {
    v.o.setNumberFormats(v.ds.map(function (d) { return d.map(function (x) { return typeof x === 'number' ? '#,##0' : '@'; }); })); // '@' = chữ, chặn công thức
    v.o.setValues(v.ds);
  });
  if (kem) kem();
  SpreadsheetApp.flush();
  viec.forEach(function (v) { v.s.getRange(v.h, 1, v.ds.length, 1).getValues().forEach(function (x, i) { if (String(x[0]) !== String(v.ds[i][0])) throw new Error('Sheet ' + v.s.getName() + ' ghi xong đọc lại không khớp ở dòng ' + (v.h + i)); }); });
}
function dongNhatKy_(api, viec, req, o, khoa, ai) { return [luc_(), String(req || ''), api, viec, String(o[khoa]), ai, Number(o.phien_ban || 0), JSON.stringify(o)]; }
// sua(o) nhận bản ghi hiện tại, sửa tại chỗ, ném lỗi nếu không được phép. Không đổi gì thì không ghi.
function suaDong_(ten, ma, viec, req, ai, sua) {
  return khoa_(function () {
    var hang = viTri_(ten)[ma], s = sheet_(ten);
    if (!hang) throw loi_('Không tìm thấy ' + String(ma).slice(0, 40) + '. Mời tải lại.');
    if (hang < 0) throw new Error('Sheet ' + ten + ' có 2 dòng cùng mã ' + ma);
    var o = may_(ten, s.getRange(hang, 1, 1, BANG[ten].length).getValues()[0]), truoc = JSON.stringify(o), kq = sua(o);
    if (JSON.stringify(o) === truoc) return kq;
    var d = SO[ten].dong(o);
    themNhieu_([['NhatKy', [dongNhatKy_('nội bộ', viec, req, o, SO[ten].khoa, ai)]]], function () { s.getRange(hang, 1, 1, d.length).setValues([d]); });
    if (JSON.stringify(may_(ten, s.getRange(hang, 1, 1, d.length).getValues()[0])) !== JSON.stringify(o)) throw new Error('Sheet ' + ten + ' ghi xong đọc lại không khớp, mã ' + ma);
    doiPhienBan_(); return kq;
  });
}
// Yêu cầu đã ghi nhật ký: mã yêu cầu → {mã đơn/khoản, dòng nhật ký}. Dùng để chống trùng và khôi phục khi sập giữa 2 lần ghi.
function daGhi_(viec) {
  var s = sheet_('NhatKy'), c = s.getLastRow(), d = Math.max(2, c - 599), m = {};
  if (c > 1) s.getRange(d, 2, c - d + 1, 4).getValues().forEach(function (r, i) { if (r[2] === viec && r[0] !== '') m['r' + r[0]] = { ma: String(r[3]), hang: d + i }; });
  return m;
}
function banNhatKy_(x) { return JSON.parse(sheet_('NhatKy').getRange(x.hang, 1, 1, BANG.NhatKy.length).getValues()[0][7]); }

function tenTT_(ma) { return LauBoCore.TRANG_THAI.filter(function (t) { return t.ma === ma; })[0].ten; }
function cach_(c) { return c === 'chuyen_khoan' ? 'Chuyển khoản' : 'Tiền mặt'; }
function dongDon_(d) {
  return [d.ma, d.ngay_dat, d.gio_dat, d.kenh, d.ten, d.sdt, d.hinh_thuc === 'lay' ? 'Tự lấy' : 'Giao', d.dia_chi, d.ngay_nhan, d.gio_nhan,
    d.mon.map(function (m) { return m.so_luong + ' x ' + m.ten; }).join(', '), d.mon.reduce(function (t, m) { return t + m.so_luong * m.gia_ban; }, 0), d.phi_ship,
    tenTT_(d.trang_thai), d.thu ? d.thu.ngay : '', d.thu ? cach_(d.thu.cach) : '', d.ghi_chu, JSON.stringify(d)];
}
function dongChi_(c) { return [c.id, c.ngay, c.nhom, c.so_tien, c.noi_dung, cach_(c.cach), c.ai, c.da_xoa ? 'Đã xóa' : '', JSON.stringify(c)]; }

// Google nghẽn tạm thời: chưa ghi gì hoặc ghi dở đều gửi lại được an toàn (nhật ký chặn trùng).
function nghen_(er) { return /đồng thời|simultaneous|too many|quá nhiều|timed out|hết thời gian|unavailable|không khả dụng|try again|thử lại sau|internal error|lỗi nội bộ|Service error|Lỗi dịch vụ/i.test(String(er && er.message || er)); }

// Lỗi nội bộ: người dùng chỉ thấy mã lỗi, chi tiết nằm ở sheet NhatKyLoi (giữ khoảng 500 dòng).
function ghiLoi_(viec, er) {
  var ma = 'L' + Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'ddHHmmss') + Math.floor(Math.random() * 90 + 10), nd = String(er && er.stack || er).slice(0, 1500);
  console.error(ma + ' ' + viec + ' ' + nd);
  try { khoa_(function () { var s = sheet_('NhatKyLoi'); if (s.getLastRow() > 500) s.deleteRows(2, 100); themDong_('NhatKyLoi', [[ma, luc_(), String(viec).slice(0, 40), nd]]); }, 5000); } catch (e) { console.error('Không ghi được NhatKyLoi: ' + e); }
  return ma;
}

// Đối chiếu sổ chính với nhật ký: phát hiện mất dòng, trùng mã, bị sửa tay. Chỉ đọc.
function doiChieu_() {
  var kq = { don: 0, chi: 0, nhat_ky: 0, loi: [] }, cuoi = {};
  dong_('NhatKy').forEach(function (r) { kq.nhat_ky++; if (r[4] !== '' && r[7] !== '') cuoi['m' + r[4]] = String(r[7]); });
  ['DonHang', 'ThuChi'].forEach(function (ten) {
    var co = {};
    dong_(ten).forEach(function (r) {
      var ma = String(r[0]), o; kq[ten === 'DonHang' ? 'don' : 'chi']++;
      if (co['m' + ma]) kq.loi.push(ma + ': trùng mã'); co['m' + ma] = 1;
      try { o = may_(ten, r); } catch (e) { return kq.loi.push(ma + ': cột dữ liệu máy hỏng'); }
      var d = SO[ten].dong(o); if (d.some(function (v, i) { return String(v) !== String(r[i]); })) kq.loi.push(ma + ': ô hiển thị bị sửa tay');
      if (cuoi['m' + ma] && cuoi['m' + ma] !== JSON.stringify(o)) kq.loi.push(ma + ': khác bản cuối trong nhật ký');
    });
    Object.keys(cuoi).forEach(function (k) { if (!co[k] && (JSON.parse(cuoi[k]).mon ? 'DonHang' : 'ThuChi') === ten) kq.loi.push(k.slice(1) + ': có trong nhật ký, mất ở sheet ' + ten); });
  });
  return kq;
}
