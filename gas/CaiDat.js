/* Chủ Sheet chạy trong trình soạn thảo. Chạy lại không mất dữ liệu. Mật khẩu chỉ hiện 1 lần ở Nhật ký thực thi. */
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
    if (ten !== 'Noi' && ten !== 'DinhLuong') s.protect().setDescription('Máy ghi, không sửa tay').setWarningOnly(true);
  });
  Logger.log(ra.length ? 'MẬT KHẨU, chép lại ngay:\n' + ra.join('\n') : 'Đã cài đặt từ trước, không đổi gì.');
}
// Quên mật khẩu: chạy hàm này để cấp lại cho mọi tài khoản.
function capLaiMatKhau() {
  var s = sheet_('TaiKhoan'), v = s.getDataRange().getValues(), ra = [];
  for (var i = 1; i < v.length; i++) { var mk = Utilities.getUuid().replace(/-/g, '').slice(0, 10), m = Utilities.getUuid(); s.getRange(i + 1, 4, 1, 2).setValues([[m, bam_(mk, m)]]); ra.push(v[i][0] + ' / ' + mk); }
  nho_().remove('taikhoan');
  Logger.log('MẬT KHẨU MỚI:\n' + ra.join('\n'));
}
// Kiểm sổ chính với nhật ký, xem kết quả ở Nhật ký thực thi. Chỉ đọc.
function kiemToan() { Logger.log(JSON.stringify(khoa_(doiChieu_), null, 1)); }
