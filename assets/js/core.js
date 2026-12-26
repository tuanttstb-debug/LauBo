/* LÕI NGHIỆP VỤ — chạy được ở trình duyệt (demo), Node (test) và Apps Script (live).
   Không đụng DOM, không đụng localStorage. Mọi quyền và kiểm tra dữ liệu nằm ở đây.
   LauBoCore.xuLy(action, payload, ctx) với ctx = { db, now (ms), nguoi: null | {ten, quyen: 'chu'|'nhanvien'} }
   Hàm chỉ sửa ctx.db; nơi gọi chịu trách nhiệm khóa ghi và lưu. */
var LauBoCore = (function () {
  'use strict';

  var TRANG_THAI = [
    { ma: 'moi', ten: 'Mới' },
    { ma: 'xac_nhan', ten: 'Đã xác nhận' },
    { ma: 'dang_lam', ten: 'Đang làm' },
    { ma: 'da_giao', ten: 'Đã giao' },
    { ma: 'huy', ten: 'Hủy' }
  ];
  // Đi tới 1 bước, lùi 1 bước (bấm nhầm), hoặc hủy khi chưa giao.
  var CHUYEN = {
    moi: ['xac_nhan', 'huy'],
    xac_nhan: ['dang_lam', 'moi', 'huy'],
    dang_lam: ['da_giao', 'xac_nhan', 'huy'],
    da_giao: ['dang_lam'],
    huy: ['moi']
  };
  var NHOM_CHI = ['Thịt, xương', 'Rau, nấm', 'Đậu, giá, mì', 'Gia vị', 'Bao bì, ga', 'Phí giao hàng', 'Khác'];
  var KENH = ['Web', 'Điện thoại', 'Zalo', 'Facebook'];
  var MUC_LAI = 200000;
  var MAX_NOI = 20, MAX_NGAY_TRUOC = 60;
  var MAX_DON_WEB_10P = 300, MAX_DON_1_SDT = 3;

  function loi(msg, truong) { var e = new Error(msg); e.truong = truong || null; e.nghiepVu = true; return e; }
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function gioVN(ms) {
    var d = new Date(ms + 7 * 3600000);
    return { ngay: d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate()),
             gio: p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes()) };
  }
  function laNgay(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return false;
    var d = new Date(s + 'T00:00:00Z');
    return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
  }
  function congNgay(s, n) { return new Date(Date.parse(s + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10); }
  function chuoi(v, max) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max); }
  function soTien(v, truong) {
    var n = Number(v);
    if (v === '' || v == null || !isFinite(n) || n < 0 || n > 1e9 || Math.floor(n) !== n) throw loi('Số tiền chưa đúng.', truong);
    return n;
  }
  function chuanSdt(v) {
    var s = String(v == null ? '' : v).replace(/[\s.\-()]/g, '').replace(/^\+?84(?=\d{9}$)/, '0');
    if (!/^0\d{9}$/.test(s)) throw loi('Số điện thoại cần đủ 10 số, bắt đầu bằng 0.', 'sdt');
    return s;
  }
  function tim(ds, khoa, v) { for (var i = 0; i < ds.length; i++) if (ds[i][khoa] === v) return ds[i]; return null; }
  function can(ctx, quyen) {
    if (!ctx.nguoi) throw loi('Phiên đăng nhập đã hết. Mời đăng nhập lại.', 'dang_nhap');
    if (quyen === 'chu' && ctx.nguoi.quyen !== 'chu') throw loi('Chỉ chủ quán dùng được phần này.', 'quyen');
  }

  function tienHang(don) { return don.mon.reduce(function (t, m) { return t + m.gia_ban * m.so_luong; }, 0); }
  function soNoi(don) { return don.mon.reduce(function (t, m) { return t + m.so_luong; }, 0); }
  // null = có nồi chưa chốt giá vốn, không được coi là 0.
  function giaVonDon(don) {
    var t = 0;
    for (var i = 0; i < don.mon.length; i++) {
      if (typeof don.mon[i].gia_von !== 'number') return null;
      t += don.mon[i].gia_von * don.mon[i].so_luong;
    }
    return t;
  }
  function tongDon(don) { return tienHang(don) + don.phi_ship; }

  // Bản trả ra ngoài: nhân viên không nhận giá vốn, lãi.
  function xemDon(don, quyen) {
    var o = JSON.parse(JSON.stringify(don));
    delete o.req_id;
    o.tien_hang = tienHang(don); o.tong = tongDon(don); o.so_noi = soNoi(don);
    if (quyen === 'chu') {
      var v = giaVonDon(don);
      o.lai_gop = v === null ? null : o.tien_hang - v;
    } else o.mon.forEach(function (m) { delete m.gia_von; });
    return o;
  }

  function taoDon(ctx, p, tuWeb) {
    var db = ctx.db, nay = gioVN(ctx.now), reqId = chuoi(p.req_id, 60);
    if (!reqId) throw loi('Thiếu mã gửi đơn. Mời tải lại trang.');
    var cu = tim(db.don, 'req_id', reqId);
    if (cu) return cu; // bấm gửi 2 lần → trả lại đơn cũ

    var ten = chuoi(p.ten, 80);
    if (ten.length < 2) throw loi('Cho quán xin tên người nhận.', 'ten');
    var sdt = chuanSdt(p.sdt);
    var hinhThuc = p.hinh_thuc === 'lay' ? 'lay' : 'giao';
    var diaChi = hinhThuc === 'giao' ? chuoi(p.dia_chi, 200) : '';
    if (hinhThuc === 'giao' && diaChi.length < 5) throw loi('Cho quán xin địa chỉ giao hàng.', 'dia_chi');
    if (!laNgay(p.ngay_nhan)) throw loi('Chọn ngày nhận.', 'ngay_nhan');
    if (p.ngay_nhan < nay.ngay) throw loi('Ngày nhận đã qua. Mời chọn ngày khác.', 'ngay_nhan');
    if (p.ngay_nhan > congNgay(nay.ngay, MAX_NGAY_TRUOC)) throw loi('Quán nhận đặt trước tối đa ' + MAX_NGAY_TRUOC + ' ngày.', 'ngay_nhan');
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(p.gio_nhan || '')) throw loi('Chọn giờ nhận.', 'gio_nhan');
    if (p.ngay_nhan === nay.ngay && p.gio_nhan <= nay.gio) throw loi('Giờ nhận đã qua. Mời chọn giờ khác.', 'gio_nhan');

    var gop = {};
    (Array.isArray(p.mon) ? p.mon : []).forEach(function (m) {
      var n = Number(m && m.so_luong);
      if (n === 0) return;
      if (!isFinite(n) || n < 0 || Math.floor(n) !== n) throw loi('Số lượng nồi chưa đúng.', 'mon');
      var nl = tim(db.noi, 'ma_noi', m.ma_noi);
      if (!nl || !nl.dang_ban) throw loi('Loại nồi này quán đang tạm hết.', 'mon');
      gop[nl.ma_noi] = (gop[nl.ma_noi] || 0) + n;
    });
    // Giá luôn lấy từ bảng của quán, không tin giá trình duyệt gửi lên.
    var mon = db.noi.filter(function (n) { return gop[n.ma_noi]; }).map(function (n) {
      return { ma_noi: n.ma_noi, ten: n.ten, so_luong: gop[n.ma_noi], gia_ban: n.gia_ban, gia_von: null };
    });
    if (!mon.length) throw loi('Chọn ít nhất 1 nồi lẩu.', 'mon');
    if (soNoi({ mon: mon }) > MAX_NOI) throw loi('Đơn trên ' + MAX_NOI + ' nồi, mời gọi trực tiếp cho quán.', 'mon');

    if (tuWeb) {
      var web = db.don.filter(function (d) { return d.kenh === 'Web' && ctx.now - d.tao_luc < 600000; });
      if (web.length >= MAX_DON_WEB_10P) throw loi('Quán đang nhận nhiều đơn. Mời gọi điện để đặt.');
      if (db.don.filter(function (d) { return d.sdt === sdt && d.trang_thai === 'moi' && d.kenh === 'Web'; }).length >= MAX_DON_1_SDT)
        throw loi('Số này đang có ' + MAX_DON_1_SDT + ' đơn chờ quán gọi. Mời gọi điện nếu cần đặt thêm.', 'sdt');
    }

    var dau = 'LB' + nay.ngay.slice(2).replace(/-/g, '') + '-', max = 0;
    (ctx.ma_da_dung || db.don.map(function (d) { return d.ma; })).forEach(function (m) { if (m.indexOf(dau) === 0) max = Math.max(max, Number(m.slice(dau.length)) || 0); });
    var don = {
      ma: dau + p2(max + 1), req_id: reqId, tao_luc: ctx.now, ngay_dat: nay.ngay, gio_dat: nay.gio,
      kenh: tuWeb ? 'Web' : (KENH.indexOf(p.kenh) > 0 ? p.kenh : 'Điện thoại'),
      ten: ten, sdt: sdt, hinh_thuc: hinhThuc, dia_chi: diaChi,
      ngay_nhan: p.ngay_nhan, gio_nhan: p.gio_nhan, mon: mon,
      phi_ship: tuWeb || hinhThuc === 'lay' ? 0 : soTien(p.phi_ship || 0, 'phi_ship'),
      ghi_chu: chuoi(p.ghi_chu, 300), trang_thai: 'moi', thu: null, phien_ban: 0, nhat_ky: []
    };
    ghi(don, ctx, 'Tạo đơn');
    db.don.push(don);
    return don;
  }
  // Máy khách gửi phien_ban nó đang thấy; người khác đã sửa trước thì từ chối, không đè lên nhau.
  function dungBan(d, p) { if (p.phien_ban != null && Number(p.phien_ban) !== (d.phien_ban || 0)) throw loi('Đơn ' + d.ma + ' vừa được người khác sửa. Mời xem lại rồi thao tác.', 'phien_ban'); }
  function ghi(don, ctx, viec) { don.phien_ban = (don.phien_ban || 0) + 1; don.nhat_ky.push({ luc: ctx.now, ai: ctx.nguoi ? ctx.nguoi.ten : 'Khách', viec: viec }); }
  function layDon(ctx, ma) { var d = tim(ctx.db.don, 'ma', ma); if (!d) throw loi('Không tìm thấy đơn ' + chuoi(ma, 20) + '.'); return d; }
  function tenTT(ma) { return tim(TRANG_THAI, 'ma', ma).ten; }

  function soNgay(ctx, ngay) {
    if (!laNgay(ngay)) throw loi('Chọn ngày.', 'ngay');
    var thu = [], chi = ctx.db.chi.filter(function (c) { return c.ngay === ngay && !c.da_xoa; });
    var r = { ngay: ngay, tien_hang: 0, phi_ship: 0, tien_mat: 0, chuyen_khoan: 0, tong_chi: 0, so_noi: 0, gia_von: 0, noi_thieu_gia_von: 0, theo_noi: {} };
    ctx.db.don.forEach(function (d) {
      if (!d.thu || d.thu.ngay !== ngay) return;
      var h = tienHang(d);
      r.tien_hang += h; r.phi_ship += d.phi_ship; r.so_noi += soNoi(d);
      r[d.thu.cach] += h + d.phi_ship;
      d.mon.forEach(function (m) {
        r.theo_noi[m.ma_noi] = (r.theo_noi[m.ma_noi] || 0) + m.so_luong;
        if (typeof m.gia_von === 'number') r.gia_von += m.gia_von * m.so_luong; else r.noi_thieu_gia_von += m.so_luong;
      });
      thu.push({ ma: d.ma, ten: d.ten, so_noi: soNoi(d), tien_hang: h, phi_ship: d.phi_ship, tong: tongDon(d), cach: d.thu.cach });
    });
    chi.forEach(function (c) { r.tong_chi += c.so_tien; });
    r.tong_thu = r.tien_hang + r.phi_ship;
    r.chenh_lech = r.tong_thu - r.tong_chi;            // tiền vào trừ tiền ra, KHÔNG phải lãi
    r.lai_gop = r.noi_thieu_gia_von ? null : r.tien_hang - r.gia_von; // phí ship không tính vào lãi
    r.thu = thu; r.chi = chi;
    return r;
  }

  var VIEC = {
    'menu': function (ctx) {
      return { noi: ctx.db.noi.map(function (n) {
        return { ma_noi: n.ma_noi, ten: n.ten, gia_ban: n.gia_ban, dang_ban: n.dang_ban, thanh_phan: n.thanh_phan };
      }) };
    },
    'dat-hang': function (ctx, p) {
      if (chuoi(p.website, 10)) throw loi('Không gửi được đơn.'); // ô bẫy bot, người thật không thấy
      var d = taoDon({ db: ctx.db, now: ctx.now, nguoi: null, ma_da_dung: ctx.ma_da_dung }, p, true);
      return { ma: d.ma, tong: tongDon(d), ngay_nhan: d.ngay_nhan, gio_nhan: d.gio_nhan };
    },
    'don-ds': function (ctx) {
      can(ctx); var q = ctx.nguoi.quyen;
      return { don: ctx.db.don.map(function (d) { return xemDon(d, q); }) };
    },
    // Bản demo đọc từ đơn; máy chủ thật đọc từ sheet NhatKy (ApiNoiBo.js), cùng dạng kết quả.
    'don-lich-su': function (ctx, p) { can(ctx); var d = layDon(ctx, p.ma); return { ma: d.ma, dong: d.nhat_ky.map(function (n) { var g = gioVN(n.luc); return { luc: g.ngay + ' ' + g.gio, viec: n.viec, ai: n.ai }; }).reverse() }; },
    'don-tao': function (ctx, p) { can(ctx); return xemDon(taoDon(ctx, p, false), ctx.nguoi.quyen); },
    'don-trang-thai': function (ctx, p) {
      can(ctx); var d = layDon(ctx, p.ma);
      if (d.trang_thai === p.den) return xemDon(d, ctx.nguoi.quyen); dungBan(d, p);
      if ((CHUYEN[d.trang_thai] || []).indexOf(p.den) < 0) throw loi('Đơn đang ở "' + tenTT(d.trang_thai) + '", không chuyển được. Mời tải lại.');
      if (p.den === 'huy' && d.thu) throw loi('Đơn đã thu tiền. Chủ quán cần bỏ thu trước khi hủy.');
      if (p.den === 'xac_nhan' && d.trang_thai === 'moi')
        d.mon.forEach(function (m) { var n = tim(ctx.db.noi, 'ma_noi', m.ma_noi); m.gia_von = n && typeof n.gia_von === 'number' ? n.gia_von : null; });
      ghi(d, ctx, tenTT(d.trang_thai) + ' → ' + tenTT(p.den));
      d.trang_thai = p.den;
      return xemDon(d, ctx.nguoi.quyen);
    },
    'don-ship': function (ctx, p) {
      can(ctx); var d = layDon(ctx, p.ma), v = soTien(p.phi_ship, 'phi_ship');
      if (d.phi_ship === v) return xemDon(d, ctx.nguoi.quyen); dungBan(d, p);
      if (d.thu) throw loi('Đơn đã thu tiền, không sửa phí ship được.');
      if (d.hinh_thuc === 'lay') throw loi('Khách tự đến lấy, không có phí ship.');
      ghi(d, ctx, 'Phí ship ' + d.phi_ship + ' → ' + v); d.phi_ship = v;
      return xemDon(d, ctx.nguoi.quyen);
    },
    'don-thu': function (ctx, p) {
      can(ctx, 'chu'); var d = layDon(ctx, p.ma);
      if (!!p.bo === !!d.thu) dungBan(d, p);
      if (p.bo) { if (d.thu) { ghi(d, ctx, 'Bỏ thu tiền'); d.thu = null; } return xemDon(d, 'chu'); }
      if (d.thu) return xemDon(d, 'chu');
      if (d.trang_thai === 'moi' || d.trang_thai === 'huy') throw loi('Xác nhận đơn trước khi thu tiền.');
      if (p.cach !== 'tien_mat' && p.cach !== 'chuyen_khoan') throw loi('Chọn tiền mặt hoặc chuyển khoản.');
      d.thu = { ngay: gioVN(ctx.now).ngay, luc: ctx.now, cach: p.cach };
      ghi(d, ctx, 'Thu ' + tongDon(d) + (p.cach === 'tien_mat' ? ' tiền mặt' : ' chuyển khoản'));
      return xemDon(d, 'chu');
    },
    'phieu-can': function (ctx, p) {
      can(ctx); var d = layDon(ctx, p.ma);
      return { ma: d.ma, noi: d.mon.map(function (m) {
        return { ten: m.ten, so_luong: m.so_luong, dong: ctx.db.dinh_luong.filter(function (x) { return x.ma_noi === m.ma_noi; })
          .map(function (x) { return { ten: x.ten, luong: x.luong, don_vi: x.don_vi, da_duyet: !!x.da_duyet }; }) };
      }) };
    },
    'so-ngay': function (ctx, p) { can(ctx, 'chu'); return soNgay(ctx, p.ngay); },
    'chi-them': function (ctx, p) {
      can(ctx, 'chu');
      var id = chuoi(p.req_id, 60); if (!id) throw loi('Thiếu mã gửi. Mời tải lại trang.');
      var cu = tim(ctx.db.chi, 'id', id); if (cu) return cu;
      if (!laNgay(p.ngay)) throw loi('Chọn ngày.', 'ngay');
      if (p.ngay > gioVN(ctx.now).ngay) throw loi('Ngày chi chưa tới.', 'ngay');
      if (NHOM_CHI.indexOf(p.nhom) < 0) throw loi('Chọn nhóm chi.', 'nhom');
      var t = soTien(p.so_tien, 'so_tien'); if (!t) throw loi('Nhập số tiền lớn hơn 0.', 'so_tien');
      var c = { id: id, ngay: p.ngay, nhom: p.nhom, so_tien: t, noi_dung: chuoi(p.noi_dung, 120), cach: p.cach === 'chuyen_khoan' ? 'chuyen_khoan' : 'tien_mat', ai: ctx.nguoi.ten, luc: ctx.now, da_xoa: false };
      ctx.db.chi.push(c); return c;
    },
    'chi-xoa': function (ctx, p) {
      can(ctx, 'chu'); var c = tim(ctx.db.chi, 'id', p.id);
      if (!c) throw loi('Không tìm thấy khoản chi.');
      if (c.da_xoa !== !p.khoi_phuc) { c.da_xoa = !p.khoi_phuc; c.phien_ban = (c.phien_ban || 0) + 1; } return c; // xóa mềm, giữ dòng để tra lại
    },
    'tong-quan': function (ctx, p) {
      can(ctx, 'chu');
      if (!laNgay(p.den)) throw loi('Chọn ngày.', 'ngay');
      var so = p.so_ngay === 30 ? 30 : 7, ngay = [], t = { tien_hang: 0, tong_thu: 0, tong_chi: 0, so_noi: 0, lai_gop: 0, noi_thieu_gia_von: 0, theo_noi: {} };
      for (var i = so - 1; i >= 0; i--) {
        var s = soNgay(ctx, congNgay(p.den, -i));
        ngay.push({ ngay: s.ngay, tien_hang: s.tien_hang, tong_chi: s.tong_chi, so_noi: s.so_noi });
        t.tien_hang += s.tien_hang; t.tong_thu += s.tong_thu; t.tong_chi += s.tong_chi; t.so_noi += s.so_noi;
        t.noi_thieu_gia_von += s.noi_thieu_gia_von; t.lai_gop += s.tien_hang - s.gia_von;
        Object.keys(s.theo_noi).forEach(function (k) { t.theo_noi[k] = (t.theo_noi[k] || 0) + s.theo_noi[k]; });
      }
      if (t.noi_thieu_gia_von) t.lai_gop = null;
      return { tong: t, ngay: ngay, muc_lai: MUC_LAI, noi: ctx.db.noi.map(function (n) {
        var co = typeof n.gia_von === 'number', lai = co ? n.gia_ban - n.gia_von : null;
        return { ma_noi: n.ma_noi, ten: n.ten, gia_ban: n.gia_ban, gia_von: co ? n.gia_von : null, lai: lai, dat: co ? lai >= MUC_LAI : null, du_phong: !n.da_duyet };
      }) };
    }
  };

  function xuLy(action, payload, ctx) {
    if (!Object.prototype.hasOwnProperty.call(VIEC, action)) throw loi('Không có chức năng này.');
    return VIEC[action](ctx, payload || {});
  }
  return { xuLy: xuLy, gioVN: gioVN, congNgay: congNgay, TRANG_THAI: TRANG_THAI, CHUYEN: CHUYEN, NHOM_CHI: NHOM_CHI, KENH: KENH, MUC_LAI: MUC_LAI };
})();
if (typeof module !== 'undefined') module.exports = LauBoCore;
