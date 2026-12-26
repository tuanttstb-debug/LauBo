/* MÁY CHỦ LẨU BÒ — Apps Script gắn với Google Sheet của quán.
   Nghiệp vụ và phân quyền: Core.js (bản sao của assets/js/core.js, chép bằng test/dong-bo.mjs). File này chỉ lo đăng nhập, khóa ghi, đọc/ghi Sheet, Telegram. */
var BANG = {
  Noi: ['ma_noi', 'ten', 'gia_ban', 'gia_von', 'dang_ban', 'thanh_phan', 'da_duyet'],
  DinhLuong: ['ma_noi', 'ten', 'luong', 'don_vi', 'da_duyet'],
  DonHang: ['Mã đơn', 'Ngày đặt', 'Giờ đặt', 'Kênh', 'Khách', 'SĐT', 'Cách nhận', 'Địa chỉ', 'Ngày nhận', 'Giờ nhận', 'Món', 'Tiền lẩu', 'Phí ship', 'Trạng thái', 'Ngày thu', 'Cách thu', 'Ghi chú', 'DỮ LIỆU MÁY (không sửa)'],
  ThuChi: ['Mã', 'Ngày', 'Nhóm', 'Số tiền', 'Nội dung', 'Trả bằng', 'Người ghi', 'Đã xóa', 'DỮ LIỆU MÁY (không sửa)'],
  TaiKhoan: ['tai_khoan', 'ten', 'quyen', 'muoi', 'bam', 'dang_dung']
};
var CHI_DOC = { 'menu': 1, 'don-ds': 1, 'phieu-can': 1, 'so-ngay': 1, 'tong-quan': 1 };
var HAN_PHIEN = 7 * 86400000, SAI_TOI_DA = 5;

function doGet() { return tra_({ ok: true, ten: 'Lau Bo API' }); }
function doPost(e) {
  var b;
  try { b = JSON.parse(e.postData.contents); } catch (x) { return tra_({ ok: false, loi: 'Yêu cầu không hợp lệ.' }); }
  try {
    if (b.action === 'dang-nhap') return tra_({ ok: true, data: dangNhap_(b.payload || {}) });
    return tra_({ ok: true, data: chay_(String(b.action), b.payload || {}, b.token) });
  } catch (er) {
    if (er && er.nghiepVu) return tra_({ ok: false, loi: er.message, truong: er.truong });
    return tra_({ ok: false, loi: 'Chưa lưu được, mã lỗi ' + ghiLoi_(b && b.action, er) + '. Mời thử lại, vẫn lỗi thì báo người quản trị.' });
  }
}
function tra_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function loi_(m, t) { var e = new Error(m); e.nghiepVu = true; e.truong = t || null; return e; }

function chay_(action, payload, token) {
  var khach = action === 'menu' || action === 'dat-hang';
  var nguoi = khach ? null : nguoiTuToken_(token);
  if (CHI_DOC[action]) return LauBoCore.xuLy(action, payload, { db: docDb_(), now: Date.now(), nguoi: nguoi });
  var khoa = LockService.getScriptLock(), kq, donMoi;
  if (!khoa.tryLock(20000)) throw loi_('Quán đang có nhiều đơn cùng lúc. Mời bấm gửi lại.');
  try {
    var db = docDb_(), truoc = chup_(db), soDon = db.don.length;
    kq = LauBoCore.xuLy(action, payload, { db: db, now: Date.now(), nguoi: nguoi });
    ghiDb_(db, truoc);
    SpreadsheetApp.flush();
    if (action === 'dat-hang' && db.don.length > soDon) donMoi = db.don[db.don.length - 1];
  } finally { khoa.releaseLock(); }
  if (donMoi) baoTelegram_(donMoi); // ngoài khóa; lỗi Telegram không làm hỏng đơn
  return kq;
}

// ===== SHEET =====
function sheet_(ten) { var s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ten); if (!s) throw new Error('Thiếu sheet ' + ten + ', cần chạy caiDat'); return s; }
function dong_(ten) { var v = sheet_(ten).getDataRange().getValues(); v.shift(); return v.filter(function (r) { return r[0] !== ''; }); }
function dung_(v) { return v === true || String(v).toUpperCase() === 'TRUE'; }
function so_(v) { return v === '' || v == null || isNaN(Number(v)) ? null : Number(v); }
function docDb_() {
  return {
    noi: dong_('Noi').map(function (r) { return { ma_noi: String(r[0]), ten: String(r[1]), gia_ban: Number(r[2]), gia_von: so_(r[3]), dang_ban: dung_(r[4]), thanh_phan: String(r[5]).split(',').map(function (x) { return x.trim(); }).filter(String), da_duyet: dung_(r[6]) }; }),
    dinh_luong: dong_('DinhLuong').map(function (r) { return { ma_noi: String(r[0]), ten: String(r[1]), luong: so_(r[2]), don_vi: String(r[3]), da_duyet: dung_(r[4]) }; }),
    don: dong_('DonHang').map(function (r) { return may_('DonHang', r); }),
    chi: dong_('ThuChi').map(function (r) { return may_('ThuChi', r); })
  };
}
function may_(ten, r) { try { return JSON.parse(r[BANG[ten].length - 1]); } catch (e) { throw new Error('Sheet ' + ten + ', dòng mã ' + r[0] + ': cột DỮ LIỆU MÁY bị sửa hoặc trống'); } }
function chup_(db) { return { don: db.don.map(function (d) { return JSON.stringify(d); }), chi: db.chi.map(function (c) { return JSON.stringify(c); }) }; }
function ghiDb_(db, truoc) { ghiBang_('DonHang', db.don, truoc.don, dongDon_); ghiBang_('ThuChi', db.chi, truoc.chi, dongChi_); }
// Chỉ ghi dòng đổi hoặc mới. Tìm dòng theo MÃ ở cột A, nên sắp xếp, xóa dòng hay để dòng trống đều không ghi nhầm đơn khác.
function ghiBang_(ten, ds, cu, thanhDong) {
  var s = null, viTri = {}, cuoi = 0;
  ds.forEach(function (o, i) {
    if (cu[i] === JSON.stringify(o)) return;
    var d = thanhDong(o), ma = String(d[0]);
    if (!s) {
      s = sheet_(ten); cuoi = s.getLastRow();
      s.getRange(1, 1, cuoi, 1).getValues().forEach(function (r, k) { if (r[0] !== '') viTri['m' + r[0]] = viTri['m' + r[0]] ? -1 : k + 1; });
    }
    var hang = viTri['m' + ma];
    if (hang === -1) throw new Error('Sheet ' + ten + ' có 2 dòng cùng mã ' + ma);
    if (i < cu.length) { if (!hang) throw new Error('Sheet ' + ten + ' không còn dòng mã ' + ma); }
    else {
      if (hang) throw new Error('Sheet ' + ten + ' đã có mã ' + ma);
      hang = ++cuoi; viTri['m' + ma] = hang;
      if (hang > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), 200);
      s.getRange(hang, 1, 1, d.length).setNumberFormats([d.map(function (v) { return typeof v === 'number' ? '#,##0' : '@'; })]); // '@' = chữ, chặn khách nhập công thức
    }
    s.getRange(hang, 1, 1, d.length).setValues([d]);
  });
}
// Lỗi nội bộ ghi vào sheet NhatKyLoi (tối đa 200 dòng) để tra; người dùng chỉ thấy mã lỗi.
function ghiLoi_(viec, er) {
  var ma = 'L' + Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'ddHHmmss');
  console.error(ma + ' ' + viec + ' ' + (er && er.stack || er));
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet(), s = ss.getSheetByName('NhatKyLoi');
    if (!s) { s = ss.insertSheet('NhatKyLoi'); s.getRange(1, 1, 1, 4).setValues([['Mã lỗi', 'Lúc', 'Việc', 'Nội dung']]); }
    if (s.getLastRow() > 200) s.deleteRows(2, 50);
    s.getRange(s.getLastRow() + 1, 1, 1, 4).setNumberFormats([['@', '@', '@', '@']]).setValues([[ma, Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm:ss'), String(viec).slice(0, 40), String(er && er.stack || er).slice(0, 1500)]]);
  } catch (e2) { console.error('Không ghi được NhatKyLoi: ' + e2); }
  return ma;
}
function tenTT_(ma) { return LauBoCore.TRANG_THAI.filter(function (t) { return t.ma === ma; })[0].ten; }
function cach_(c) { return c === 'chuyen_khoan' ? 'Chuyển khoản' : 'Tiền mặt'; }
function dongDon_(d) {
  return [d.ma, d.ngay_dat, d.gio_dat, d.kenh, d.ten, d.sdt, d.hinh_thuc === 'lay' ? 'Tự lấy' : 'Giao', d.dia_chi, d.ngay_nhan, d.gio_nhan,
    d.mon.map(function (m) { return m.so_luong + ' x ' + m.ten; }).join(', '), d.mon.reduce(function (t, m) { return t + m.so_luong * m.gia_ban; }, 0), d.phi_ship,
    tenTT_(d.trang_thai), d.thu ? d.thu.ngay : '', d.thu ? cach_(d.thu.cach) : '', d.ghi_chu, JSON.stringify(d)];
}
function dongChi_(c) { return [c.id, c.ngay, c.nhom, c.so_tien, c.noi_dung, cach_(c.cach), c.ai, c.da_xoa ? 'Đã xóa' : '', JSON.stringify(c)]; }

// ===== ĐĂNG NHẬP =====
function hex_(b) { return b.map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join(''); }
function biMat_() { var s = PropertiesService.getScriptProperties().getProperty('BI_MAT'); if (!s) throw new Error('Chưa chạy caiDat'); return s; }
function hmac_(s) { return hex_(Utilities.computeHmacSha256Signature(s, biMat_(), Utilities.Charset.UTF_8)); }
function bam_(mk, muoi) { var h = muoi + ':' + mk; for (var i = 0; i < 300; i++) h = hmac_(muoi + h); return h; }
function bang_(a, b) { a = String(a); b = String(b); if (a.length !== b.length) return false; var k = 0; for (var i = 0; i < a.length; i++) k |= a.charCodeAt(i) ^ b.charCodeAt(i); return k === 0; }
function taiKhoan_(tk) { return dong_('TaiKhoan').filter(function (r) { return String(r[0]).toLowerCase() === tk && dung_(r[5]); })[0] || null; }
function dangNhap_(p) {
  var tk = String(p.tk || '').trim().toLowerCase().slice(0, 40), nho = CacheService.getScriptCache(), kh = 'sai:' + tk, sai = Number(nho.get(kh) || 0);
  if (sai >= SAI_TOI_DA) throw loi_('Sai mật khẩu quá ' + SAI_TOI_DA + ' lần. Mời thử lại sau 10 phút.');
  var r = taiKhoan_(tk);
  if (!r || !bang_(bam_(String(p.mk || '').slice(0, 100), String(r[3])), r[4])) { nho.put(kh, String(sai + 1), 600); throw loi_('Sai tài khoản hoặc mật khẩu.'); }
  nho.remove(kh);
  var than = Utilities.base64EncodeWebSafe(JSON.stringify({ u: tk, het: Date.now() + HAN_PHIEN, v: String(r[4]).slice(0, 12) }), Utilities.Charset.UTF_8);
  return { token: than + '.' + hmac_('phien:' + than), ten: String(r[1]), quyen: r[2] === 'chu' ? 'chu' : 'nhanvien' };
}
// Đổi mật khẩu hoặc tắt tài khoản trong Sheet là mọi phiên cũ hết hiệu lực. Quyền luôn đọc lại từ Sheet.
function nguoiTuToken_(token) {
  var p = String(token || '').split('.');
  if (p.length !== 2 || !bang_(hmac_('phien:' + p[0]), p[1])) return null;
  var d = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(p[0])).getDataAsString());
  if (!(d.het > Date.now())) return null;
  var r = taiKhoan_(d.u);
  return r && String(r[4]).slice(0, 12) === d.v ? { ten: String(r[1]), quyen: r[2] === 'chu' ? 'chu' : 'nhanvien' } : null;
}

// ===== TELEGRAM ===== (Script Properties: TELEGRAM_TOKEN, TELEGRAM_CHAT; thiếu thì bỏ qua)
function baoTelegram_(d) {
  try {
    var p = PropertiesService.getScriptProperties(), t = p.getProperty('TELEGRAM_TOKEN'), c = p.getProperty('TELEGRAM_CHAT');
    if (!t || !c) return;
    // Không gửi tên, SĐT, địa chỉ khách ra Telegram; mở app để xem.
    var tin = 'Đơn mới ' + d.ma + '\n' + d.mon.map(function (m) { return m.so_luong + ' x ' + m.ten; }).join(', ') + '\nNhận ' + d.gio_nhan + ' ngày ' + d.ngay_nhan.split('-').reverse().join('/') + '\nMở app để gọi khách.';
    var r = UrlFetchApp.fetch('https://api.telegram.org/bot' + t + '/sendMessage', { method: 'post', payload: { chat_id: c, text: tin }, muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) console.error('Telegram trả ' + r.getResponseCode());
  } catch (e) { console.error('Không gửi được Telegram'); }
}

// ===== CÀI ĐẶT: chủ Sheet chạy 1 lần trong trình soạn thảo =====
// Chạy lại không mất dữ liệu: bảng đã có thì giữ nguyên. Mật khẩu chỉ hiện 1 lần ở Nhật ký thực thi.
function caiDat() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), pr = PropertiesService.getScriptProperties(), ra = [];
  if (!pr.getProperty('BI_MAT')) pr.setProperty('BI_MAT', Utilities.getUuid() + Utilities.getUuid());
  Object.keys(BANG).forEach(function (ten) {
    if (ss.getSheetByName(ten)) return;
    var s = ss.insertSheet(ten), h = BANG[ten];
    s.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight('bold'); s.setFrozenRows(1);
    var d = ten === 'Noi' ? SO_LIEU.noi : ten === 'DinhLuong' ? SO_LIEU.dinh_luong : [];
    if (d.length) s.getRange(2, 1, d.length, h.length).setValues(d);
    if (ten === 'TaiKhoan') [['chu', 'Chủ quán', 'chu'], ['nhanvien', 'Nhân viên', 'nhanvien']].forEach(function (t, i) {
      var mk = Utilities.getUuid().replace(/-/g, '').slice(0, 10), m = Utilities.getUuid();
      s.getRange(i + 2, 1, 1, 6).setValues([[t[0], t[1], t[2], m, bam_(mk, m), true]]); ra.push(t[0] + ' / ' + mk);
    });
    if (ten === 'DonHang' || ten === 'ThuChi' || ten === 'TaiKhoan') s.protect().setDescription('Máy ghi, không sửa tay').setWarningOnly(true);
  });
  Logger.log(ra.length ? 'MẬT KHẨU, chép lại ngay:\n' + ra.join('\n') : 'Đã cài đặt từ trước, không đổi gì.');
}
// Quên mật khẩu: chạy hàm này để cấp lại cho mọi tài khoản.
function capLaiMatKhau() {
  var s = sheet_('TaiKhoan'), v = s.getDataRange().getValues(), ra = [];
  for (var i = 1; i < v.length; i++) { var mk = Utilities.getUuid().replace(/-/g, '').slice(0, 10), m = Utilities.getUuid(); s.getRange(i + 1, 4, 1, 2).setValues([[m, bam_(mk, m)]]); ra.push(v[i][0] + ' / ' + mk); }
  Logger.log('MẬT KHẨU MỚI:\n' + ra.join('\n'));
}
