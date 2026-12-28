/* API NỘI BỘ — bắt buộc đăng nhập (kiểm ở doPost). Quyền chủ/nhân viên kiểm trong Core. */
function suaDon_(viec) {
  return function (p, nguoi) {
    var db = db_(); // đọc trước khi giữ khóa đơn
    return suaDong_('DonHang', String(p.ma), viec, p.req_id, nguoi.ten, function (d) { return LauBoCore.xuLy(viec, p, { db: { noi: db.noi, goi_them: db.goi_them, don: [d], chi: [] }, now: Date.now(), nguoi: nguoi }); });
  };
}
function doc_(viec, canChi) {
  return function (p, nguoi) { return LauBoCore.xuLy(viec, p, { db: db_(tatCaDon_(phienBan_()), canChi ? tatCaChi_() : []), now: Date.now(), nguoi: nguoi }); };
}
var API_NOI_BO = {
  // ver giống bản máy khách đang giữ → không đọc Sheet. Đơn cũ hơn 45 ngày, đã xong thì không tải.
  'don-ds': function (p, nguoi) {
    var ver = phienBan_(); if (p.ver && p.ver === ver) return { khong_doi: true };
    var moc = LauBoCore.congNgay(LauBoCore.gioVN(Date.now()).ngay, -45);
    var don = tatCaDon_(ver).filter(function (d) { return d.ngay_nhan >= moc || (d.trang_thai !== 'huy' && (d.trang_thai !== 'da_giao' || !d.thu)); });
    return { ver: ver, don: LauBoCore.xuLy('don-ds', {}, { db: { don: don }, now: Date.now(), nguoi: nguoi }).don };
  },
  // Lịch sử 1 đơn, lấy từ sheet NhatKy. Chỉ trả giờ, việc, người: dữ liệu máy trong nhật ký có giá vốn nên không gửi ra.
  'don-lich-su': function (p) {
    var ma = String(p.ma), s = sheet_('NhatKy'), c = s.getLastRow(), hang = [], ra = [];
    if (c > 1) s.getRange(2, 5, c - 1, 1).getValues().forEach(function (r, i) { if (String(r[0]) === ma) hang.push(i + 2); });
    var them = function (n, luc, ai) { ra.push({ luc: luc || Utilities.formatDate(new Date(n.luc), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm:ss'), viec: n.viec, ai: ai || n.ai }); };
    hang.forEach(function (h, i) {
      var r = s.getRange(h, 1, 1, BANG.NhatKy.length).getValues()[0], nk = JSON.parse(r[7]).nhat_ky;
      if (!i) nk.slice(0, -1).forEach(function (n) { them(n); }); // đơn có từ trước khi có sheet NhatKy
      them(nk[nk.length - 1], String(r[0]), String(r[5]));
    });
    if (!hang.length) { var v = viTri_('DonHang')[ma]; if (!(v > 0)) throw loi_('Không tìm thấy đơn ' + ma.slice(0, 40) + '.'); may_('DonHang', sheet_('DonHang').getRange(v, 1, 1, BANG.DonHang.length).getValues()[0]).nhat_ky.forEach(function (n) { them(n); }); }
    return { ma: ma, dong: ra.reverse() };
  },
  'don-tao': function (p, nguoi) {
    var r = khoa_(function () { return taoDon_([p], 'nội bộ', 'don-tao', nguoi).kq[0]; });
    if (r.loi) throw r.loi;
    return LauBoCore.xuLy('don-ds', {}, { db: { don: [r.don] }, now: Date.now(), nguoi: nguoi }).don[0];
  },
  'don-trang-thai': suaDon_('don-trang-thai'), 'don-ship': suaDon_('don-ship'), 'don-thu': suaDon_('don-thu'), 'don-them': suaDon_('don-them'),
  'thuc-don': function (p, nguoi) { return LauBoCore.xuLy('thuc-don', {}, { db: db_(), now: Date.now(), nguoi: nguoi }); },
  'dinh-luong-luu': luuCauHinh_('dinh-luong-luu', 'DinhLuong'), 'goi-them-luu': luuCauHinh_('goi-them-luu', 'GoiThem'), 'set-luu': luuCauHinh_('set-luu', 'GoiThem'),
  'phieu-can': doc_('phieu-can'), 'so-ngay': doc_('so-ngay', true), 'tong-quan': doc_('tong-quan', true),
  'chi-them': function (p, nguoi) {
    return khoa_(function () {
      var hang = viTri_('ThuChi'), id = String(p.req_id || ''), cu = daGhi_('Tạo khoản chi')['r' + id];
      if (hang[id]) return may_('ThuChi', sheet_('ThuChi').getRange(hang[id], 1, 1, BANG.ThuChi.length).getValues()[0]);
      var c = cu ? banNhatKy_(cu) : LauBoCore.xuLy('chi-them', p, { db: { chi: [] }, now: Date.now(), nguoi: nguoi });
      themNhieu_([['NhatKy', cu ? [] : [dongNhatKy_('nội bộ', 'Tạo khoản chi', id, c, 'id', nguoi.ten)]], ['ThuChi', [dongChi_(c)]]]); doiPhienBan_(); return c;
    });
  },
  'chi-xoa': function (p, nguoi) { return suaDong_('ThuChi', String(p.id), p.khoi_phuc ? 'Khôi phục khoản chi' : 'Xóa khoản chi', p.req_id, nguoi.ten, function (c) { return LauBoCore.xuLy('chi-xoa', p, { db: { chi: [c] }, now: Date.now(), nguoi: nguoi }); }); },
  'mk-doi': doiMatKhau_, 'tk-ds': dsTaiKhoan_, 'tk-them': themTaiKhoan_, 'tk-sua': suaTaiKhoan_,
  'doi-chieu': function (p, nguoi) { if (nguoi.quyen !== 'chu') throw loi_('Chỉ chủ quán dùng được phần này.', 'quyen'); return khoa_(doiChieu_); }
};
