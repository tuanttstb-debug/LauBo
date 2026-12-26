/* MÁY CHỦ LẨU BÒ — cổng vào. Tách lớp:
   ApiKhach.js  : khách. Chỉ đọc menu và THÊM đơn; không có đường nào sửa dòng cũ.
   ApiNoiBo.js  : chủ, nhân viên (phải đăng nhập). Sửa theo mã + phiên bản.
   HeThong.js   : nơi DUY NHẤT được ghi Sheet (themDong_, suaDong_), khóa, bộ nhớ đệm, nhật ký.
   DangNhap.js · Telegram.js · CaiDat.js · Core.js (bản chép của assets/js/core.js). */
function doGet() { return tra_({ ok: true, ten: 'Lau Bo API' }); }
function doPost(e) {
  var b;
  try { b = JSON.parse(e.postData.contents); } catch (x) { return tra_({ ok: false, loi: 'Yêu cầu không hợp lệ.' }); }
  try {
    var a = String(b.action), p = b.payload || {};
    if (Object.prototype.hasOwnProperty.call(API_KHACH, a)) return tra_({ ok: true, data: API_KHACH[a](p) });
    if (a === 'dang-nhap') return tra_({ ok: true, data: dangNhap_(p) });
    var nguoi = nguoiTuToken_(b.token);
    if (!nguoi) throw loi_('Phiên đăng nhập đã hết. Mời đăng nhập lại.', 'dang_nhap');
    if (!Object.prototype.hasOwnProperty.call(API_NOI_BO, a)) throw loi_('Không có chức năng này.');
    return tra_({ ok: true, data: API_NOI_BO[a](p, nguoi) });
  } catch (er) {
    if (er && er.nghiepVu) return tra_({ ok: false, loi: er.message, truong: er.truong, thu_lai: er.thu_lai });
    if (nghen_(er)) { console.warn('nghẽn ' + b.action + ' ' + er); return tra_({ ok: false, loi: 'Quán đang đông, chưa lưu được. Mời bấm lại, đơn không bị ghi trùng.', thu_lai: true }); }
    return tra_({ ok: false, loi: 'Chưa lưu được, mã lỗi ' + ghiLoi_(b.action, er) + '. Mời thử lại, vẫn lỗi thì báo người quản trị.' });
  }
}
function tra_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function loi_(m, t) { var e = new Error(m); e.nghiepVu = true; e.truong = t || null; return e; }
