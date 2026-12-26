/* Script Properties: TELEGRAM_TOKEN, TELEGRAM_CHAT; thiếu thì bỏ qua.
   Telegram chỉ cho 20 tin/phút mỗi nhóm → gộp đơn, cách nhau ít nhất 3,5 giây. Không gửi tên, SĐT, địa chỉ khách. */
var GIAN_CACH = 3500;
// Gọi trong khoa_. Trả true nếu lượt chạy này phải đi gửi.
function xepTelegram_(ds) {
  if (TIEN_TO || !ds.length) return false;
  var n = nho_(), cho = JSON.parse(n.get('tele_cho') || '[]').concat(ds.map(function (d) { return d.ma + ': ' + d.mon.map(function (m) { return m.so_luong + ' x ' + m.ten; }).join(', ') + ', nhận ' + d.gio_nhan + ' ngày ' + d.ngay_nhan.split('-').reverse().join('/'); }));
  n.put('tele_cho', JSON.stringify(cho), 600);
  if (n.get('tele_giu')) return false; // đã có lượt khác sắp gửi, sẽ gửi kèm
  n.put('tele_giu', '1', 30); return true;
}
function guiTelegram_() { // ngoài khóa; lỗi Telegram không làm hỏng đơn
  try {
    var n = nho_(), cho = Number(n.get('tele_luc') || 0) + GIAN_CACH - Date.now(); if (cho > 0) Utilities.sleep(Math.min(cho, GIAN_CACH));
    var ds = khoa_(function () { var x = JSON.parse(n.get('tele_cho') || '[]'); n.remove('tele_cho'); n.remove('tele_giu'); n.put('tele_luc', String(Date.now()), 60); return x; });
    var p = PropertiesService.getScriptProperties(), t = p.getProperty('TELEGRAM_TOKEN'), c = p.getProperty('TELEGRAM_CHAT');
    if (!t || !c || !ds.length) return;
    for (var i = 0; i < ds.length; i += 35) { // 1 tin tối đa 4096 ký tự
      if (i) { Utilities.sleep(GIAN_CACH); n.put('tele_luc', String(Date.now()), 60); }
      var lo = ds.slice(i, i + 35), r = UrlFetchApp.fetch('https://api.telegram.org/bot' + t + '/sendMessage', { method: 'post', payload: { chat_id: c, text: (lo.length > 1 ? lo.length + ' đơn mới' : 'Đơn mới') + '\n' + lo.join('\n') + '\nMở app để gọi khách.' }, muteHttpExceptions: true });
      if (r.getResponseCode() !== 200) ghiLoi_('telegram', 'Telegram trả ' + r.getResponseCode() + ', chưa báo: ' + lo.join(' | ').slice(0, 1200));
    }
  } catch (e) { ghiLoi_('telegram', 'Không gửi được Telegram'); } // không ghi chi tiết: lỗi có thể chứa mã bot
}
