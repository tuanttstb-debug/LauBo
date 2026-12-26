/* url rỗng = bản demo (số giả, lưu trong trình duyệt). Có địa chỉ /exec của Apps Script = chạy thật.
   menu: hiện ngay trong lúc chờ máy chủ. Giá đúng luôn là giá ở sheet Noi, đổi giá ở đó rồi sửa lại đây. */
var LAUBO_CONFIG = {
  url: 'https://script.google.com/macros/s/AKfycbyE9fke2hvyniW2Fuoycw-RIJ7sVNUVoa0oodgHHTSTO7NXD89wJiv0m6d-Wxo_wXYd/exec',
  menu: [
    { ma_noi: 'L600', ten: 'Nồi 600k', gia_ban: 600000, dang_ban: true, thanh_phan: ['duoi', 'thit', 'gan'] },
    { ma_noi: 'L800', ten: 'Nồi 800k', gia_ban: 800000, dang_ban: true, thanh_phan: ['duoi', 'thit', 'gan', 'tuy'] },
    { ma_noi: 'L1000', ten: 'Nồi 1 triệu', gia_ban: 1000000, dang_ban: true, thanh_phan: ['duoi', 'thit', 'gan', 'tuy', 'oc'] }
  ]
};
