/* url rỗng = bản demo (số giả, lưu trong trình duyệt). Có địa chỉ /exec của Apps Script = chạy thật.
   menu: hiện ngay trong lúc chờ máy chủ. Giá đúng luôn là giá ở sheet Noi, đổi giá ở đó rồi sửa lại đây. */
var LAUBO_CONFIG = {
  // Số người ăn theo bài đăng Facebook của quán. Nồi mới chưa khai ở đây vẫn hiện, chỉ thiếu ảnh.
  // vi_tri: phần ảnh dọc hiện trong ô (0% = đầu ảnh, 100% = cuối ảnh). Bấm vào ảnh thì xem đủ.
  gioi_thieu: {
    L600: { nguoi: '3–4 người ăn', anh: 'assets/img/set-600.webp', vi_tri: '60%', chu: 'Ảnh thật set 600k' },
    L800: { nguoi: '4–5 người ăn', anh: 'assets/img/set-800.webp', vi_tri: '72%', chu: 'Ảnh thật set 800k' },
    L1000: { nguoi: '5–6 người ăn', anh: 'assets/img/set-1000.webp', vi_tri: '100%', chu: 'Ảnh thật set 1 triệu' }
  },
  url: 'https://script.google.com/macros/s/AKfycbyE9fke2hvyniW2Fuoycw-RIJ7sVNUVoa0oodgHHTSTO7NXD89wJiv0m6d-Wxo_wXYd/exec',
  menu: [
    { ma_noi: 'L600', ten: 'Nồi 600k', gia_ban: 600000, dang_ban: true, thanh_phan: ['duoi', 'thit', 'gan'] },
    { ma_noi: 'L800', ten: 'Nồi 800k', gia_ban: 800000, dang_ban: true, thanh_phan: ['duoi', 'thit', 'gan', 'tuy'] },
    { ma_noi: 'L1000', ten: 'Nồi 1 triệu', gia_ban: 1000000, dang_ban: true, thanh_phan: ['duoi', 'thit', 'gan', 'tuy', 'oc'] }
  ]
};
