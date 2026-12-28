/* Nơi DUY NHẤT ghi Sheet. Luật:
   1. Ghi NhatKy TRƯỚC, sổ chính SAU. NhatKy chỉ thêm, không bao giờ sửa → luôn dựng lại được sổ chính.
   2. Thêm: dòng đích phải đang trống. Sửa: tìm theo mã, không theo vị trí. Ghi xong đọc lại để đối chiếu.
   3. Mọi thao tác ghi nằm trong khoa_(). */
var BANG = {
  Noi: ['ma_noi', 'ten', 'gia_ban', 'gia_von', 'dang_ban', 'thanh_phan', 'da_duyet'],
  DinhLuong: ['ma_noi', 'ten', 'luong', 'don_vi', 'da_duyet'],
  GoiThem: ['ma', 'ten', 'luong', 'don_vi', 'gia_ban', 'gia_von', 'dang_ban', 'phien_ban', 'cho_set'],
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
  var ss = SpreadsheetApp.getActiveSpreadsheet(), rieng = ['Noi', 'DinhLuong', 'GoiThem', 'TaiKhoan'].indexOf(ten) < 0, t = (rieng ? TIEN_TO : '') + ten, s = ss.getSheetByName(t);
  if (s) return SHEET[ten] = s;
  if (!TIEN_TO && ['NhatKy', 'NhatKyLoi', 'GoiThem'].indexOf(ten) < 0) throw new Error('Thiếu sheet ' + t + ', cần chạy caiDat');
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
// Menu, định lượng, đồ gọi thêm: đọc chung 1 lần, đệm 60 giây; lưu cấu hình thì bỏ đệm ngay.
function thucDon_() { return qua_('thucdon', 60, docThucDon_); }
function docThucDon_() { return { noi: docNoi_(), dinh_luong: dinhLuong_(), goi_them: goiThem_() }; }
function db_(don, chi) { var t = thucDon_(); return { noi: t.noi, dinh_luong: t.dinh_luong, goi_them: t.goi_them, don: don || [], chi: chi || [] }; }
function docNoi_() { return dong_('Noi').map(function (r) { return { ma_noi: String(r[0]), ten: String(r[1]), gia_ban: Number(r[2]), gia_von: so_(r[3]), dang_ban: dung_(r[4]), thanh_phan: String(r[5]).split(',').map(function (x) { return x.trim(); }).filter(String), da_duyet: dung_(r[6]) }; }); }
function dinhLuong_() { return dong_('DinhLuong').map(function (r) { return { ma_noi: String(r[0]), ten: String(r[1]), luong: so_(r[2]), don_vi: String(r[3]), da_duyet: dung_(r[4]) }; }); }
function goiThem_() { return dong_('GoiThem').map(function (r) { return { ma: String(r[0]), ten: String(r[1]), luong: so_(r[2]), don_vi: String(r[3]), gia_ban: Number(r[4]), gia_von: so_(r[5]), dang_ban: dung_(r[6]), set: String(r[8] || '').split(',').filter(String), phien_ban: Number(r[7]) || 0 }; }); }
// Đọc thẳng, không xếp hàng cùng khách: phiên bản chỉ đổi SAU khi ghi xong nên không bao giờ thấy cũ hơn ver.
function docDon_() { return dong_('DonHang').map(function (r) { return may_('DonHang', r); }); }
function tatCaDon_(ver) { return qua_('don' + ver, 600, docDon_, true); }
function tatCaChi_() { return dong_('ThuChi').map(function (r) { return may_('ThuChi', r); }); }

// ----- ghi (chỉ gọi trong khoa_) -----
function dang_(d) { return d.map(function (x) { return typeof x !== 'number' ? '@' : x % 1 ? '0.##' : '#,##0'; }); } // '@' = chữ, chặn công thức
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
    v.o.setNumberFormats(v.ds.map(dang_));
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
// Cấu hình của chủ quán: sửa ô định lượng, thêm/sửa đồ gọi thêm. Core sửa trên bản đọc được, ở đây chỉ ghi dòng khác đi.
var O_CAU_HINH = {
  DinhLuong: { khoa: 'dinh_luong', o: function (x) { return [[3, x.luong == null ? '' : x.luong], [5, x.da_duyet]]; } },
  GoiThem: { khoa: 'goi_them', o: function (x) { return dongGoiThem_(x).map(function (v, i) { return [i + 1, v]; }); } }
};
function dongGoiThem_(x) { return [x.ma, x.ten, x.luong, x.don_vi, x.gia_ban, x.gia_von == null ? '' : x.gia_von, x.dang_ban, x.phien_ban, x.set.join(',')]; }
function luuCauHinh_(viec, ten) {
  return function (p, nguoi) {
    return khoa_(function () {
      var t = docThucDon_(), k = O_CAU_HINH[ten].khoa, truoc = JSON.parse(JSON.stringify(t[k]));
      var kq = LauBoCore.xuLy(viec, p, { db: t, now: Date.now(), nguoi: nguoi });
      var sua = [], them = t[k].slice(truoc.length); truoc.forEach(function (x, i) { if (JSON.stringify(x) !== JSON.stringify(t[k][i])) sua.push(i); });
      if (!sua.length && !them.length) return kq;
      var s = sheet_(ten), hang = [], c = s.getLastRow(), cot = BANG[ten].length, dau = s.getRange(1, cot, 1, 1);
      if (dau.getValues()[0][0] === '') dau.setValues([[BANG[ten][cot - 1]]]); // sheet tạo từ bản trước còn thiếu cột cuối
      if (c > 1) s.getRange(2, 1, c - 1, 1).getValues().forEach(function (r, i) { if (r[0] !== '') hang.push(i + 2); });
      if (hang.length !== truoc.length) throw new Error('Sheet ' + ten + ' vừa bị sửa tay trong lúc lưu');
      var doi = sua.map(function (i) { return t[k][i]; }).concat(them);
      themNhieu_([['NhatKy', [dongNhatKy_('nội bộ', viec, p.req_id, { loai: 'cau_hinh', ma: ten, truoc: sua.map(function (i) { return truoc[i]; }), sau: doi }, 'ma', nguoi.ten)]], [ten, them.map(dongGoiThem_)]], function () {
        sua.forEach(function (i) { O_CAU_HINH[ten].o(t[k][i]).forEach(function (o) { s.getRange(hang[i], o[0], 1, 1).setNumberFormats([dang_([o[1]])]).setValues([[o[1]]]); }); });
      });
      nho_().remove(TIEN_TO + 'thucdon');
      if (JSON.stringify(docThucDon_()[k]) !== JSON.stringify(t[k])) throw new Error('Sheet ' + ten + ' ghi xong đọc lại không khớp');
      return kq;
    });
  };
}
// Thêm hoặc sửa 1 tài khoản. sua(dòng cũ hoặc null) trả dòng mới. Nhật ký chỉ ghi việc, không ghi mật khẩu hay mã băm.
function ghiTaiKhoan_(viec, req, ai, tk, sua) {
  return khoa_(function () {
    var s = sheet_('TaiKhoan'), v = s.getDataRange().getValues(), h = 0;
    for (var i = 1; i < v.length; i++) if (String(v[i][0]).toLowerCase() === tk) { h = i + 1; break; }
    var r = sua(h ? v[h - 1].slice(0, 6) : null), nk = [luc_(), String(req || '').slice(0, 60), 'nội bộ', viec + ' ' + tk, '', ai, 0, ''];
    if (h) themNhieu_([['NhatKy', [nk]]], function () { s.getRange(h, 1, 1, 6).setNumberFormats([dang_(r)]).setValues([r]); });
    else themNhieu_([['NhatKy', [nk]], ['TaiKhoan', [r]]]);
    nho_().remove(TIEN_TO + 'taikhoan'); return r;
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
function cach_(c) { return c === 'chuyen_khoan' ? 'Chuyển khoản' : c === 'chua_ro' ? 'Chưa rõ' : 'Tiền mặt'; }
function mon_(d) { return d.mon.map(function (m) { return m.so_luong + ' x ' + m.ten; }).concat((d.them || []).map(function (m) { return 'thêm ' + m.so_luong + ' x ' + LauBoCore.tenThem(m); })).join(', '); }
function dongDon_(d) {
  return [d.ma, d.ngay_dat, d.gio_dat, d.kenh, d.ten, d.sdt, d.hinh_thuc === 'lay' ? 'Tự lấy' : 'Giao', d.dia_chi, d.ngay_nhan, d.gio_nhan,
    mon_(d), LauBoCore.tienHang(d), d.phi_ship,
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
  dong_('NhatKy').forEach(function (r) { kq.nhat_ky++; if (r[4] !== '' && r[7] !== '' && String(r[7]).indexOf('{"loai":"cau_hinh"') !== 0) cuoi['m' + r[4]] = String(r[7]); });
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
