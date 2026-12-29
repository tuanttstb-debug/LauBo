/* Hiệu ứng hỗ trợ thao tác trang khách. Hỏng tệp này thì vẫn đặt được đơn: mọi việc đặt hàng nằm ở khach.js. */
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); };
  var it = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)');
  function nay(el) { if (el && el.animate && !(it && it.matches)) el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22)' }, { transform: 'scale(1)' }], { duration: 240, easing: 'ease-out' }); }

  // Bấm cộng trừ: số vừa đổi nảy nhẹ để mắt thấy đã ăn.
  $('chon-noi').addEventListener('click', function (e) {
    var b = e.target.closest('[data-d]'); if (!b) return;
    nay(b.parentNode.querySelector('output')); nay($('dinhTien'));
  });

  // Ba bước ở đầu trang sáng dần theo việc khách đã làm.
  var buoc = document.querySelectorAll('.buoc li');
  function veBuoc() {
    var xong = !$('xong').hidden, noi = xong || !!document.querySelector('.noi.chon');
    var cho = document.querySelector('[name=hinh_thuc]:checked').value === 'lay' || $('dia_chi').value.trim();
    var dien = xong || (noi && $('ten').value.trim() && $('sdt').value.trim() && cho);
    [noi, dien].forEach(function (d, i) { buoc[i].classList.toggle('roi', !!d); });
  }
  ['click', 'input', 'change'].forEach(function (t) { document.addEventListener(t, function () { setTimeout(veBuoc, 0); }); });
  if (window.MutationObserver) new MutationObserver(veBuoc).observe($('xong'), { attributes: true, attributeFilter: ['hidden'] });

  // Rời ô là biết ngay đúng hay sai, không đợi tới lúc gửi.
  ['ten', 'sdt', 'dia_chi'].forEach(function (k) {
    var o = $(k), hop = o.parentNode;
    o.addEventListener('input', function () { hop.classList.remove('dung'); });
    o.addEventListener('blur', function () {
      var v = o.value.trim(), so = v.replace(/[^0-9+]/g, '').replace(/^\+?84/, '0');
      if (!v) { hop.classList.remove('dung'); return; }
      if (k === 'sdt' && !/^0\d{9}$/.test(so)) { hop.classList.add('sai'); o.setAttribute('aria-invalid', 'true'); o.setAttribute('aria-describedby', 'e-sdt'); $('e-sdt').textContent = 'Số điện thoại cần đủ 10 số, bắt đầu bằng 0.'; return; }
      hop.classList.add('dung');
    });
  });

  $('chep').addEventListener('click', function () {
    var n = this, ma = $('maDon').textContent, bao = function (t) { n.textContent = t; setTimeout(function () { n.textContent = 'Chép mã đơn'; }, 2000); };
    if (!navigator.clipboard) return bao('Mời chụp lại màn hình');
    navigator.clipboard.writeText(ma).then(function () { bao('Đã chép'); }, function () { bao('Mời chụp lại màn hình'); });
  });

  // Phóng to ảnh. Nút Quay lại của điện thoại đóng ảnh, không rời trang làm mất giỏ.
  var hop = $('xemAnh'), ds = [], vt = 0;
  if (!hop.showModal) return;
  function ve() {
    var b = ds[vt]; $('anhTo').src = b.querySelector('img').currentSrc || b.querySelector('img').src;
    $('anhChu').textContent = b.dataset.chu; $('anhTo').alt = b.dataset.chu;
    $('anhTruoc').hidden = $('anhSau').hidden = ds.length < 2;
  }
  function doi(d) { vt = (vt + d + ds.length) % ds.length; ve(); }
  function dong() { if (history.state && history.state.anh) history.back(); else hop.close(); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.phong'); if (!b) return;
    ds = [].slice.call(b.closest('section').querySelectorAll('.phong')); vt = ds.indexOf(b); ve();
    hop.showModal(); history.pushState({ anh: 1 }, '');
  });
  window.addEventListener('popstate', function () { if (hop.open) hop.close(); });
  hop.addEventListener('cancel', function (e) { e.preventDefault(); dong(); });
  hop.addEventListener('click', function (e) { if (e.target === hop || e.target.closest('#anhDong')) dong(); });
  $('anhTruoc').addEventListener('click', function () { doi(-1); });
  $('anhSau').addEventListener('click', function () { doi(1); });
  hop.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') doi(-1); if (e.key === 'ArrowRight') doi(1); });
  var x0 = null;
  hop.addEventListener('touchstart', function (e) { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  hop.addEventListener('touchend', function (e) { if (x0 === null) return; var d = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) > 50 && ds.length > 1) doi(d > 0 ? -1 : 1); });
})();
