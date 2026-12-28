/* API KHÁCH — công khai, không cần đăng nhập. Chỉ đọc menu và thêm đơn. */
var API_KHACH = {
  'menu': function () { return LauBoCore.xuLy('menu', {}, { db: db_(), now: Date.now(), nguoi: null }); },
  'dat-hang': function (p) { return datHang_(p); },
  // Sai quá 10 lần/10 phút với cùng 1 SĐT thì chặn dò mã. Đọc sổ qua đệm; đệm trống thì đọc trong khóa.
  'tra-don': function (p) {
    var n = nho_(), k = 'tra:' + String(p.sdt || '').replace(/\D/g, '').slice(-9), sai = Number(n.get(k) || 0), ver = phienBan_();
    if (sai >= 10) throw loi_('Tra sai nhiều lần. Mời thử lại sau 10 phút.', 'tra');
    try { return LauBoCore.xuLy('tra-don', p, { db: { don: qua_('don' + ver, 600, docDon_) }, now: Date.now(), nguoi: null }); }
    catch (e) { if (e.truong === 'tra') n.put(k, String(sai + 1), 600); throw e; }
  }
};
var SO_KHE = 400;

/* Gộp đơn: Google chỉ cho 30 lượt chạy cùng lúc. Ai cũng thả đơn vào khe đệm rồi xếp hàng lấy khóa;
   người có khóa ghi luôn mọi đơn đang nằm trong khe. Người sau thấy đơn mình đã xong thì trả lời ngay.
   Khe đệm chỉ để chạy nhanh: mất khe thì mỗi lượt tự ghi đơn của mình, nhật ký chặn trùng. */
function datHang_(p) {
  var n = nho_(), req = String(p.req_id || '').slice(0, 60), kXong = TIEN_TO + 'xong:' + req, x = req && n.get(kXong);
  if (x) return JSON.parse(x);
  try { LauBoCore.xuLy('dat-hang', p, { db: db_(), now: Date.now(), nguoi: null }); }
  catch (e) { // đơn đã ghi từ trước nhưng giờ nhận vừa trôi qua: vẫn trả lại mã cũ
    if (!e.truong || !/^(ngay_nhan|gio_nhan|mon)$/.test(e.truong) || !req) throw e;
    var cu = khoa_(function () { var c = daGhi_('Tạo đơn')['r' + req]; return c && viTri_('DonHang')[c.ma] ? banNhatKy_(c) : null; });
    if (cu) return gonDon_(cu); throw e;
  }
  var goi = JSON.stringify(p), tha = function () { n.put(TIEN_TO + 'khe' + Math.floor(Math.random() * SO_KHE), goi, 40); };
  tha();
  var baoTin = null, kq = choHoac_(function () { var y = n.get(kXong); if (y) return { don: JSON.parse(y) }; if (!DANG_KHOA) tha(); return null; }, function () { // thả lại mỗi vòng chờ, phòng khe bị đơn khác chiếm
    var ks = [], ds = [p], co = {}, i; co['r' + req] = 1;
    for (i = 0; i < SO_KHE; i++) ks.push(TIEN_TO + 'khe' + i);
    var khe = n.getAll(ks);
    Object.keys(khe).forEach(function (k) { var q = JSON.parse(khe[k]), r = 'r' + String(q.req_id).slice(0, 60); if (!co[r]) { co[r] = 1; ds.push(q); } });
    var ra = taoDon_(ds, 'khách', 'dat-hang', null), m = {};
    ds.forEach(function (q, j) { if (ra.kq[j].don) m[TIEN_TO + 'xong:' + String(q.req_id).slice(0, 60)] = JSON.stringify(gonDon_(ra.kq[j].don)); });
    if (Object.keys(m).length) n.putAll(m, 21600);
    n.removeAll(Object.keys(khe));
    baoTin = xepTelegram_(ra.moi);
    return ra.kq[0].don ? { don: gonDon_(ra.kq[0].don) } : ra.kq[0];
  });
  if (baoTin) guiTelegram_();
  if (kq.loi) throw kq.loi;
  return kq.don;
}
function gonDon_(d) { return { ma: d.ma, tong: LauBoCore.tongDon(d), ngay_nhan: d.ngay_nhan, gio_nhan: d.gio_nhan }; }

// Tạo 1 hoặc nhiều đơn trong 1 lần ghi. Dùng chung cho khách và nhập tay. Gọi trong khoa_.
function taoDon_(ds, api, viec, nguoi) {
  var viTri = viTri_('DonHang'), daCo = daGhi_('Tạo đơn'), maDung = Object.keys(viTri), nk = [], them = [], moi = [];
  Object.keys(daCo).forEach(function (k) { maDung.push(daCo[k].ma); }); // mã đã cấp thì không cấp lại, kể cả khi dòng đơn bị xóa
  var db = db_(duoi_('DonHang', 320).map(function (r) { try { return may_('DonHang', r); } catch (e) { return null; } }).filter(Boolean));
  var kq = ds.map(function (p) {
    var cu = daCo['r' + String(p.req_id).slice(0, 60)];
    if (cu) { var x = banNhatKy_(cu); if (!viTri[cu.ma]) { them.push(x); viTri[cu.ma] = 1; } return { don: x }; } // có nhật ký mà thiếu dòng đơn: lần trước sập giữa chừng, ghi bù
    try {
      var truoc = db.don.length; LauBoCore.xuLy(viec, p, { db: db, now: Date.now(), nguoi: nguoi, ma_da_dung: maDung });
      if (db.don.length === truoc) return { don: db.don.filter(function (d) { return d.req_id === String(p.req_id).trim().slice(0, 60); })[0] };
      var d = db.don[db.don.length - 1]; maDung.push(d.ma); viTri[d.ma] = 1;
      nk.push(dongNhatKy_(api, 'Tạo đơn', p.req_id, d, 'ma', nguoi ? nguoi.ten : 'Khách')); them.push(d); moi.push(d);
      return { don: d };
    } catch (e) { return { loi: e }; }
  });
  themNhieu_([['NhatKy', nk], ['DonHang', them.map(dongDon_)]]);
  if (them.length) doiPhienBan_();
  return { kq: kq, moi: moi };
}
