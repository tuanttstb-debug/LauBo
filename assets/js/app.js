(function () {
  'use strict';
  var C = LauBoCore, $ = function (i) { return document.getElementById(i); };
  var tien = function (n) { return n == null ? 'Chưa đủ số' : n.toLocaleString('vi-VN') + 'đ'; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var ngayDep = function (s) { var a = s.split('-'); return a[2] + '/' + a[1] + (a[0] === nay().slice(0, 4) ? '' : '/' + a[0]); };
  var so1 = function (n) { return n.toLocaleString('vi-VN'); }, luongDep = function (x) { return x.luong == null ? 'Chưa có số cân' : so1(x.luong) + ' ' + esc(x.don_vi); };
  var nay = function () { return C.gioVN(Date.now()).ngay; };
  var maMoi = function () { return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); };
  var TT = {}; C.TRANG_THAI.forEach(function (t) { TT[t.ma] = t.ten; });
  var TIEP = { moi: 'Xác nhận đơn', xac_nhan: 'Bắt đầu làm', dang_lam: 'Đã giao' }, SAU = { moi: 'xac_nhan', xac_nhan: 'dang_lam', dang_lam: 'da_giao' }, LUI = { xac_nhan: 'moi', dang_lam: 'xac_nhan', da_giao: 'dang_lam', huy: 'moi' };
  var CACH = { tien_mat: 'Tiền mặt', chuyen_khoan: 'Chuyển khoản', chua_ro: 'Chưa rõ cách trả' }; // chua_ro: chỉ có ở số liệu nạp từ sổ cũ
  var nguoi = null, man = 'don', dons = [], loc = { nhanh: 'can', theo: 'nhan', ngay: '', tim: '' }, ngaySo = nay(), kyTQ = 7, biet = null, chiMa = maMoi(), lanTai = 0, ver = null, td = null;
  var NHANH = [['can', 'Cần làm'], ['moi', 'Mới'], ['homnay', 'Nhận hôm nay'], ['chuathu', 'Đã giao, chưa thu'], ['tat', 'Tất cả']];

  function bao(msg, xau) { var d = document.createElement('div'); d.className = 'toast' + (xau ? ' xau' : ''); d.textContent = msg; $('bao').replaceChildren(d); clearTimeout(bao.t); bao.t = setTimeout(function () { d.remove(); }, 3500); }
  function hong(e) { if (e.truong === 'dang_nhap') return raNgoai(); bao(e.message, true); }
  function goi(a, p) { return LauBoApi.goi(a, p); }

  if (LauBoApi.demo) { $('tk').value = 'chu'; $('mk').value = 'demo'; }
  // ===== KHUNG =====
  function raNgoai() { LauBoApi.thoat(); if (!LauBoApi.demo) $('mk').value = ''; nguoi = null; if ($('hop').open) $('hop').close(); $('app').hidden = true; $('dn').hidden = false; $('tk').focus(); }
  function vao(n) { nguoi = n; dons = []; ver = null; td = null; $('dn').hidden = true; $('app').hidden = false; $('ai').textContent = n.ten; man = 'don'; biet = null; veTab(); mo('don'); }
  function veTab() {
    var moi = dons.filter(function (d) { return d.trang_thai === 'moi'; }).length;
    var ds = [['don', 'Đơn hàng'], ['td', 'Thực đơn']]; if (nguoi.quyen === 'chu') ds.push(['tien', 'Thu chi'], ['tq', 'Tổng quan']);
    $('tabs').innerHTML = ds.map(function (t) { return '<button data-man="' + t[0] + '"' + (t[0] === man ? ' aria-current="page"' : '') + '>' + t[1] + (t[0] === 'don' && moi ? '<span class="dem-moi" aria-label="' + moi + ' đơn mới">' + moi + '</span>' : '') + '</button>'; }).join('');
  }
  function mo(m) { man = m; veTab(); $('man').innerHTML = ''; ({ don: khungDon, td: khungTD, tien: khungTien, tq: khungTQ })[m](); window.scrollTo(0, 0); }
  $('tabs').addEventListener('click', function (e) { var b = e.target.closest('[data-man]'); if (b) mo(b.dataset.man); });
  $('thoat').addEventListener('click', raNgoai);
  $('fdn').addEventListener('submit', function (e) { e.preventDefault(); var nut = e.target.querySelector('button'); if (nut.disabled) return; nut.disabled = true; nut.textContent = 'Đang vào…'; $('edn').textContent = ''; goi('dang-nhap', { tk: $('tk').value.trim().toLowerCase(), mk: $('mk').value }).then(vao).catch(function (er) { $('edn').textContent = er.message; }).then(function () { nut.disabled = false; nut.textContent = 'Đăng nhập'; }); });

  // ===== ĐƠN HÀNG =====
  function khungDon() {
    $('man').innerHTML = '<div class="dong-dau"><h1>Đơn hàng</h1><button class="nut nut-chinh" data-viec="nhap">Nhập đơn</button></div>' +
      '<div class="loc" id="loc" role="group" aria-label="Lọc nhanh"></div>' +
      '<div class="boloc"><div class="o"><label for="lTheo">Lọc theo</label><select id="lTheo"><option value="nhan">Ngày nhận</option><option value="dat">Ngày đặt</option></select></div>' +
      '<div class="o"><label for="lNgay">Ngày</label><input type="date" id="lNgay"></div>' +
      '<div class="o"><label for="lTim">Tìm khách</label><input type="search" id="lTim" placeholder="Tên, số điện thoại, mã đơn"></div></div><div id="dsDon">' + (biet ? '' : '<div class="tr">Đang tải đơn…</div>') + '</div>';
    $('lTheo').value = loc.theo; $('lNgay').value = loc.ngay; $('lTim').value = loc.tim;
    $('lTheo').onchange = function () { loc.theo = this.value; veDon(); }; $('lNgay').onchange = function () { loc.ngay = this.value; veDon(); }; $('lTim').oninput = function () { loc.tim = this.value; veDon(); };
    if (biet) veDon();
    taiDon();
  }
  function taiDon() {
    var lan = ++lanTai;
    return goi('don-ds', { ver: ver }).then(function (r) {
      if (lan !== lanTai || !nguoi) return;
      if (r.khong_doi) { if (man === 'don') veDon(); return; }
      ver = r.ver; dons = r.don; var moi = dons.filter(function (d) { return d.trang_thai === 'moi'; }).map(function (d) { return d.ma; });
      if (biet) { var them = moi.filter(function (m) { return biet.indexOf(m) < 0; }); if (them.length) bao('Có đơn mới ' + them.join(', ')); }
      biet = dons.map(function (d) { return d.ma; });
      veTab(); if (man === 'don') veDon();
    }).catch(hong);
  }
  function hop1(d, k) {
    if (k === 'can') return d.trang_thai !== 'huy' && (d.trang_thai !== 'da_giao' || !d.thu);
    if (k === 'moi') return d.trang_thai === 'moi';
    if (k === 'homnay') return d.ngay_nhan === nay() && d.trang_thai !== 'huy';
    if (k === 'chuathu') return d.trang_thai === 'da_giao' && !d.thu;
    return true;
  }
  var bo = function (s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase(); };
  function veDon() {
    if (!$('dsDon')) return;
    $('loc').innerHTML = NHANH.map(function (n) { return '<button data-loc="' + n[0] + '" aria-pressed="' + (loc.nhanh === n[0]) + '">' + n[1] + ' ' + dons.filter(function (d) { return hop1(d, n[0]); }).length + '</button>'; }).join('');
    var t = bo(loc.tim.trim()), kh = loc.theo === 'dat' ? 'ngay_dat' : 'ngay_nhan', gk = loc.theo === 'dat' ? 'gio_dat' : 'gio_nhan';
    var ds = dons.filter(function (d) { return hop1(d, loc.nhanh) && (!loc.ngay || d[kh] === loc.ngay) && (!t || bo(d.ten + ' ' + d.sdt + ' ' + d.ma).indexOf(t) >= 0); });
    var lui = loc.nhanh === 'tat' || loc.theo === 'dat' ? -1 : 1;
    ds.sort(function (a, b) { var x = a[kh] + a[gk] + a.ma, y = b[kh] + b[gk] + b.ma; return (x < y ? -1 : x > y ? 1 : 0) * lui; });
    var nhom = {}, thu = []; ds.forEach(function (d) { if (!nhom[d[kh]]) { nhom[d[kh]] = []; thu.push(d[kh]); } nhom[d[kh]].push(d); });
    $('dsDon').innerHTML = thu.map(function (n) {
      var q = nhom[n], so = q.reduce(function (s, d) { return s + (d.trang_thai === 'huy' ? 0 : d.so_noi); }, 0);
      return '<div class="nhom">' + (loc.theo === 'dat' ? 'Đặt ' : 'Nhận ') + (n === nay() ? 'hôm nay, ' : n === C.congNgay(nay(), 1) ? 'ngày mai, ' : '') + ngayDep(n) + '<span>' + q.length + ' đơn, ' + so + ' nồi</span></div><div class="luoi">' + q.map(theDon).join('') + '</div>';
    }).join('') || '<div class="tr">Không có đơn nào khớp bộ lọc.</div>';
  }
  function theDon(d) {
    var tre = d.trang_thai !== 'huy' && d.trang_thai !== 'da_giao' && (d.ngay_nhan + d.gio_nhan) < (nay() + C.gioVN(Date.now()).gio);
    return '<article data-don="' + d.ma + '" class="don' + (d.trang_thai === 'moi' ? ' moi' : '') + '"><div class="d1"><b class="so">' + esc(d.gio_nhan) + '</b><span class="mo">' + (d.hinh_thuc === 'lay' ? 'Khách tới lấy' : 'Giao') + '</span><span class="chip t-' + d.trang_thai + '">' + TT[d.trang_thai] + '</span></div>' +
      '<div class="mon">' + d.mon.map(function (m) { return m.so_luong + ' × ' + esc(m.ten); }).join(', ') + '</div>' +
      (d.them.length ? '<div class="mo">Gọi thêm: ' + d.them.map(function (m) { return m.so_luong + ' × ' + esc(C.tenThem(m)); }).join(', ') + '</div>' : '') +
      '<div class="mo">' + esc(d.ten) + (d.sdt ? ', <a href="tel:' + esc(d.sdt) + '">' + esc(d.sdt) + '</a>' : '') + (d.dia_chi ? '<br>' + esc(d.dia_chi) : '') + '<br>' + esc(d.ma) + ', đặt ' + ngayDep(d.ngay_dat) + (d.gio_dat ? ' lúc ' + esc(d.gio_dat) : '') + ' qua ' + esc(d.kenh) + '</div>' +
      (d.ghi_chu ? '<div class="gc">' + esc(d.ghi_chu) + '</div>' : '') +
      '<div><b class="so">' + tien(d.tong) + '</b> <span class="mo">' + (d.phi_ship ? 'gồm ship ' + tien(d.phi_ship) + ', ' : '') + (d.thu ? 'đã thu ' + CACH[d.thu.cach].toLowerCase() : 'chưa thu') + '</span></div>' +
      (tre ? '<div class="canh">Đã qua giờ hẹn</div>' : '') +
      '<div class="hd">' + (SAU[d.trang_thai] ? '<button class="nut nut-chinh" data-viec="den" data-ma="' + d.ma + '" data-den="' + SAU[d.trang_thai] + '">' + TIEP[d.trang_thai] + '</button>' : '') +
      (nguoi.quyen === 'chu' && d.trang_thai === 'da_giao' && !d.thu ? '<button class="nut nut-chinh" data-viec="mothu" data-ma="' + d.ma + '">Thu tiền</button>' : '') +
      '<button class="nut nut-vien" data-viec="xem" data-ma="' + d.ma + '">Chi tiết</button></div></article>';
  }
  function layDon(ma) { return dons.filter(function (d) { return d.ma === ma; })[0]; }
  // Máy chủ trả về đơn đã sửa: thay tại chỗ, khỏi tải lại cả danh sách. Tăng lanTai để bỏ kết quả tải cũ đang về dở.
  function thay(d) { lanTai++; var i = dons.findIndex(function (x) { return x.ma === d.ma; }); if (i < 0) dons.push(d); else dons[i] = d; if (biet && biet.indexOf(d.ma) < 0) biet.push(d.ma); veTab(); if (man === 'don') veDon(); }
  function lam(a, p, msg) {
    var c = layDon(p.ma); p.phien_ban = c && c.phien_ban || 0; p.req_id = maMoi(); bao('Đang lưu…');
    return goi(a, p).catch(function (e) { if (e.truong === 'phien_ban') { ver = null; taiDon(); } throw e; }).then(function (d) { thay(d); bao(msg); }); }

  function hopThoai(ten, html) { $('hop').innerHTML = '<div class="hd-dau"><h2 id="hopTen">' + esc(ten) + '</h2><button class="nut nut-vien" data-viec="dong">Đóng</button></div>' + html; if (!$('hop').open) $('hop').showModal(); }
  function xemDon(ma) {
    var d = layDon(ma); if (!d) return; if (!LauBoApi.demo) bao('Đang mở đơn…'); var chu = nguoi.quyen === 'chu';
    goi('phieu-can', { ma: ma }).then(function (p) {
      var h = '<p class="mo">' + esc(d.ten) + (d.sdt ? ', ' + esc(d.sdt) : '') + (d.dia_chi ? '<br>' + esc(d.dia_chi) : '') + '<br>Nhận ' + (d.gio_nhan ? esc(d.gio_nhan) + ' ' : '') + 'ngày ' + ngayDep(d.ngay_nhan) + '</p>';
      p.noi.forEach(function (n) { h += '<div class="the" style="margin-top:14px"><h2>Phiếu cân: ' + n.so_luong + ' × ' + esc(n.ten) + '</h2><p class="mo">Lượng cho 1 nồi. ' + (LauBoApi.demo ? 'Số giả.' : n.dong.every(function (x) { return x.da_duyet; }) ? '' : 'Định lượng dự thảo, chủ quán chưa duyệt.') + '</p>' + n.dong.map(function (x) { return '<div class="dg"><div>' + esc(x.ten) + '</div><b class="so">' + luongDep(x) + '</b></div>'; }).join('') + '</div>'; });
      if (p.them.length) h += '<div class="the"><h2>Đồ gọi thêm</h2><p class="mo">Cân và đóng gói riêng, không bỏ chung vào nồi.</p>' + p.them.map(function (x) { return '<div class="dg"><div>' + esc(x.ten) + '<small>' + x.so_luong + ' phần × ' + luongDep(x) + (x.ten_noi ? ', cho ' + esc(x.ten_noi.toLowerCase()) : '') + '</small></div><b class="so">' + luongDep({ luong: Math.round(x.so_luong * x.luong * 100) / 100, don_vi: x.don_vi }) + '</b></div>'; }).join('') + '</div>';
      if (!d.thu && d.trang_thai !== 'huy' && p.chon.length) h += '<details class="the khong-in"><summary>Thêm, bớt đồ gọi thêm</summary><form id="fthem" data-ma="' + ma + '" class="fdon">' + oThem(p.chon) + '<div class="chan"><button class="nut nut-vien">Lưu đồ gọi thêm</button></div></form></details>';
      if (chu) h += '<div class="the">' + (d.tien_them ? '<div class="dg"><div>Tiền nồi</div><b class="so">' + tien(d.tien_hang - d.tien_them) + '</b></div><div class="dg"><div>Đồ gọi thêm</div><b class="so">' + tien(d.tien_them) + '</b></div>' : '') + '<div class="dg"><div>Tiền hàng</div><b class="so">' + tien(d.tien_hang) + '</b></div><div class="dg"><div>Lãi gộp ước tính<small>Dự phóng, chưa trừ chi phí cố định</small></div><b class="so">' + (d.lai_gop != null ? tien(d.lai_gop) : d.trang_thai === 'moi' ? 'Có sau khi xác nhận' : 'Thiếu giá vốn') + '</b></div></div>';
      if (d.hinh_thuc === 'giao' && !d.thu && d.trang_thai !== 'huy') h += '<form id="fship" data-ma="' + d.ma + '" class="hai" style="align-items:end;margin-bottom:14px"><div class="o"><label for="vship">Phí ship khách trả (đ)</label><input id="vship" inputmode="numeric" value="' + d.phi_ship + '"></div><button class="nut nut-vien" style="min-height:48px">Lưu phí ship</button></form>';
      h += '<div class="the khong-in"><h2>Lịch sử đơn</h2><div id="lichSu" data-ma="' + ma + '" role="status"><p class="mo">Đang lấy lịch sử…</p></div></div>';
      h += '<div class="chan">';
      if (chu && !d.thu && d.trang_thai !== 'moi' && d.trang_thai !== 'huy') h += '<button class="nut nut-chinh" data-viec="mothu" data-ma="' + ma + '">Thu tiền</button>';
      if (chu && d.thu) h += '<button class="nut nut-vien" data-viec="bothu" data-ma="' + ma + '">Bỏ thu tiền</button>';
      if (LUI[d.trang_thai]) h += '<button class="nut nut-vien" data-viec="den" data-ma="' + ma + '" data-den="' + LUI[d.trang_thai] + '">Về "' + TT[LUI[d.trang_thai]] + '"</button>';
      if (C.CHUYEN[d.trang_thai].indexOf('huy') >= 0) h += '<button class="nut nut-vien" data-viec="den" data-ma="' + ma + '" data-den="huy">Hủy đơn</button>';
      h += '<button class="nut nut-vien" data-viec="in">In phiếu</button></div>';
      hopThoai('Đơn ' + ma, h); lichSu(ma);
    }).catch(hong);
  }
  // Ô nhập số phần cho từng món, dùng ở chi tiết đơn và nhập đơn tay.
  var soO = 0;
  function oThem(ds) { return ds.map(function (g) { var i = ++soO; return '<div class="dg"><div><label for="gt-' + i + '">' + esc(g.ten) + '</label><small>' + luongDep(g) + ', ' + tien(g.gia_ban) + (g.ten_noi ? ', cho ' + esc(g.ten_noi.toLowerCase()) : '') + '</small></div><div class="o" style="flex:0 0 96px"><input class="gt so" id="gt-' + i + '" data-ma="' + esc(g.ma) + '" data-noi="' + esc(g.ma_noi || '') + '" type="number" inputmode="numeric" min="0" max="20" value="' + (g.so_luong || 0) + '"></div></div>'; }).join(''); }
  function docThem(f) { return [].map.call(f.querySelectorAll('.gt'), function (i) { return { ma: i.dataset.ma, ma_noi: i.dataset.noi, so_luong: i.closest('[hidden]') ? 0 : i.value }; }); }
  function lichSu(ma) {
    var ve = function (h) { var o = $('lichSu'); if (o && o.dataset.ma === ma) o.innerHTML = h; }; // đã đóng hoặc mở đơn khác thì bỏ
    goi('don-lich-su', { ma: ma }).then(function (r) {
      ve(r.dong.map(function (n) { var x = n.luc.split(' '); return '<div class="dg"><div>' + esc(n.viec) + '<small>' + esc(n.ai) + ', ' + esc(x[1]) + ' ngày ' + ngayDep(x[0]) + '</small></div></div>'; }).join('') || '<p class="mo">Chưa có lịch sử.</p>');
    }).catch(function (e) { ve('<p class="canh">Chưa lấy được lịch sử. ' + esc(e.message) + '</p>'); });
  }
  function moThu(ma) { var d = layDon(ma); if (!d) return; hopThoai('Thu ' + tien(d.tong), '<p class="mo" style="margin-bottom:16px">Đơn ' + esc(ma) + ', ' + esc(d.ten) + '. Tiền ghi vào sổ ngày hôm nay.</p><div class="chan"><button class="nut nut-chinh" data-viec="thu" data-cach="tien_mat" data-ma="' + ma + '">Tiền mặt</button><button class="nut nut-chinh" data-viec="thu" data-cach="chuyen_khoan" data-ma="' + ma + '">Chuyển khoản</button></div>'); }
  function nhapDon() {
    goi('menu', {}).then(function (r) {
      hopThoai('Nhập đơn', '<form id="fdon" class="fdon" data-req="' + maMoi() + '" novalidate><div class="hai"><div class="o"><label for="nKenh">Khách đặt qua</label><select id="nKenh">' + C.KENH.slice(1).map(function (k) { return '<option>' + k + '</option>'; }).join('') + '</select></div><div class="o"><label for="nHt">Cách nhận</label><select id="nHt"><option value="giao">Giao tận nơi</option><option value="lay">Khách tới lấy</option></select></div></div>' +
        '<div class="o"><label for="nTen">Tên khách</label><input id="nTen" maxlength="80"></div><div class="o"><label for="nSdt">Số điện thoại</label><input id="nSdt" type="tel" inputmode="tel" maxlength="16"></div><div class="o" id="oNdc"><label for="nDc">Địa chỉ giao</label><input id="nDc" maxlength="200"></div>' +
        '<div class="hai"><div class="o"><label for="nNgay">Ngày nhận</label><input id="nNgay" type="date" min="' + nay() + '" value="' + nay() + '"></div><div class="o"><label for="nGio">Giờ nhận</label><input id="nGio" type="time" value="18:00"></div></div>' +
        r.noi.filter(function (n) { return n.dang_ban; }).map(function (n) { return '<div class="dg"><div><label for="sl-' + esc(n.ma_noi) + '">' + esc(n.ten) + '</label></div><div class="o" style="flex:0 0 96px"><input class="nsl so" id="sl-' + esc(n.ma_noi) + '" data-ma="' + esc(n.ma_noi) + '" type="number" inputmode="numeric" min="0" max="20" value="0"></div></div>' +
          '<div class="them-set" data-cho="' + esc(n.ma_noi) + '" hidden><b>Gọi thêm cho ' + esc(n.ten.toLowerCase()) + '</b>' + oThem(r.goi_them.filter(function (g) { return !g.set || g.set.indexOf(n.ma_noi) >= 0; }).map(function (g) { return Object.assign({ ma_noi: n.ma_noi }, g); })) + '</div>'; }).join('') +
        '<div class="o" id="oNship"><label for="nShip">Phí ship khách trả (đ)</label><input id="nShip" inputmode="numeric" value="0"></div><div class="o"><label for="nGc">Ghi chú</label><textarea id="nGc" maxlength="300"></textarea></div><div class="loi" id="eDon" role="alert"></div><div class="chan"><button class="nut nut-chinh">Lưu đơn</button></div></form>');
      $('fdon').addEventListener('input', function (e) { if (e.target.classList.contains('nsl')) [].forEach.call(this.querySelectorAll('.them-set'), function (o) { if (o.dataset.cho === e.target.dataset.ma) o.hidden = !(Number(e.target.value) > 0 && o.querySelector('.gt')); }); });
      $('nHt').onchange = function () { $('oNdc').hidden = $('oNship').hidden = this.value === 'lay'; };
    }).catch(hong);
  }
  var soGo = function (s) { return String(s).replace(/[.,\s]/g, ''); }; // cho gõ 1.500.000

  document.addEventListener('click', function (e) {
    var lo = e.target.closest('[data-loc]'); if (lo) { loc.nhanh = lo.dataset.loc; veDon(); var m = document.querySelector('[data-loc="' + loc.nhanh + '"]'); if (m) m.focus({ preventScroll: true }); return; }
    var b = e.target.closest('[data-viec]');
    if (!b) { var t = e.target.closest('[data-don]'); if (t && !e.target.closest('a,button') && !String(window.getSelection())) xemDon(t.dataset.don); return; }
    var v = b.dataset.viec, ma = b.dataset.ma, hop = $('hop');
    if (v === 'dong') return hop.close(); if (v === 'nhap') return nhapDon(); if (v === 'xem') return xemDon(ma); if (v === 'mothu') return moThu(ma); if (v === 'in') return window.print(); if (v === 'suadl') return suaDL(ma); if (v === 'suagt') return suaGT(ma); if (v === 'caiset') return caiSet(ma);
    var p = null;
    if (v === 'den') p = lam('don-trang-thai', { ma: ma, den: b.dataset.den }, 'Đơn ' + ma + ': ' + TT[b.dataset.den]);
    if (v === 'thu') p = lam('don-thu', { ma: ma, cach: b.dataset.cach }, 'Đã ghi thu ' + CACH[b.dataset.cach].toLowerCase());
    if (v === 'bothu') p = lam('don-thu', { ma: ma, bo: true }, 'Đã bỏ thu tiền đơn ' + ma);
    if (v === 'xoachi') bao('Đang xóa…'), p = goi('chi-xoa', { id: b.dataset.id, req_id: maMoi() }).then(function () { bao('Đã xóa khoản chi'); return veTien(); });
    if (p) { b.disabled = true; p.then(function () { if (hop.open) hop.close(); }).catch(hong).then(function () { b.disabled = false; }); }
  });
  document.addEventListener('submit', function (e) {
    var f = e.target; if (f.id === 'fdn') return; e.preventDefault(); var nut = f.querySelector('button.nut'); if (nut.disabled) return; var p, xong = function () { nut.disabled = false; };
    if (f.id === 'fship') { nut.disabled = true; return lam('don-ship', { ma: f.dataset.ma, phi_ship: soGo($('vship').value) }, 'Đã lưu phí ship').then(function () { $('hop').close(); }).catch(hong).then(xong); }
    if (f.id === 'fthem') { nut.disabled = true; return lam('don-them', { ma: f.dataset.ma, them: docThem(f) }, 'Đã lưu đồ gọi thêm').then(function () { $('hop').close(); }).catch(hong).then(xong); }
    if (f.id === 'fdl' || f.id === 'fgt' || f.id === 'fset') {
      if (f.id === 'fdl') p = { ma_noi: f.dataset.ma, dong: [].map.call(f.querySelectorAll('[data-ten]'), function (o) { var l = o.querySelector('[data-cu]'), k = o.querySelector('[type=checkbox]'); return { ten: o.dataset.ten, luong: l.value, cu_luong: l.dataset.cu, da_duyet: k.checked, cu_duyet: k.defaultChecked }; }) };
      else if (f.id === 'fset') p = { req_id: f.dataset.req, ma_noi: f.dataset.ma, chon: [].map.call(f.querySelectorAll('[data-co]'), function (k) { return { ma: k.dataset.co, bat: k.checked, cu: k.defaultChecked }; }),
        moi: [].filter.call(f.querySelectorAll('[data-goi]'), function (o) { return o.querySelector('[type=checkbox]').checked; }).map(function (o) { var g = function (k) { return o.querySelector('[data-o=' + k + ']').value; }; return { ten: o.dataset.goi, don_vi: o.dataset.dv, luong: g('luong'), gia_ban: soGo(g('ban')), gia_von: soGo(g('von')) }; }) };
      else p = { set: [].filter.call(f.querySelectorAll('[data-set]'), function (k) { return k.checked; }).map(function (k) { return k.dataset.set; }), req_id: f.dataset.req, ma: f.dataset.ma, phien_ban: f.dataset.ban, ten: $('gTen').value, luong: $('gLuong').value, don_vi: $('gDv').value, gia_ban: soGo($('gBan').value), gia_von: soGo($('gVon').value), dang_ban: $('gDb').checked };
      if (f.id === 'fdl') p.req_id = maMoi();
      nut.disabled = true; $('eTd').textContent = ''; bao('Đang lưu…');
      return goi({ fdl: 'dinh-luong-luu', fgt: 'goi-them-luu', fset: 'set-luu' }[f.id], p).then(function (r) { td = r; $('hop').close(); veTD(); bao('Đã lưu. Trang khách đổi theo khi tải lại.'); }).catch(function (er) { if (er.truong === 'dang_nhap') return hong(er); $('eTd').textContent = er.message; if (er.truong === 'phien_ban') taiTD(); }).then(xong);
    }
    if (f.id === 'fdon') {
      p = { req_id: f.dataset.req, kenh: $('nKenh').value, hinh_thuc: $('nHt').value, ten: $('nTen').value, sdt: $('nSdt').value, dia_chi: $('nDc').value, ngay_nhan: $('nNgay').value, gio_nhan: $('nGio').value, ghi_chu: $('nGc').value, phi_ship: soGo($('nShip').value),
        mon: [].map.call(f.querySelectorAll('.nsl'), function (i) { return { ma_noi: i.dataset.ma, so_luong: i.value }; }), them: docThem(f) };
      nut.disabled = true; $('eDon').textContent = ''; bao('Đang lưu…');
      return goi('don-tao', p).then(function (d) { $('hop').close(); thay(d); bao('Đã lưu đơn ' + d.ma); }).catch(function (er) { if (er.truong === 'dang_nhap') return hong(er); $('eDon').textContent = er.message; }).then(xong);
    }
    if (f.id === 'fchi') {
      nut.disabled = true; $('eChi').textContent = ''; bao('Đang lưu…');
      goi('chi-them', { req_id: chiMa, ngay: ngaySo, nhom: $('cNhom').value, so_tien: soGo($('cTien').value), noi_dung: $('cNd').value, cach: $('cCach').value }).then(function () { chiMa = maMoi(); $('cTien').value = ''; $('cNd').value = ''; bao('Đã ghi khoản chi'); return veTien(); }).catch(function (er) { if (er.truong === 'dang_nhap') return hong(er); $('eChi').textContent = er.message; }).then(xong);
    }
  });

  // ===== THỰC ĐƠN: định lượng từng set + đồ gọi thêm =====
  function khungTD() { $('man').innerHTML = '<div class="dong-dau"><h1>Thực đơn</h1></div><div id="tdNd"><div class="tr">Đang tải thực đơn…</div></div>'; if (td) veTD(); taiTD(); }
  function taiTD() { return goi('thuc-don', {}).then(function (r) { td = r; veTD(); }).catch(hong); }
  function veTD() {
    if (!$('tdNd') || !td) return; var chu = nguoi.quyen === 'chu';
    $('tdNd').innerHTML = '<div class="ba-set">' + td.noi.map(function (n) {
      return '<section class="the"><h2>' + esc(n.ten) + ', ' + tien(n.gia_ban) + '</h2>' + n.dong.map(function (x) { return '<div class="dg"><div>' + esc(x.ten) + (chu ? '<small>' + (x.da_duyet ? 'Khách đang thấy' : 'Khách chưa thấy') + '</small>' : '') + '</div><b class="so">' + luongDep(x) + '</b></div>'; }).join('') +
        (chu && n.dong.length ? '<button class="nut nut-vien rong" data-viec="suadl" data-ma="' + esc(n.ma_noi) + '">Sửa định lượng</button>' : '') +
        '<h3 class="gt-set">Khách gọi thêm được</h3>' + (td.goi_them.filter(function (g) { return g.dang_ban && coSet(g, n.ma_noi); }).map(function (g) { return '<div class="dg"><div>' + esc(g.ten) + '<small>' + luongDep(g) + '</small></div><b class="so">' + tien(g.gia_ban) + '</b></div>'; }).join('') || '<p class="mo">Chưa có món nào.</p>') +
        (chu ? '<button class="nut nut-chinh rong" data-viec="caiset" data-ma="' + esc(n.ma_noi) + '">Cài đặt set</button>' : '') + '</section>';
    }).join('') + '</div><section class="the"><h2>Tất cả đồ gọi thêm</h2><p class="mo">Giá đơn = giá nồi + tiền các phần gọi thêm. Món nào bán với set nào thì chọn ở Cài đặt set.</p>' + (td.goi_them.map(function (g) {
      var von = typeof g.gia_von === 'number', lai = von ? g.gia_ban - g.gia_von : 0;
      return '<div class="dg"><div>' + esc(g.ten) + (g.dang_ban ? '' : ' <span class="chip t-huy">Ngừng bán</span>') + '<small>' + (g.don_vi === 'phần' ? '' : '1 phần ') + luongDep(g) + (chu ? von ? ', giá vốn ' + tien(g.gia_von) + ', lãi <span' + (lai <= 0 ? ' class="canh"' : '') + '>' + tien(lai) + '</span>' : ', chưa có giá vốn' : '') + '<br>' + (td.noi.filter(function (n) { return coSet(g, n.ma_noi); }).map(function (n) { return esc(n.ten); }).join(', ') || 'Chưa bán với set nào') + '</small></div><b class="so">' + tien(g.gia_ban) + '</b>' + (chu ? '<button data-viec="suagt" data-ma="' + esc(g.ma) + '" aria-label="Sửa ' + esc(g.ten) + '">Sửa</button>' : '') + '</div>';
    }).join('') || '<div class="tr">Chưa có món gọi thêm nào.</div>') + (chu ? '<button class="nut nut-chinh rong" data-viec="suagt" data-ma="">Thêm món</button>' : '') + '</section>';
  }
  function coSet(g, ma) { return !g.set || g.set.indexOf(ma) >= 0; }
  // Tích món được gọi thêm với set. Món chưa có thì gợi ý từ bảng định lượng của mọi set, chủ điền giá là dùng được.
  function caiSet(ma) {
    var n = td.noi.filter(function (x) { return x.ma_noi === ma; })[0], goi = [], co = td.goi_them.map(function (g) { return bo(g.ten); }); if (!n) return;
    td.noi.forEach(function (s) { s.dong.forEach(function (x) { if (x.luong && co.indexOf(bo(x.ten)) < 0) { co.push(bo(x.ten)); goi.push(x); } }); });
    hopThoai('Cài đặt ' + n.ten.toLowerCase(), '<form id="fset" class="fdon" data-ma="' + esc(ma) + '" data-req="' + maMoi() + '" novalidate><p class="mo">Khách chọn ' + esc(n.ten.toLowerCase()) + ' sẽ thấy các món được tích để gọi thêm. Giá nồi giữ nguyên ' + tien(n.gia_ban) + '.</p>' +
      td.goi_them.map(function (g) { return '<label class="tich hang"><input type="checkbox" data-co="' + esc(g.ma) + '"' + (coSet(g, ma) ? ' checked' : '') + '><span>' + esc(g.ten) + '<small>' + luongDep(g) + ', ' + tien(g.gia_ban) + (g.dang_ban ? '' : ', đang ngừng bán') + '</small></span></label>'; }).join('') +
      (goi.length ? '<h3>Thêm nhanh từ bảng định lượng</h3>' + goi.map(function (x, i) {
        return '<div class="goi-y" data-goi="' + esc(x.ten) + '" data-dv="' + esc(x.don_vi) + '"><label class="tich hang"><input type="checkbox"><span>' + esc(x.ten) + '</span></label><div class="ba-o" hidden>' +
          [['luong', '1 phần (' + esc(x.don_vi) + ')', x.don_vi === 'g' ? '100' : '1'], ['ban', 'Giá bán (đ)', ''], ['von', 'Giá vốn (đ)', '']].map(function (o) { return '<div class="o"><label for="q' + i + o[0] + '">' + o[1] + '</label><input id="q' + i + o[0] + '" data-o="' + o[0] + '" inputmode="' + (o[0] === 'luong' ? 'decimal' : 'numeric') + '" value="' + o[2] + '"></div>'; }).join('') + '</div></div>'; }).join('') : '') +
      '<div class="loi" id="eTd" role="alert"></div><div class="chan"><button class="nut nut-chinh">Lưu cài đặt</button></div></form>');
    $('fset').addEventListener('change', function (e) { var g = e.target.closest('[data-goi]'); if (g && e.target.type === 'checkbox') { g.querySelector('.ba-o').hidden = !e.target.checked; if (e.target.checked) g.querySelector('[data-o=ban]').focus(); } });
  }
  function suaDL(ma) {
    var n = td.noi.filter(function (x) { return x.ma_noi === ma; })[0]; if (!n) return;
    hopThoai('Định lượng ' + n.ten, '<form id="fdl" class="fdon" data-ma="' + esc(ma) + '" novalidate><p class="mo">Lượng cho 1 nồi. Đánh dấu "Khách thấy" thì số hiện trên trang đặt hàng.</p>' + n.dong.map(function (x, i) {
      var l = x.luong == null ? '' : String(x.luong).replace('.', ','); return '<div class="dl" data-ten="' + esc(x.ten) + '"><label for="dl-' + i + '">' + esc(x.ten) + '</label><div class="dl2"><div class="o"><input id="dl-' + i + '" class="so" inputmode="decimal" data-cu="' + l + '" value="' + l + '"></div><span>' + esc(x.don_vi) + '</span><label class="tich"><input type="checkbox"' + (x.da_duyet ? ' checked' : '') + '>Khách thấy</label></div></div>'; }).join('') +
      '<div class="loi" id="eTd" role="alert"></div><div class="chan"><button class="nut nut-chinh">Lưu định lượng</button></div></form>');
  }
  function suaGT(ma) {
    var g = td.goi_them.filter(function (x) { return x.ma === ma; })[0] || { ma: '', ten: '', luong: '', don_vi: 'g', gia_ban: '', gia_von: null, dang_ban: true, phien_ban: 0 }, so = function (n) { return typeof n === 'number' ? so1(n) : ''; };
    hopThoai(ma ? 'Sửa ' + g.ten : 'Thêm món gọi thêm', '<form id="fgt" class="fdon" data-req="' + maMoi() + '" data-ma="' + esc(g.ma) + '" data-ban="' + g.phien_ban + '" novalidate><div class="o"><label for="gTen">Tên món</label><input id="gTen" maxlength="40" value="' + esc(g.ten) + '"></div>' +
      '<div class="hai"><div class="o"><label for="gLuong">1 phần nặng / gồm</label><input id="gLuong" inputmode="decimal" placeholder="200" value="' + String(g.luong).replace('.', ',') + '"></div><div class="o"><label for="gDv">Đơn vị</label><select id="gDv">' + C.DON_VI.map(function (d) { return '<option' + (d === g.don_vi ? ' selected' : '') + '>' + d + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="hai"><div class="o"><label for="gBan">Giá bán 1 phần (đ)</label><input id="gBan" inputmode="numeric" value="' + so(g.gia_ban) + '"></div><div class="o"><label for="gVon">Giá vốn 1 phần (đ)</label><input id="gVon" inputmode="numeric" value="' + so(g.gia_von) + '"></div></div><p class="mo">Khách và nhân viên không thấy giá vốn. Bỏ trống giá vốn thì đơn có món này chưa tính được lãi.</p>' +
      '<div><b>Bán với set</b>' + td.noi.map(function (n) { return '<label class="tich hang"><input type="checkbox" data-set="' + esc(n.ma_noi) + '"' + (coSet(g, n.ma_noi) ? ' checked' : '') + '><span>' + esc(n.ten) + '</span></label>'; }).join('') + '</div>' +
      '<label class="tich"><input type="checkbox" id="gDb"' + (g.dang_ban ? ' checked' : '') + '>Đang bán</label><div class="loi" id="eTd" role="alert"></div><div class="chan"><button class="nut nut-chinh">Lưu món</button></div></form>');
  }

  // ===== THU CHI =====
  function khungTien() {
    $('man').innerHTML = '<div class="dong-dau"><h1>Thu chi ngày</h1><div class="o"><input type="date" id="sNgay" aria-label="Ngày xem sổ" max="' + nay() + '" value="' + ngaySo + '"></div></div><div id="soTong"><div class="tr" style="margin-bottom:14px">Đang tải sổ…</div></div><div class="doi"><div><section class="the"><h2>Tiền ra</h2><form id="fchi" class="fchi"><div class="hai"><div class="o"><label for="cNhom">Nhóm</label><select id="cNhom">' + C.NHOM_CHI.map(function (n) { return '<option>' + n + '</option>'; }).join('') + '</select></div><div class="o"><label for="cTien">Số tiền (đ)</label><input id="cTien" inputmode="numeric" placeholder="1.500.000"></div></div><div class="hai"><div class="o"><label for="cCach">Trả bằng</label><select id="cCach"><option value="tien_mat">Tiền mặt</option><option value="chuyen_khoan">Chuyển khoản</option></select></div><div class="o"><label for="cNd">Nội dung</label><input id="cNd" maxlength="120"></div></div><div class="loi" id="eChi" role="alert"></div><button class="nut nut-chinh">Ghi khoản chi</button></form><div id="dsChi" style="margin-top:14px"></div></section></div><section class="the"><h2>Tiền vào</h2><div id="dsThu"></div></section></div>';
    $('sNgay').onchange = function () { if (this.value) { ngaySo = this.value; veTien(); } };
    veTien().catch(hong);
  }
  function veTien() {
    var hoi = ngaySo;
    return goi('so-ngay', { ngay: hoi }).then(function (s) {
      if (!$('soTong') || hoi !== ngaySo) return;
      $('soTong').innerHTML = '<section class="the"><div class="ba"><div class="to"><span>Tiền vào trừ tiền ra</span><b class="so">' + tien(s.chenh_lech) + '</b></div><div><span>Tiền vào</span><b class="so">' + tien(s.tong_thu) + '</b></div><div><span>Tiền ra</span><b class="so">' + tien(s.tong_chi) + '</b></div><div><span>Lãi gộp ước tính</span><b class="so">' + tien(s.lai_gop) + '</b></div><div><span>Thu tiền mặt</span><b class="so">' + tien(s.tien_mat) + '</b></div><div><span>Thu chuyển khoản</span><b class="so">' + tien(s.chuyen_khoan) + '</b></div>' + (s.chua_ro ? '<div><span>Thu chưa rõ cách trả</span><b class="so">' + tien(s.chua_ro) + '</b></div>' : '') + '<div><span>Số nồi đã thu tiền</span><b class="so">' + s.so_noi + '</b></div>' + (s.tien_them ? '<div><span>Đồ gọi thêm</span><b class="so">' + tien(s.tien_them) + '</b></div>' : '') + '</div><p class="ghi">Tiền vào trừ tiền ra không phải là lãi, vì có khoản mua dùng nhiều ngày. Lãi gộp ước tính = tiền nồi và đồ gọi thêm trừ giá vốn, chưa gồm phí ship và chi phí cố định.</p></section>';
      $('dsThu').innerHTML = s.thu.map(function (t) { return '<div class="dg"><div>' + esc(t.ten) + ', ' + t.so_noi + ' nồi<small>' + esc(t.ma) + ', ' + CACH[t.cach].toLowerCase() + (t.phi_ship ? ', gồm ship ' + tien(t.phi_ship) : '') + '</small></div><b class="so">' + tien(t.tong) + '</b></div>'; }).join('') || '<p class="mo">Ngày này chưa thu tiền đơn nào.</p>';
      $('dsChi').innerHTML = s.chi.map(function (c) { return '<div class="dg"><div>' + esc(c.nhom) + '<small>' + (c.noi_dung ? esc(c.noi_dung) + ', ' : '') + CACH[c.cach].toLowerCase() + '</small></div><b class="so">' + tien(c.so_tien) + '</b><button data-viec="xoachi" data-id="' + esc(c.id) + '" aria-label="Xóa khoản ' + esc(c.nhom) + ' ' + tien(c.so_tien) + '">Xóa</button></div>'; }).join('') || '<p class="mo">Ngày này chưa ghi khoản chi nào.</p>';
    });
  }

  // ===== TỔNG QUAN =====
  function khungTQ() {
    $('man').innerHTML = '<div class="dong-dau"><h1>Tổng quan</h1><div class="loc" id="ky" role="group" aria-label="Kỳ xem" style="margin:0;padding:3px"><button data-ky="7">7 ngày</button><button data-ky="30">30 ngày</button></div></div><div id="tqNd"><div class="tr">Đang tải số liệu…</div></div>';
    $('ky').onclick = function (e) { var b = e.target.closest('[data-ky]'); if (b) { kyTQ = Number(b.dataset.ky); veTQ().catch(hong); } }; veTQ().catch(hong);
  }
  function veTQ() {
    [].forEach.call(document.querySelectorAll('[data-ky]'), function (b) { b.setAttribute('aria-pressed', Number(b.dataset.ky) === kyTQ); });
    return goi('tong-quan', { den: nay(), so_ngay: kyTQ }).then(function (r) {
      if (!$('tqNd')) return; var t = r.tong, max = Math.max.apply(null, r.ngay.map(function (n) { return n.tien_hang; }).concat(1)), b7 = kyTQ === 7;
      $('tqNd').innerHTML = '<section class="the"><div class="ba"><div class="to"><span>Doanh thu ' + kyTQ + ' ngày</span><b class="so">' + tien(t.tien_hang) + '</b></div><div><span>Số nồi</span><b class="so">' + t.so_noi + '</b></div>' + (t.tien_them ? '<div><span>Đồ gọi thêm</span><b class="so">' + tien(t.tien_them) + '</b></div>' : '') + '<div><span>Lãi gộp ước tính</span><b class="so">' + tien(t.lai_gop) + '</b></div><div><span>Tiền ra</span><b class="so">' + tien(t.tong_chi) + '</b></div></div></section>' +
        '<section class="the"><h2>Doanh thu từng ngày' + (b7 ? ' (triệu đồng)' : '') + '</h2><div class="cot" role="img" aria-label="' + r.ngay.map(function (n) { return ngayDep(n.ngay) + ': ' + tien(n.tien_hang); }).join('; ') + '">' + r.ngay.map(function (n) { return '<div title="' + ngayDep(n.ngay) + ': ' + tien(n.tien_hang) + '">' + (b7 ? (n.tien_hang / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) : '') + '<i style="height:' + (n.tien_hang / max * 82) + '%"></i></div>'; }).join('') + '</div><div class="truc" aria-hidden="true">' + r.ngay.map(function (n, i) { return '<span>' + (b7 || i % 7 === 1 ? n.ngay.slice(8) + (b7 ? '/' + n.ngay.slice(5, 7) : '') : '') + '</span>'; }).join('') + '</div></section>' +
        '<section class="the"><h2>Lãi gộp mỗi nồi</h2><div class="bang"><table><thead><tr><th>Nồi</th><th>Giá vốn</th><th>Lãi</th><th>Đã bán</th></tr></thead><tbody>' + r.noi.map(function (n) { return '<tr><td>' + esc(n.ten) + '</td><td class="so">' + tien(n.gia_von) + '</td><td class="so">' + (n.dat === false ? '<span class="canh">' + tien(n.lai) + '</span>' : tien(n.lai)) + '</td><td class="so">' + (t.theo_noi[n.ma_noi] || 0) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
        r.noi.filter(function (n) { return n.dat === false; }).map(function (n) { return '<p class="canh" style="margin-top:12px">' + esc(n.ten) + ' thiếu ' + tien(r.muc_lai - n.lai) + ' so với mục tiêu lãi ' + tien(r.muc_lai) + '/nồi.</p>'; }).join('') + '<p class="ghi">' + (LauBoApi.demo ? 'Giá vốn trong bản demo là số giả.' : 'Giá vốn lấy từ sheet Noi, đang là số dự phóng tới khi quán cân đo lại.') + '</p></section>';
    });
  }

  function lamMoi() { if (!nguoi || document.hidden) return; taiDon(); if (man === 'tien') veTien().catch(hong); if (man === 'tq') veTQ().catch(hong); }
  LauBoApi.khiDoi(lamMoi); setInterval(lamMoi, 30000); document.addEventListener('visibilitychange', lamMoi);
  var cu = LauBoApi.phien(); if (cu) vao(cu); else $('dn').hidden = false;
})();
