(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, tien = function (n) { return n.toLocaleString('vi-VN') + 'đ'; };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var TP = { duoi: 'Đuôi bò', thit: 'Thịt bò các loại', gan: 'Gân, tim', tuy: 'Tủy bò', oc: 'Óc bò' };
  var menu = [], gio = {}, reqId = maMoi(), dangGui = false;
  function maMoi() { return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); }
  function ngayDep(s) { return s.split('-').reverse().join('/'); }

  function veMenu() {
    $('dsNoi').innerHTML = menu.map(function (n, i) {
      var truoc = i ? menu[i - 1].thanh_phan : n.thanh_phan;
      return '<article class="noi" data-ma="' + esc(n.ma_noi) + '"><div class="gia so">' + tien(n.gia_ban) + '</div>' +
        '<ul>' + n.thanh_phan.map(function (t) { var them = truoc.indexOf(t) < 0; return '<li' + (them ? ' class="them">Thêm ' + esc(TP[t] || t).toLowerCase() : '>' + esc(TP[t] || t)) + '</li>'; }).join('') + '</ul>' +
        (n.dang_ban ? '<div class="dem" role="group" aria-label="Số lượng ' + esc(n.ten) + '"><button type="button" data-d="-1" aria-label="Bớt 1 ' + esc(n.ten) + '">−</button><output class="so">0</output><button type="button" data-d="1" aria-label="Thêm 1 ' + esc(n.ten) + '">+</button></div>' : '<span class="het">Tạm hết</span>') + '</article>';
    }).join('');
    ve();
  }
  // Chỉ sửa số và viền, không dựng lại danh sách, để giữ con trỏ và vị trí cuộn.
  function ve() {
    var tong = 0, so = 0, dong = '';
    menu.forEach(function (n) {
      var sl = gio[n.ma_noi] || 0, el = document.querySelector('[data-ma="' + n.ma_noi + '"]');
      tong += sl * n.gia_ban; so += sl;
      if (sl) dong += '<div><dt>' + sl + ' × ' + esc(n.ten) + '</dt><dd class="so">' + tien(sl * n.gia_ban) + '</dd></div>';
      el.classList.toggle('chon', sl > 0);
      if (n.dang_ban) { el.querySelector('output').textContent = sl; el.querySelector('[data-d="-1"]').disabled = !sl; }
    });
    menu.forEach(function (n) { var b = document.querySelector('[data-ma="' + n.ma_noi + '"] [data-d="1"]'); if (b) b.disabled = so >= 20; });
    $('tom').innerHTML = (dong || '<div><dt>Chưa chọn nồi nào</dt></div>') + '<div class="tong"><dt>Tiền lẩu</dt><dd class="so">' + tien(tong) + '</dd></div>';
    $('dinhNoi').textContent = so + ' nồi'; $('dinhTien').textContent = tien(tong);
    $('dinh').hidden = !so || !$('xong').hidden || formThay;
  }
  var formThay = false;
  if (window.IntersectionObserver) new IntersectionObserver(function (e) { formThay = e[0].isIntersecting; ve(); }, { rootMargin: '0px 0px -25% 0px' }).observe($('dat-hang'));

  $('dsNoi').addEventListener('click', function (e) {
    var b = e.target.closest('[data-d]'); if (!b) return;
    var ma = b.closest('[data-ma]').dataset.ma; gio[ma] = Math.max(0, (gio[ma] || 0) + Number(b.dataset.d)); $('e-chung').textContent = ''; ve();
  });
  function hinhThuc() { return document.querySelector('[name=hinh_thuc]:checked').value; }
  $('form').addEventListener('change', function (e) {
    if (e.target.name !== 'hinh_thuc') return;
    var lay = hinhThuc() === 'lay'; $('oDiaChi').hidden = lay;
    $('ghiShip').textContent = lay ? 'Quán báo địa chỉ lấy hàng khi gọi xác nhận.' : 'Phí giao hàng quán báo khi gọi xác nhận.';
  });
  $('form').addEventListener('input', function (e) { xoaLoi(e.target.name); });
  function xoaLoi(t) { var e = $('e-' + t); if (e) { e.textContent = ''; e.parentNode.classList.remove('sai'); var i = $(t); if (i) { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); } } $('e-chung').textContent = ''; }

  $('form').addEventListener('submit', function (e) {
    e.preventDefault(); if (dangGui) return;
    ['ten', 'sdt', 'dia_chi', 'ngay_nhan', 'gio_nhan'].forEach(xoaLoi);
    var p = { req_id: reqId, hinh_thuc: hinhThuc(), mon: menu.map(function (n) { return { ma_noi: n.ma_noi, so_luong: gio[n.ma_noi] || 0 }; }) };
    ['ten', 'sdt', 'dia_chi', 'ngay_nhan', 'gio_nhan', 'ghi_chu', 'website'].forEach(function (k) { p[k] = $('form').elements[k].value; });
    dangGui = true; $('gui').disabled = true; $('gui').textContent = 'Đang gửi…'; var dong = setTimeout(function () { $('gui').textContent = 'Quán đang đông, vẫn đang gửi…'; }, 9000);
    LauBoApi.goi('dat-hang', p).then(function (r) {
      $('maDon').textContent = r.ma;
      $('xongNd').textContent = 'Tiền lẩu ' + tien(r.tong) + ', nhận lúc ' + r.gio_nhan + ' ngày ' + ngayDep(r.ngay_nhan) + '. Quán sẽ gọi vào số vừa điền để xác nhận trước khi nấu.';
      $('form').hidden = true; $('xong').hidden = false; $('xong').focus(); reqId = maMoi(); gio = {}; ve();
    }).catch(function (er) {
      var o = er.truong && $('e-' + er.truong);
      if (o) { o.textContent = er.message; o.parentNode.classList.add('sai'); $(er.truong).setAttribute('aria-invalid', 'true'); $(er.truong).setAttribute('aria-describedby', 'e-' + er.truong); $(er.truong).focus(); }
      $('e-chung').textContent = er.message;
    }).then(function () { clearTimeout(dong); dangGui = false; $('gui').disabled = false; $('gui').textContent = 'Gửi đơn'; });
  });
  $('datTiep').addEventListener('click', function () { $('xong').hidden = true; $('form').hidden = false; ve(); $('chon-noi').scrollIntoView(); });

  var nay = LauBoCore.gioVN(Date.now()), qua = nay.gio >= '17:30';
  $('ngay_nhan').min = nay.ngay; $('ngay_nhan').max = LauBoCore.congNgay(nay.ngay, 60); $('ngay_nhan').value = qua ? LauBoCore.congNgay(nay.ngay, 1) : nay.ngay;
  if (!LauBoApi.demo && LAUBO_CONFIG.menu) { menu = LAUBO_CONFIG.menu; veMenu(); }
  // Trang đã có menu sẵn, hỏi máy chủ trễ ngẫu nhiên để không tranh chỗ với khách đang gửi đơn.
  new Promise(function (ok) { setTimeout(ok, LauBoApi.demo ? 0 : 500 + Math.random() * 3000); }).then(function () { return LauBoApi.goi('menu', {}); }).then(function (r) { if (JSON.stringify(r.noi) !== JSON.stringify(menu)) { r.noi.forEach(function (n) { if (!n.dang_ban) gio[n.ma_noi] = 0; }); menu = r.noi; veMenu(); } }).catch(function () { if (!menu.length) $('dsNoi').innerHTML = '<p>Chưa tải được menu. Mời tải lại trang.</p>'; });
})();
