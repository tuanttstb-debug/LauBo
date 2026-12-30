(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, tien = function (n) { return n.toLocaleString('vi-VN') + 'đ'; };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var TP = { duoi: 'Đuôi bò + gân', thit: 'Thịt bò các loại', gan: 'Tim bò', tuy: 'Tủy bò', oc: 'Óc bò' }, TEN_CU = { duoi: 'Đuôi bò', gan: 'Gân, tim' }; // TEN_CU: tên khác vẫn nhận ra. Khách thấy đúng tên ở sheet DinhLuong.
  var menu = [], them = [], gio = {}, gioThem = {}, reqId = maMoi(), dangGui = false;
  function maMoi() { return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); }
  function ngayDep(s) { return s.split('-').reverse().join('/'); }

  var so1 = function (n) { return n.toLocaleString('vi-VN'); }, gon = function (s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]/g, ''); };
  // Ghép định lượng chủ quán đã duyệt vào tên món. Dòng không khớp tên nào vẫn hiện, nối ở cuối.
  function dsMon(n, i) {
    var dl = (n.dinh_luong || []).slice(), truoc = i ? menu[i - 1].thanh_phan : n.thanh_phan;
    var ra = n.thanh_phan.map(function (t) {
      var ks = [TP[t] || t, TEN_CU[t]].filter(Boolean).map(gon), v = dl.findIndex(function (x) { var y = gon(x.ten); return y && ks.some(function (k) { return k.indexOf(y) === 0 || y.indexOf(k) === 0; }); }), x = v < 0 ? null : dl.splice(v, 1)[0], ten = x ? x.ten : TP[t] || t, moi = truoc.indexOf(t) < 0;
      return '<li' + (moi ? ' class="them">Thêm ' + esc(ten).toLowerCase() : '>' + esc(ten)) + (x ? ' <b class="so">' + luongDep(x) + '</b>' : '') + '</li>';
    });
    return ra.concat(dl.map(function (x) { return '<li>' + esc(x.ten) + ' <b class="so">' + luongDep(x) + '</b></li>'; })).join('');
  }
  function luongDep(x) { return so1(x.luong) + ' ' + esc(x.don_vi); }
  function nutDem(ten) { return '<div class="dem" role="group" aria-label="Số lượng ' + esc(ten) + '"><button type="button" data-d="-1" aria-label="Bớt 1 ' + esc(ten) + '">−</button><output class="so">0</output><button type="button" data-d="1" aria-label="Thêm 1 ' + esc(ten) + '"><span class="cong">+</span></button></div>'; }
  function themCua(n) { return n.dang_ban ? them.filter(function (g) { return !g.set || g.set.indexOf(n.ma_noi) >= 0; }) : []; }
  function khoa(n, g) { return n.ma_noi + '|' + g.ma; }
  // Đồ gọi thêm chủ quán cho phép với set này, chỉ mở khi khách đã chọn set.
  // Món tên "Đĩa ..." là đĩa thịt. "Đĩa tổng hợp: a, b" là lựa chọn 1, phần sau dấu hai chấm là định lượng; đĩa khác là lựa chọn 2.
  function laDia(g) { return /^đĩa /i.test(g.ten); }
  function laTongHop(g) { return /^đĩa tổng hợp/i.test(g.ten); }
  function tachDia(g) { var i = laTongHop(g) ? g.ten.indexOf(':') : -1; return i < 0 ? { ten: g.ten, gom: luongDep(g) } : { ten: g.ten.slice(0, i), gom: esc(g.ten.slice(i + 1).trim()) }; }
  function veThem(n) {
    var ds = themCua(n); if (!ds.length) return '';
    var dia = ds.every(laDia), mot = dia && ds.every(function (g) { return g.gia_ban === ds[0].gia_ban; }), th = ds.filter(laTongHop), le = ds.filter(function (g) { return !laTongHop(g); }), hai = dia && th.length && le.length;
    var ve1 = function (g) { var t = tachDia(g); return '<div class="mon-them" data-them="' + esc(khoa(n, g)) + '"><div><b>' + esc(t.ten) + '</b><span>' + t.gom + (mot ? '' : ', <span class="so">' + tien(g.gia_ban) + '</span>') + '</span></div>' + nutDem(t.ten + ' ' + t.gom.replace(/<[^>]*>/g, '') + ' cho ' + n.ten) + '</div>'; };
    return '<div class="goi-them" hidden><h3>' + (dia ? 'Thêm đĩa thịt cho ' : 'Gọi thêm cho ') + esc(n.ten.toLowerCase()) + '</h3><p>' + (mot ? 'Đĩa nào cũng <b class="so">' + tien(ds[0].gia_ban) + '</b>, đóng gói riêng.' : 'Đóng gói riêng, cộng tiền theo phần.') + '</p>' +
      (hai ? '<h4>Đĩa có sẵn định lượng</h4>' + th.map(ve1).join('') + '<h4>Hoặc chọn riêng từng loại</h4>' + le.map(ve1).join('') : ds.map(ve1).join('')) + '</div>';
  }
  function gt(n) { return (LAUBO_CONFIG.gioi_thieu || {})[n.ma_noi] || {}; }
  function veAnh(n) { var g = gt(n); return g.anh ? '<figure class="anh-noi"><button type="button" class="phong" data-chu="' + esc(g.chu) + '" aria-label="Phóng to ảnh: ' + esc(g.chu) + '"><img src="' + esc(g.anh) + '" alt="" width="800" height="800"' + (g.vi_tri ? ' style="object-position:50% ' + esc(g.vi_tri) + '"' : '') + '><svg class="kinh" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5M11 8.5v5M8.5 11h5"/></svg></button><figcaption>' + esc(g.chu) + '</figcaption></figure>' : '<div class="anh-noi trong"></div>'; }
  function veMenu() {
    $('dsNoi').innerHTML = menu.map(function (n, i) {
      return '<article class="noi" data-ma="' + esc(n.ma_noi) + '">' + veAnh(n) + '<div class="dau-noi"><h3 class="gia so">' + tien(n.gia_ban) + '</h3>' + (gt(n).nguoi ? '<span class="nguoi">' + esc(gt(n).nguoi) + '</span>' : '') + '</div>' +
        '<ul>' + dsMon(n, i) + '</ul>' +
        (n.dang_ban ? nutDem(n.ten) : '<span class="het">Tạm hết</span>') + veThem(n) + '</article>';
    }).join('');
    ve();
  }
  // Chỉ sửa số và viền, không dựng lại danh sách, để giữ con trỏ và vị trí cuộn.
  function ve() {
    var tong = 0, so = 0, phan = 0, dong = '';
    menu.forEach(function (n) {
      var sl = gio[n.ma_noi] || 0, el = document.querySelector('[data-ma="' + n.ma_noi + '"]');
      tong += sl * n.gia_ban; so += sl;
      if (sl) dong += '<div><dt>' + sl + ' × ' + esc(n.ten) + '</dt><dd class="so">' + tien(sl * n.gia_ban) + '</dd></div>';
      el.classList.toggle('chon', sl > 0);
      var o = el.querySelector('.goi-them'); if (o) o.hidden = !sl;
      themCua(n).forEach(function (g) {
        var t = gioThem[khoa(n, g)] || 0, d = [].filter.call(el.querySelectorAll('[data-them]'), function (x) { return x.dataset.them === khoa(n, g); })[0];
        if (sl && t) { tong += t * g.gia_ban; phan += t; dong += '<div><dt>Thêm ' + t + ' × ' + esc(tachDia(g).ten) + (laTongHop(g) ? '' : ' ' + luongDep(g)) + '</dt><dd class="so">' + tien(t * g.gia_ban) + '</dd></div>'; }
        d.classList.toggle('chon', t > 0); d.querySelector('output').textContent = t; d.querySelector('[data-d="-1"]').disabled = !t; d.querySelector('[data-d="1"]').disabled = t >= 20;
      });
      if (n.dang_ban) { el.querySelector('output').textContent = sl; el.querySelector('[data-d="-1"]').disabled = !sl; var c = el.querySelector('[data-d="1"]'); c.setAttribute('aria-label', (sl ? 'Thêm 1 ' : 'Chọn nồi này, ') + n.ten); c.firstChild.textContent = sl ? '+' : 'Chọn nồi này'; }
    });
    menu.forEach(function (n) { var b = document.querySelector('[data-ma="' + n.ma_noi + '"] [data-d="1"]'); if (b) b.disabled = so >= 20; });
    $('tom').innerHTML = (dong || '<div><dt>Chưa chọn nồi nào</dt></div>') + '<div class="tong"><dt>Tạm tính</dt><dd class="so">' + tien(tong) + '</dd></div>';
    $('dinhNoi').textContent = so + ' nồi' + (phan ? ', ' + phan + (them.every(laDia) ? ' đĩa thịt thêm' : ' phần thêm') : ''); $('dinhTien').textContent = tien(tong);
    $('dinh').hidden = !(so + phan) || !$('xong').hidden || formThay;
  }
  var formThay = false;
  if (window.IntersectionObserver) new IntersectionObserver(function (e) { formThay = e[0].isIntersecting; ve(); }, { rootMargin: '0px 0px -25% 0px' }).observe($('dat-hang'));

  $('chon-noi').addEventListener('click', function (e) {
    var b = e.target.closest('[data-d]'); if (!b) return;
    var t = b.closest('[data-them]'), g = t ? gioThem : gio, ma = t ? t.dataset.them : b.closest('[data-ma]').dataset.ma;
    g[ma] = Math.max(0, (g[ma] || 0) + Number(b.dataset.d)); $('e-chung').textContent = ''; ve();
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
    var p = { req_id: reqId, hinh_thuc: hinhThuc(), mon: menu.map(function (n) { return { ma_noi: n.ma_noi, so_luong: gio[n.ma_noi] || 0 }; }), them: [] };
    menu.forEach(function (n) { if (gio[n.ma_noi]) themCua(n).forEach(function (g) { var t = gioThem[khoa(n, g)]; if (t) p.them.push({ ma: g.ma, ma_noi: n.ma_noi, so_luong: t }); }); });
    ['ten', 'sdt', 'dia_chi', 'ngay_nhan', 'gio_nhan', 'ghi_chu', 'website'].forEach(function (k) { p[k] = $('form').elements[k].value; });
    dangGui = true; $('gui').disabled = true; $('gui').textContent = 'Đang gửi…'; $('gui').setAttribute('aria-busy', 'true'); var dong = setTimeout(function () { $('gui').textContent = 'Quán đang đông, vẫn đang gửi…'; }, 9000);
    LauBoApi.goi('dat-hang', p).then(function (r) {
      $('maDon').textContent = r.ma;
      $('xongNd').textContent = 'Tiền hàng ' + tien(r.tong) + ', nhận lúc ' + r.gio_nhan + ' ngày ' + ngayDep(r.ngay_nhan) + '. Quán sẽ gọi vào số vừa điền để xác nhận trước khi chuẩn bị.';
      if ($('nhoToi').checked) kho.setItem(KHACH, JSON.stringify({ ten: p.ten, sdt: p.sdt, dia_chi: p.dia_chi || nhoLay().dia_chi || '', ma: r.ma }));
      moTra(r.ma, p.sdt);
      $('form').hidden = true; $('xong').hidden = false; $('xong').focus(); reqId = maMoi(); gio = {}; gioThem = {}; ve();
    }).catch(function (er) {
      var o = er.truong && $('e-' + er.truong);
      if (o) { o.textContent = er.message; o.parentNode.classList.add('sai'); $(er.truong).setAttribute('aria-invalid', 'true'); $(er.truong).setAttribute('aria-describedby', 'e-' + er.truong); $(er.truong).focus(); }
      $('e-chung').textContent = er.message;
      if (er.truong === 'mon') taiMenu(); // quán vừa đổi menu: bỏ món đã tắt khỏi giỏ
    }).then(function () { clearTimeout(dong); dangGui = false; $('gui').disabled = false; $('gui').textContent = 'Gửi đơn'; $('gui').removeAttribute('aria-busy'); });
  });
  // ===== THEO DÕI ĐƠN: tự hỏi lại mỗi 45 giây khi trang đang mở và đơn chưa xong =====
  var BUOC = [['moi', 'Quán đã nhận đơn'], ['xac_nhan', 'Đã xác nhận'], ['dang_lam', 'Đang chuẩn bị'], ['da_giao', 'Đã giao']], tra = null, kho = LauBoApi.nho, KHACH = 'laubo_khach';
  function nhoLay() { try { return JSON.parse(kho.getItem(KHACH)) || {}; } catch (e) { return {}; } }
  function veTra(r) {
    var v = BUOC.map(function (b) { return b[0]; }).indexOf(r.trang_thai), lay = r.hinh_thuc === 'lay';
    $('kqTra').innerHTML = '<div class="kq"><div class="kq1"><b class="so">' + esc(r.ma) + '</b><span>Nhận ' + esc(r.gio_nhan) + ' ngày ' + ngayDep(r.ngay_nhan) + '</span></div>' +
      (r.trang_thai === 'huy' ? '<p class="huy">Đơn đã hủy. Anh/chị cần nồi khác thì đặt đơn mới.</p>' : '<ol class="moc">' + BUOC.map(function (b, i) { return '<li class="' + (i <= v ? 'qua' : '') + '"' + (i === v ? ' aria-current="step"' : '') + '>' + (lay && i === 3 ? 'Đã lấy hàng' : b[1]) + '</li>'; }).join('') + '</ol>') +
      '<ul>' + r.mon.map(function (m) { return '<li>' + m.so_luong + ' × ' + esc(m.ten) + '</li>'; }).join('') + '</ul><p>Tổng <b class="so">' + tien(r.tong) + '</b>' + (r.phi_ship ? ', gồm phí giao ' + tien(r.phi_ship) : lay || r.trang_thai !== 'moi' ? '' : ', chưa gồm phí giao') + (r.da_thu ? '. Đã thanh toán.' : '') + '</p></div>';
  }
  function traDon(ngam) {
    return LauBoApi.goi('tra-don', tra).then(function (r) { veTra(r); $('e-tra').textContent = ''; if (r.trang_thai === 'da_giao' || r.trang_thai === 'huy') tra = null; })
      .catch(function (e) { if (ngam) return; tra = null; $('kqTra').innerHTML = ''; $('e-tra').textContent = e.message; });
  }
  function moTra(ma, sdt) { $('tMa').value = ma; $('tSdt').value = sdt; tra = { ma: ma, sdt: sdt }; $('kqTra').innerHTML = '<p class="phu">Đang xem đơn…</p>'; return traDon(); }
  $('ftra').addEventListener('submit', function (e) { e.preventDefault(); var n = e.target.querySelector('button'); if (n.disabled) return; n.disabled = true; n.setAttribute('aria-busy', 'true'); moTra($('tMa').value.trim().toUpperCase(), $('tSdt').value).then(function () { n.disabled = false; n.removeAttribute('aria-busy'); }); });
  setInterval(function () { if (tra && !document.hidden) traDon(true); }, 45000);
  document.addEventListener('visibilitychange', function () { if (tra && !document.hidden) traDon(true); });
  $('nhoToi').addEventListener('change', function () { if (!this.checked) kho.removeItem(KHACH); });
  (function () { var k = nhoLay(); ['ten', 'sdt', 'dia_chi'].forEach(function (t) { if (k[t]) $(t).value = k[t]; }); if (k.ma) { $('tMa').value = k.ma; $('tSdt').value = k.sdt || ''; } })();

  if ($('quan') && LauBoApi.phien()) $('quan').hidden = false; // máy đã đăng nhập quản lý thì hiện lối tắt cho quán
  $('datTiep').addEventListener('click', function () { $('xong').hidden = true; $('form').hidden = false; ve(); $('chon-noi').scrollIntoView(); });

  // Menu về sau khi khách đã kéo xuống điền đơn: phần trên dài thêm bao nhiêu thì kéo trang theo bấy nhiêu, không nhảy ô đang gõ.
  function giuCho(f) { var o = $('dat-hang'), y = o.getBoundingClientRect().top; f(); var lech = o.getBoundingClientRect().top - y; if (lech && y < window.innerHeight * 0.6) window.scrollBy({ top: lech, behavior: 'instant' }); }
  function taiMenu() {
    return LauBoApi.goi('menu', {}).then(function (r) {
      var t = r.goi_them || []; if (JSON.stringify([r.noi, t]) === JSON.stringify([menu, them])) return;
      r.noi.forEach(function (n) { if (!n.dang_ban) gio[n.ma_noi] = 0; });
      giuCho(function () { menu = r.noi; them = t; veMenu(); });
    }).catch(function () { if (!menu.length) $('dsNoi').innerHTML = '<p>Chưa tải được menu. Mời tải lại trang.</p>'; });
  }
  var nay = LauBoCore.gioVN(Date.now()), qua = nay.gio >= '17:30';
  $('ngay_nhan').min = nay.ngay; $('ngay_nhan').max = LauBoCore.congNgay(nay.ngay, 60); $('ngay_nhan').value = qua ? LauBoCore.congNgay(nay.ngay, 1) : nay.ngay;
  if (!LauBoApi.demo && LAUBO_CONFIG.menu) { menu = LAUBO_CONFIG.menu; veMenu(); }
  // Trang đã có menu sẵn, hỏi máy chủ trễ ngẫu nhiên để không tranh chỗ với khách đang gửi đơn.
  new Promise(function (ok) { setTimeout(ok, LauBoApi.demo ? 0 : 500 + Math.random() * 3000); }).then(taiMenu);
})();
