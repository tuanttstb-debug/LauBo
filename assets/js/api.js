/* Cổng gọi dữ liệu. config.js để url rỗng: chạy lõi ngay trong trình duyệt, lưu localStorage, dữ liệu giả.
   Có url: gọi máy chủ Apps Script (gas/Code.js). */
var LauBoApi = (function () {
  'use strict';
  var KHOA_DB = 'laubo_demo_v3', KHOA_PHIEN = 'laubo_demo_phien';
  var TK = { chu: { mk: 'demo', ten: 'Chủ quán', quyen: 'chu' }, nhanvien: { mk: 'demo', ten: 'Nhân viên', quyen: 'nhanvien' } };

  // ===== DỮ LIỆU GIẢ — không có số thật của quán. Giá vốn, định lượng thật chỉ nằm ở Sheet. =====
  function mau(now) {
    var C = LauBoCore, h = C.gioVN(now).ngay;
    var noi = [
      { ma_noi: 'L600', ten: 'Nồi 600k', gia_ban: 600000, gia_von: 420000, dang_ban: true, thanh_phan: ['duoi', 'thit', 'gan'] },
      { ma_noi: 'L800', ten: 'Nồi 800k', gia_ban: 800000, gia_von: 560000, dang_ban: true, thanh_phan: ['duoi', 'thit', 'gan', 'tuy'] },
      { ma_noi: 'L1000', ten: 'Nồi 1 triệu', gia_ban: 1000000, gia_von: 720000, dang_ban: true, thanh_phan: ['duoi', 'thit', 'gan', 'tuy', 'oc'] }
    ];
    var dl = [];
    [['L600', 1], ['L800', 2], ['L1000', 3]].forEach(function (x) {
      dl.push({ ma_noi: x[0], ten: 'Đuôi bò', luong: 100 * x[1], don_vi: 'g' }, { ma_noi: x[0], ten: 'Thịt bò các loại', luong: 200 * x[1], don_vi: 'g' }, { ma_noi: x[0], ten: 'Gân, tim', luong: 100 * x[1], don_vi: 'g' });
      if (x[1] > 1) dl.push({ ma_noi: x[0], ten: 'Tủy', luong: 50 * x[1], don_vi: 'g' });
      if (x[1] > 2) dl.push({ ma_noi: x[0], ten: 'Óc bò', luong: 1, don_vi: 'bộ' });
      dl.push({ ma_noi: x[0], ten: 'Cốt nước', luong: null, don_vi: 'lít' }, { ma_noi: x[0], ten: 'Rau, nấm, đậu, mì', luong: null, don_vi: 'phần' });
    });
    dl.forEach(function (x) { x.da_duyet = x.luong != null; });
    var gt = [['T-1', 'Đuôi bò', 200, 'g', 90000, 60000], ['T-2', 'Thịt bò các loại', 200, 'g', 80000, 50000], ['T-3', 'Óc bò', 1, 'bộ', 60000, null], ['T-4', 'Mì', 1, 'phần', 15000, 8000]].map(function (g, i) { return { ma: g[0], ten: g[1], luong: g[2], don_vi: g[3], gia_ban: g[4], gia_von: g[5], dang_ban: i < 3, phien_ban: 1, set: i === 2 ? ['L800', 'L1000'] : ['L600', 'L800', 'L1000'] }; });
    var db = { noi: noi, dinh_luong: dl, goi_them: gt, don: [], chi: [] }, chu = { ten: 'Chủ quán', quyen: 'chu' };
    var TEN = ['Khách An', 'Khách Bình', 'Khách Chi', 'Khách Dũng', 'Khách Giang', 'Khách Hà', 'Khách Khánh', 'Khách Linh', 'Khách Minh', 'Khách Nga'];
    var n = 0;
    function don(cach, gioDat, gioNhan, nhanCach, mon, opt) {
      opt = opt || {}; var t = Date.parse(C.congNgay(h, -cach) + 'T' + gioDat + ':00+07:00'); n++;
      var ctx = { db: db, now: t, nguoi: chu };
      var p = { req_id: 'mau' + n, ten: TEN[n % 10], sdt: '09000000' + (n < 10 ? '0' : '') + n, hinh_thuc: opt.lay ? 'lay' : 'giao', dia_chi: 'Số ' + n + ' phố Ví Dụ',
        ngay_nhan: C.congNgay(h, nhanCach - cach), gio_nhan: gioNhan, ghi_chu: opt.gc || '', phi_ship: opt.ship || 0, kenh: opt.kenh, them: opt.them,
        mon: ['L600', 'L800', 'L1000'].map(function (m, i) { return { ma_noi: m, so_luong: mon[i] }; }) };
      var d = C.xuLy(opt.kenh ? 'don-tao' : 'dat-hang', p, ctx);
      (opt.tt || []).forEach(function (b) { C.xuLy('don-trang-thai', { ma: d.ma, den: b }, ctx); });
      if (opt.thu) { ctx.now = Date.parse(C.congNgay(h, nhanCach - cach) + 'T' + gioNhan + ':00+07:00'); C.xuLy('don-thu', { ma: d.ma, cach: opt.thu }, ctx); }
    }
    var XONG = ['xac_nhan', 'dang_lam', 'da_giao'];
    for (var i = 7; i >= 1; i--) {
      don(i, '09:10', '18:00', 0, [1 + i % 3, 1, 0], { tt: XONG, thu: 'tien_mat', kenh: 'Zalo', ship: 20000 });
      don(i, '10:25', '18:30', 0, [1, i % 2, 1], { tt: XONG, thu: 'chuyen_khoan' });
      [['Thịt, xương', 1500000 + i * 100000], ['Rau, nấm', 250000], ['Bao bì, ga', 60000]].forEach(function (c, k) {
        C.xuLy('chi-them', { req_id: 'chi' + i + k, ngay: C.congNgay(h, -i), nhom: c[0], so_tien: c[1], noi_dung: 'Dữ liệu mẫu' }, { db: db, now: now, nguoi: chu });
      });
    }
    // Đơn cho hôm nay, đặt từ hôm qua để giờ nhận luôn hợp lệ dù mở demo lúc nào.
    don(1, '19:05', '11:30', 1, [1, 0, 0], { tt: XONG, kenh: 'Điện thoại', ship: 15000 });
    don(1, '20:15', '20:30', 1, [0, 1, 0], { tt: ['xac_nhan', 'dang_lam'], gc: 'Ít cay, thêm rau', them: [{ ma: 'T-1', so_luong: 2 }] });
    don(1, '20:40', '21:00', 1, [2, 0, 1], { tt: ['xac_nhan'], kenh: 'Zalo', ship: 20000 });
    don(1, '21:10', '21:30', 1, [1, 0, 0], { lay: true });
    don(1, '21:30', '19:00', 2, [0, 0, 2], { gc: 'Gọi trước khi giao' });
    don(1, '21:45', '18:00', 3, [0, 1, 0], { tt: ['huy'], kenh: 'Facebook' });
    C.xuLy('chi-them', { req_id: 'chi0', ngay: h, nhom: 'Thịt, xương', so_tien: 1800000, noi_dung: 'Dữ liệu mẫu' }, { db: db, now: now, nguoi: chu });
    return db;
  }

  // Trình duyệt trong Zalo có thể chặn bộ nhớ: khi đó giữ tạm trong trang, không để vỡ màn hình.
  var tam = {};
  function kho(loai) {
    return { getItem: function (k) { if (k in tam) return tam[k]; try { return window[loai].getItem(k); } catch (e) { return null; } }, setItem: function (k, v) { try { window[loai].setItem(k, v); } catch (e) { tam[k] = v; } }, removeItem: function (k) { delete tam[k]; try { window[loai].removeItem(k); } catch (e) { /* đã xóa bản tạm */ } } };
  }
  var nhoDai = kho('localStorage'), nhoPhien = kho('sessionStorage');

  function doc() {
    try { var s = nhoDai.getItem(KHOA_DB); if (s) return JSON.parse(s); } catch (e) { /* hỏng thì dựng lại */ }
    var db = mau(Date.now()); luu(db); return db;
  }
  function luu(db) { nhoDai.setItem(KHOA_DB, JSON.stringify(db)); }
  function phien() { try { return JSON.parse(nhoPhien.getItem(KHOA_PHIEN)); } catch (e) { return null; } }

  // ===== CHẠY THẬT =====
  var URL_API = (typeof LAUBO_CONFIG !== 'undefined' && LAUBO_CONFIG.url) || '', KHOA_TOKEN = 'laubo_phien';
  function phienThat() { try { return JSON.parse(nhoDai.getItem(KHOA_TOKEN)); } catch (e) { return null; } }
  // Google giới hạn 30 lượt chạy cùng lúc: lượt bị từ chối thì chờ rồi gửi lại. An toàn vì mọi lệnh ghi đều có req_id hoặc phiên bản.
  var CHO = [700, 1200, 1800, 2200, 2500, 2500, 2500, 3000, 3000, 3000, 3500, 3500, 4000, 4000, 5000, 5000, 5000, 6000];
  function goiThat(action, payload, lan) {
    lan = lan || 0;
    return goiMotLan(action, payload).catch(function (e) {
      if (!e.thu_lai || lan >= (action === 'menu' ? 1 : CHO.length)) throw e;
      return new Promise(function (ok) { setTimeout(ok, CHO[lan] * (0.5 + Math.random())); }).then(function () { return goiThat(action, payload, lan + 1); });
    });
  }
  function goiMotLan(action, payload) {
    var p = phienThat(), cat = typeof AbortController !== 'undefined' ? new AbortController() : null, het = setTimeout(function () { if (cat) cat.abort(); }, 60000);
    // text/plain để trình duyệt không gửi yêu cầu dò trước (Apps Script không trả lời được loại đó).
    return fetch(URL_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: action, payload: payload, token: action === 'menu' || action === 'dat-hang' || action === 'tra-don' || !p ? undefined : p.token }), signal: cat ? cat.signal : undefined })
      .then(function (r) { return r.json(); })
      .catch(function () { clearTimeout(het); var e = new Error('Mạng chậm hoặc quán đang rất đông. Mời bấm lại, đơn không bị ghi trùng.'); e.thu_lai = true; throw e; })
      .then(function (r) {
        clearTimeout(het);
        if (!r.ok) { var e = new Error(r.loi); e.truong = r.truong; e.thu_lai = r.thu_lai; throw e; }
        if (action === 'dang-nhap' || action === 'mk-doi') nhoDai.setItem(KHOA_TOKEN, JSON.stringify(r.data));
        return r.data;
      });
  }

  // Bản demo: tài khoản chỉ đổi trong lần mở trang này.
  function tkDemo(a, p, ng) {
    var sai = function (m) { throw new Error(m); }, moi = function () { if (String(p.moi || '').length < 8) sai('Mật khẩu mới cần ít nhất 8 ký tự.'); return p.moi; };
    if (!ng) sai('Phiên đăng nhập đã hết. Mời đăng nhập lại.');
    if (a === 'mk-doi') { if (TK[ng.tk].mk !== p.cu) sai('Mật khẩu hiện tại chưa đúng.'); TK[ng.tk].mk = moi(); return ng; }
    if (ng.quyen !== 'chu') sai('Chỉ chủ quán dùng được phần này.');
    if (a === 'tk-them') { if (!/^[a-z0-9._-]{3,30}$/.test(p.tk)) sai('Tên tài khoản gồm 3 đến 30 chữ thường không dấu hoặc số.'); if (String(p.ten).trim().length < 2) sai('Nhập tên người dùng.'); if (Object.prototype.hasOwnProperty.call(TK, p.tk)) sai('Tài khoản ' + p.tk + ' đã có.'); TK[p.tk] = { mk: moi(), ten: p.ten, quyen: p.quyen === 'chu' ? 'chu' : 'nhanvien' }; }
    if (a === 'tk-sua') { if (p.moi != null) TK[p.tk].mk = moi(); else TK[p.tk].khoa = !p.dang_dung; }
    return { ds: Object.keys(TK).map(function (k) { return { tk: k, ten: TK[k].ten, quyen: TK[k].quyen, dang_dung: !TK[k].khoa, minh: k === ng.tk }; }) };
  }

  function goi(action, payload) {
    if (URL_API) return goiThat(action, payload);
    return new Promise(function (ok, hong) {
      setTimeout(function () {
        try {
          if (action === 'dang-nhap') {
            var t = Object.prototype.hasOwnProperty.call(TK, payload.tk) ? TK[payload.tk] : null;
            if (!t || t.mk !== payload.mk) throw new Error('Sai tài khoản hoặc mật khẩu.');
            if (t.khoa) throw new Error('Sai tài khoản hoặc mật khẩu.'); var ng = { tk: payload.tk, ten: t.ten, quyen: t.quyen }; nhoPhien.setItem(KHOA_PHIEN, JSON.stringify(ng)); return ok(ng);
          }
          if (/^(mk|tk)-/.test(action)) return ok(tkDemo(action, payload, phien()));
          var db = doc(), kq = LauBoCore.xuLy(action, payload, { db: db, now: Date.now(), nguoi: phien() });
          luu(db); ok(JSON.parse(JSON.stringify(kq)));
        } catch (e) { hong(e); }
      }, 120);
    });
  }
  if (URL_API && typeof document !== 'undefined') [].forEach.call(document.querySelectorAll('.chi-demo'), function (x) { x.remove(); });
  return { goi: goi, phien: URL_API ? phienThat : phien, mau: mau, demo: !URL_API, nho: nhoDai, nhoTam: nhoPhien,
    thoat: function () { nhoPhien.removeItem('laubo_don'); if (URL_API) nhoDai.removeItem(KHOA_TOKEN); else nhoPhien.removeItem(KHOA_PHIEN); },
    datLai: function () { nhoDai.removeItem(KHOA_DB); },
    khiDoi: function (f) { window.addEventListener('storage', function (e) { if (e.key === KHOA_DB) f(); }); } };
})();
if (typeof module !== 'undefined') module.exports = LauBoApi;
