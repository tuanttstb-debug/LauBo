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
  var DON_VI = ['g', 'kg', 'phần', 'bộ', 'cái', 'lít'];
  var MAX_NOI = 20, MAX_NGAY_TRUOC = 60, MAX_NGAY_LUI = 45, MAX_PHAN = 20, MAX_MON_THEM = 40;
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
  // Lượng: '1.500' là một nghìn rưỡi, '0,5' và '0.5' là nửa. Trống = null.
  function soLuong(v, truong) {
    if (v === '' || v == null) return null;
    var s = String(v).trim(); s = /^[1-9]\d{0,2}(\.\d{3})+$/.test(s) && typeof v === 'string' ? s.replace(/\./g, '') : s.replace(',', '.');
    var n = /^\d+(\.\d{1,2})?$/.test(s) ? Number(s) : NaN;
    if (!(n >= 0 && n <= 100000)) throw loi('Định lượng chưa đúng.', truong);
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

  // Đơn trước v0.4.0 không có mục "them".
  function doThem(don) { return don.them || []; }
  function cong(ds) { return ds.reduce(function (t, m) { return t + m.gia_ban * m.so_luong; }, 0); }
  function tienThem(don) { return cong(doThem(don)); }
  function tienHang(don) { return cong(don.mon) + tienThem(don); } // giá set + đồ gọi thêm
  function soNoi(don) { return don.mon.reduce(function (t, m) { return t + m.so_luong; }, 0); }
  // null = có nồi hoặc đồ thêm chưa có giá vốn, không được coi là 0.
  function giaVonDon(don) {
    var t = 0, ds = don.mon.concat(doThem(don));
    for (var i = 0; i < ds.length; i++) {
      if (typeof ds[i].gia_von !== 'number') return null;
      t += ds[i].gia_von * ds[i].so_luong;
    }
    return t;
  }
  function tongDon(don) { return tienHang(don) + don.phi_ship; }

  // Bản trả ra ngoài: nhân viên không nhận giá vốn, lãi.
  function xemDon(don, quyen) {
    var o = JSON.parse(JSON.stringify(don));
    delete o.req_id;
    o.them = o.them || []; o.tien_them = tienThem(don); o.tien_hang = tienHang(don); o.tong = tongDon(don); o.so_noi = soNoi(don);
    if (quyen === 'chu') {
      var v = giaVonDon(don);
      o.lai_gop = v === null ? null : o.tien_hang - v;
    } else o.mon.concat(o.them).forEach(function (m) { delete m.gia_von; });
    return o;
  }

  function choSet(g, maNoi) { return !g.set || g.set.indexOf(maNoi) >= 0; } // chủ quán chọn món nào gọi thêm được với set nào
  function timThem(ds, ma, maNoi) { return ds.filter(function (x) { return x.ma === ma && (x.ma_noi || '') === maNoi; })[0] || null; }
  // ds = [{ma, ma_noi, so_luong}], mon = các nồi trong đơn. Giá lấy từ bảng của quán. Dòng đã có trong đơn (cu) giữ giá đã báo khách.
  function gopThem(ctx, ds, cu, mon) {
    var ra = []; cu = cu || [];
    (Array.isArray(ds) ? ds : []).forEach(function (m) {
      var n = Number(m && m.so_luong), ma = String(m && m.ma);
      if (n === 0) return;
      if (!isFinite(n) || n < 0 || Math.floor(n) !== n) throw loi('Số phần gọi thêm chưa đúng.', 'mon');
      var noi = String(m.ma_noi || ''), g = tim(ctx.db.goi_them || [], 'ma', ma);
      if (!noi && g && !timThem(cu, ma, '')) mon.some(function (x) { if (choSet(g, x.ma_noi)) noi = x.ma_noi; return noi; }); // trang cũ chưa gửi ma_noi: gắn vào nồi đầu tiên nhận món này
      if (noi && !tim(mon, 'ma_noi', noi)) throw loi('Đồ gọi thêm đang gắn với nồi không có trong đơn.', 'mon');
      var co = timThem(ra, ma, noi); if (co) { co.so_luong += n; return; }
      ra.push({ ma: ma, ma_noi: noi, so_luong: n });
    });
    return ra.map(function (m) {
      if (m.so_luong > MAX_PHAN) throw loi('Mỗi món gọi thêm tối đa ' + MAX_PHAN + ' phần.', 'mon');
      var c = timThem(cu, m.ma, m.ma_noi), g = tim(ctx.db.goi_them || [], 'ma', m.ma), ban = g && g.dang_ban && choSet(g, m.ma_noi);
      if (!ban && !(c && m.so_luong <= c.so_luong)) throw loi('Món gọi thêm này quán đang tạm hết.', 'mon');
      if (c) { c = JSON.parse(JSON.stringify(c)); c.so_luong = m.so_luong; return c; }
      return { ma: g.ma, ma_noi: m.ma_noi, ten_noi: tim(mon, 'ma_noi', m.ma_noi).ten, ten: g.ten, luong: g.luong, don_vi: g.don_vi, so_luong: m.so_luong, gia_ban: g.gia_ban, gia_von: null };
    });
  }
  function chotVonNoi(ctx, m) { var n = tim(ctx.db.noi, 'ma_noi', m.ma_noi); m.gia_von = n && typeof n.gia_von === 'number' ? n.gia_von : null; }
  function chotVonThem(ctx, m) { var g = tim(ctx.db.goi_them || [], 'ma', m.ma); m.gia_von = g && typeof g.gia_von === 'number' ? g.gia_von : null; }
  function tenThem(m) { return m.ten + ' ' + String(m.luong).replace('.', ',') + ' ' + m.don_vi + (m.ten_noi ? ' (' + m.ten_noi + ')' : ''); }

  function taoDon(ctx, p, tuWeb) {
    var db = ctx.db, nay = gioVN(ctx.now), reqId = chuoi(p.req_id, 60);
    if (!reqId) throw loi('Thiếu mã gửi đơn. Mời tải lại trang.');
    var cu = tim(db.don, 'req_id', reqId);
    if (cu) return cu; // bấm gửi 2 lần → trả lại đơn cũ

    var ten = chuoi(p.ten, 80);
    if (ten.length < 2) throw loi('Cho quán xin tên người nhận.', 'ten');
    // Quán tự nhập (tuWeb = false): ghi được đơn đã giao ngày trước, bỏ trống được SĐT. Trang khách vẫn chặn ngày đã qua.
    var xong = !tuWeb && p.xong === true, cach = xong && p.thu ? p.thu : null;
    if (cach) { can(ctx, 'chu'); if (cach !== 'tien_mat' && cach !== 'chuyen_khoan') throw loi('Chọn tiền mặt hoặc chuyển khoản.'); }
    var sdt = tuWeb || chuoi(p.sdt, 20) ? chuanSdt(p.sdt) : '';
    var hinhThuc = p.hinh_thuc === 'lay' ? 'lay' : 'giao';
    var diaChi = hinhThuc === 'giao' ? chuoi(p.dia_chi, 200) : '';
    if (hinhThuc === 'giao' && !xong && diaChi.length < 5) throw loi('Cho quán xin địa chỉ giao hàng.', 'dia_chi');
    if (!laNgay(p.ngay_nhan)) throw loi('Chọn ngày nhận.', 'ngay_nhan');
    if (tuWeb && p.ngay_nhan < nay.ngay) throw loi('Ngày nhận đã qua. Mời chọn ngày khác.', 'ngay_nhan');
    if (p.ngay_nhan < congNgay(nay.ngay, -MAX_NGAY_LUI)) throw loi('Chỉ nhập lùi được tối đa ' + MAX_NGAY_LUI + ' ngày.', 'ngay_nhan');
    if (!xong && p.ngay_nhan < nay.ngay) throw loi('Ngày nhận đã qua. Chọn "Đã giao rồi" hoặc đổi ngày nhận.', 'ngay_nhan');
    if (xong && p.ngay_nhan > nay.ngay) throw loi('Chưa tới ngày nhận nên chưa ghi là đã giao được.', 'ngay_nhan');
    if (p.ngay_nhan > congNgay(nay.ngay, MAX_NGAY_TRUOC)) throw loi('Quán nhận đặt trước tối đa ' + MAX_NGAY_TRUOC + ' ngày.', 'ngay_nhan');
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(p.gio_nhan || '')) throw loi('Chọn giờ nhận.', 'gio_nhan');
    if (tuWeb && p.ngay_nhan === nay.ngay && p.gio_nhan <= nay.gio) throw loi('Giờ nhận đã qua. Mời chọn giờ khác.', 'gio_nhan');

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

    var them = gopThem(ctx, p.them, null, mon);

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
      ngay_nhan: p.ngay_nhan, gio_nhan: p.gio_nhan, mon: mon, them: them,
      phi_ship: tuWeb || hinhThuc === 'lay' ? 0 : soTien(p.phi_ship || 0, 'phi_ship'),
      ghi_chu: chuoi(p.ghi_chu, 300), trang_thai: xong ? 'da_giao' : !tuWeb && p.da_chot === true ? 'xac_nhan' : 'moi', thu: null, phien_ban: 0, nhat_ky: []
    };
    if (don.trang_thai !== 'moi') { don.mon.forEach(function (m) { chotVonNoi(ctx, m); }); don.them.forEach(function (m) { chotVonThem(ctx, m); }); }
    if (cach) don.thu = { ngay: don.ngay_nhan, luc: ctx.now, cach: cach }; // tiền vào sổ ngày giao, không phải ngày nhập
    ghi(don, ctx, (xong ? 'Nhập đơn đã giao ' + don.ngay_nhan.split('-').reverse().join('/') : 'Tạo đơn') + (cach ? ', thu ' + tongDon(don) + (cach === 'tien_mat' ? ' tiền mặt' : ' chuyển khoản') : ''));
    db.don.push(don);
    return don;
  }
  // Máy khách gửi phien_ban nó đang thấy; người khác đã sửa trước thì từ chối, không đè lên nhau.
  function dungBan(d, p) { if (p.phien_ban != null && Number(p.phien_ban) !== (d.phien_ban || 0)) throw loi('Đơn ' + d.ma + ' vừa được người khác sửa. Mời xem lại rồi thao tác.', 'phien_ban'); }
  function ghi(don, ctx, viec) { don.phien_ban = (don.phien_ban || 0) + 1; don.nhat_ky.push({ luc: ctx.now, ai: ctx.nguoi ? ctx.nguoi.ten : 'Khách', viec: viec }); }
  function layDon(ctx, ma) { var d = tim(ctx.db.don, 'ma', ma); if (!d) throw loi('Không tìm thấy đơn ' + chuoi(ma, 20) + '.'); return d; }
  function tenTT(ma) { return tim(TRANG_THAI, 'ma', ma).ten; }

  // Doanh thu tính ngay khi đặt, chưa xác nhận hay chưa thu tiền cũng tính, chỉ đơn hủy mới trừ ra.
  // Vào sổ ngày đặt; đơn cũ nhập bù (ngày nhận trước ngày nhập) vào sổ ngày nhận.
  function ngayDoanhThu(d) { return d.ngay_nhan < d.ngay_dat ? d.ngay_nhan : d.ngay_dat; }
  // Đơn "Mới" chưa chốt giá vốn: tạm lấy giá vốn hiện tại để ước lãi.
  function vonTam(ctx, d, m) {
    if (typeof m.gia_von === 'number' || d.trang_thai !== 'moi') return m.gia_von;
    var g = m.ma ? tim(ctx.db.goi_them || [], 'ma', m.ma) : tim(ctx.db.noi, 'ma_noi', m.ma_noi); return g ? g.gia_von : null;
  }
  function soNgay(ctx, ngay) {
    if (!laNgay(ngay)) throw loi('Chọn ngày.', 'ngay');
    var thu = [], chi = ctx.db.chi.filter(function (c) { return c.ngay === ngay && !c.da_xoa; });
    var r = { ngay: ngay, tien_hang: 0, phi_ship: 0, tien_mat: 0, chuyen_khoan: 0, chua_ro: 0, chua_thu: 0, don_chua_thu: 0, don_moi: 0, tong_chi: 0, so_noi: 0, tien_them: 0, gia_von: 0, noi_thieu_gia_von: 0, theo_noi: {} };
    ctx.db.don.forEach(function (d) {
      if (d.trang_thai === 'huy' || ngayDoanhThu(d) !== ngay) return;
      var h = tienHang(d);
      r.tien_hang += h; r.phi_ship += d.phi_ship; r.so_noi += soNoi(d); r.tien_them += tienThem(d);
      if (d.thu) r[d.thu.cach] += h + d.phi_ship; else { r.chua_thu += h + d.phi_ship; r.don_chua_thu++; }
      if (d.trang_thai === 'moi') r.don_moi++;
      d.mon.forEach(function (m) {
        r.theo_noi[m.ma_noi] = (r.theo_noi[m.ma_noi] || 0) + m.so_luong;
      });
      d.mon.concat(doThem(d)).forEach(function (m) {
        var v = vonTam(ctx, d, m); if (typeof v === 'number') r.gia_von += v * m.so_luong; else r.noi_thieu_gia_von += m.so_luong;
      });
      thu.push({ ma: d.ma, ten: d.ten, so_noi: soNoi(d), tien_hang: h, phi_ship: d.phi_ship, tong: tongDon(d), da_thu: !!d.thu, moi: d.trang_thai === 'moi', cach: d.thu ? d.thu.cach : 'chua_ro' }); // cach luôn có để trang bản cũ không lỗi
    });
    chi.forEach(function (c) { r.tong_chi += c.so_tien; });
    r.tong_thu = r.tien_hang + r.phi_ship;
    r.chenh_lech = r.tong_thu - r.tong_chi;            // doanh thu trừ tiền ra, KHÔNG phải lãi
    r.lai_gop = r.noi_thieu_gia_von ? null : r.tien_hang - r.gia_von; // phí ship không tính vào lãi
    r.thu = thu; r.chi = chi;
    return r;
  }

  function dongCua(ctx, maNoi) { return (ctx.db.dinh_luong || []).filter(function (x) { return x.ma_noi === maNoi; }).map(function (x) { return { ten: x.ten, luong: x.luong, don_vi: x.don_vi, da_duyet: !!x.da_duyet }; }); }
  function gonThem(m) { return { ma: m.ma, ma_noi: m.ma_noi || '', ten_noi: m.ten_noi || '', ten: m.ten, luong: m.luong, don_vi: m.don_vi, gia_ban: m.gia_ban, so_luong: m.so_luong }; }
  // Mọi món còn chọn được cho đơn: từng nồi trong đơn × món chủ quán cho gọi thêm với nồi đó.
  function chonThem(ctx, d) {
    var ra = doThem(d).map(gonThem);
    d.mon.forEach(function (n) { (ctx.db.goi_them || []).forEach(function (g) {
      if (!g.dang_ban || !choSet(g, n.ma_noi) || timThem(ra, g.ma, n.ma_noi)) return;
      var x = gonThem(g); x.ma_noi = n.ma_noi; x.ten_noi = n.ten; x.so_luong = 0; ra.push(x);
    }); });
    return ra;
  }
  function thucDon(ctx) {
    var chu = ctx.nguoi.quyen === 'chu';
    return { noi: ctx.db.noi.map(function (n) { return { ma_noi: n.ma_noi, ten: n.ten, gia_ban: n.gia_ban, dang_ban: n.dang_ban, dong: dongCua(ctx, n.ma_noi) }; }),
      goi_them: (ctx.db.goi_them || []).map(function (g) { var o = JSON.parse(JSON.stringify(g)); if (!chu) delete o.gia_von; return o; }) };
  }

  var VIEC = {
    'menu': function (ctx) {
      // Công khai: chỉ định lượng chủ quán đã duyệt, không bao giờ có giá vốn.
      return { noi: ctx.db.noi.map(function (n) {
        return { ma_noi: n.ma_noi, ten: n.ten, gia_ban: n.gia_ban, dang_ban: n.dang_ban, thanh_phan: n.thanh_phan,
          dinh_luong: dongCua(ctx, n.ma_noi).filter(function (x) { return x.da_duyet && x.luong > 0; }).map(function (x) { return { ten: x.ten, luong: x.luong, don_vi: x.don_vi }; }) };
      }), goi_them: (ctx.db.goi_them || []).filter(function (g) { return g.dang_ban && (!g.set || g.set.length); }).map(function (g) { return { ma: g.ma, ten: g.ten, luong: g.luong, don_vi: g.don_vi, gia_ban: g.gia_ban, set: g.set }; }) };
    },
    'dat-hang': function (ctx, p) {
      if (chuoi(p.website, 10)) throw loi('Không gửi được đơn.'); // ô bẫy bot, người thật không thấy
      var d = taoDon({ db: ctx.db, now: ctx.now, nguoi: null, ma_da_dung: ctx.ma_da_dung }, p, true);
      return { ma: d.ma, tong: tongDon(d), ngay_nhan: d.ngay_nhan, gio_nhan: d.gio_nhan };
    },
    // Khách tự tra đơn: phải đúng cả mã đơn lẫn SĐT. Không trả tên, địa chỉ, giá vốn.
    'tra-don': function (ctx, p) {
      var sdt = chuanSdt(p.sdt), d = tim(ctx.db.don, 'ma', chuoi(p.ma, 20).toUpperCase());
      if (!d || d.sdt !== sdt) throw loi('Chưa tìm thấy đơn. Mời kiểm tra lại mã đơn và số điện thoại.', 'tra');
      return { ma: d.ma, trang_thai: d.trang_thai, hinh_thuc: d.hinh_thuc, ngay_nhan: d.ngay_nhan, gio_nhan: d.gio_nhan, phi_ship: d.phi_ship, tong: tongDon(d), da_thu: !!d.thu,
        mon: d.mon.map(function (m) { return { ten: m.ten, so_luong: m.so_luong }; }).concat(doThem(d).map(function (m) { return { ten: 'Thêm ' + tenThem(m), so_luong: m.so_luong }; })) };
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
        d.mon.forEach(function (m) { chotVonNoi(ctx, m); });
      if (p.den === 'xac_nhan' && d.trang_thai === 'moi') doThem(d).forEach(function (m) { chotVonThem(ctx, m); });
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
    // Gửi cả danh sách đồ thêm mong muốn, không gửi phần chênh: bấm lặp không cộng dồn.
    'don-them': function (ctx, p) {
      can(ctx); var d = layDon(ctx, p.ma), cu = doThem(d), moi = gopThem(ctx, p.them, cu, d.mon);
      var gon = function (ds) { return JSON.stringify(ds.map(function (m) { return m.ma + ':' + (m.ma_noi || '') + ':' + m.so_luong; }).sort()); };
      if (gon(cu) === gon(moi)) return xemDon(d, ctx.nguoi.quyen); dungBan(d, p);
      if (d.thu) throw loi('Đơn đã thu tiền. Chủ quán cần bỏ thu trước khi sửa đồ gọi thêm.');
      if (d.trang_thai === 'huy') throw loi('Đơn đã hủy, không sửa đồ gọi thêm được.');
      if (d.trang_thai !== 'moi') moi.forEach(function (m) { if (!timThem(cu, m.ma, m.ma_noi || '')) chotVonThem(ctx, m); });
      d.them = moi;
      ghi(d, ctx, 'Gọi thêm: ' + (moi.map(function (m) { return m.so_luong + ' × ' + tenThem(m); }).join(', ') || 'bỏ hết'));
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
      return { ma: d.ma, noi: d.mon.map(function (m) { return { ten: m.ten, so_luong: m.so_luong, dong: dongCua(ctx, m.ma_noi) }; }),
        them: doThem(d).map(gonThem),
        chon: chonThem(ctx, d) };
    },
    'thuc-don': function (ctx) { can(ctx); return thucDon(ctx); },
    // Sửa cả bảng định lượng của 1 set. cu_*: số máy khách đang thấy, khác số hiện tại thì từ chối.
    'dinh-luong-luu': function (ctx, p) {
      can(ctx, 'chu'); if (!tim(ctx.db.noi, 'ma_noi', p.ma_noi)) throw loi('Không tìm thấy set này.');
      (Array.isArray(p.dong) ? p.dong : []).forEach(function (m) {
        var ds = ctx.db.dinh_luong.filter(function (x) { return x.ma_noi === p.ma_noi && x.ten === m.ten; }), x = ds[0];
        if (ds.length !== 1) throw loi('Dòng "' + chuoi(m.ten, 40) + '" không có hoặc bị trùng trong sheet DinhLuong.');
        var v = soLuong(m.luong), duyet = !!m.da_duyet;
        if (duyet && !v) throw loi('Nhập lượng ' + x.ten + ' trước khi cho khách xem.');
        if (x.luong === v && !!x.da_duyet === duyet) return;
        if (soLuong(m.cu_luong) !== x.luong || !!m.cu_duyet !== !!x.da_duyet) throw loi('Định lượng vừa được sửa ở máy khác. Mời đóng rồi mở lại.', 'phien_ban');
        x.luong = v; x.da_duyet = duyet;
      });
      return thucDon(ctx);
    },
    // Không có ma = món mới (mã sinh từ req_id nên gửi lại không ra 2 món). Không xóa, chỉ ngừng bán: đơn cũ còn trỏ tới.
    'goi-them-luu': function (ctx, p) {
      can(ctx, 'chu'); var ds = ctx.db.goi_them, req = chuoi(p.req_id, 60); if (!req) throw loi('Thiếu mã gửi. Mời tải lại trang.');
      var ten = chuoi(p.ten, 40), luong = soLuong(p.luong, 'luong'), ban = soTien(p.gia_ban, 'gia_ban'), von = p.gia_von === '' || p.gia_von == null ? null : soTien(p.gia_von, 'gia_von');
      if (ten.length < 2) throw loi('Nhập tên món.', 'ten');
      if (!luong) throw loi('Nhập lượng của 1 phần.', 'luong');
      if (DON_VI.indexOf(p.don_vi) < 0) throw loi('Chọn đơn vị.', 'don_vi');
      if (!ban) throw loi('Nhập giá bán lớn hơn 0.', 'gia_ban');
      var ma = p.ma ? String(p.ma) : 'T-' + req, g = tim(ds, 'ma', ma);
      if (p.ma && !g) throw loi('Không tìm thấy món này. Mời tải lại.');
      if (ds.some(function (x) { return x.ma !== ma && x.ten.toLowerCase() === ten.toLowerCase() && x.luong === luong && x.don_vi === p.don_vi; })) throw loi('Đã có món ' + ten + ' cùng định lượng này.', 'ten');
      var set = ctx.db.noi.map(function (n) { return n.ma_noi; }); // không gửi set: món mới bán với mọi set, món cũ giữ nguyên
      if (Array.isArray(p.set)) set = set.filter(function (x) { return p.set.indexOf(x) >= 0; }); else if (g && g.set) set = g.set;
      var moi = { ma: ma, ten: ten, luong: luong, don_vi: p.don_vi, gia_ban: ban, gia_von: von, dang_ban: !!p.dang_ban, set: set };
      if (!g) { if (ds.length >= MAX_MON_THEM) throw loi('Tối đa ' + MAX_MON_THEM + ' món gọi thêm.'); moi.phien_ban = 1; ds.push(moi); return thucDon(ctx); }
      if (Object.keys(moi).every(function (k) { return JSON.stringify(g[k]) === JSON.stringify(moi[k]); })) return thucDon(ctx);
      if (p.ma && Number(p.phien_ban) !== g.phien_ban) throw loi('Món này vừa được sửa ở máy khác. Mời đóng rồi mở lại.', 'phien_ban');
      Object.keys(moi).forEach(function (k) { g[k] = moi[k]; }); g.phien_ban++;
      return thucDon(ctx);
    },
    // Cài đặt 1 set: chon = bật/tắt món có sẵn cho set này (cu = máy khách đang thấy), moi = món tạo nhanh, bán riêng với set này.
    'set-luu': function (ctx, p) {
      can(ctx, 'chu'); if (!tim(ctx.db.noi, 'ma_noi', p.ma_noi)) throw loi('Không tìm thấy set này.');
      var req = chuoi(p.req_id, 50); if (!req) throw loi('Thiếu mã gửi. Mời tải lại trang.');
      (Array.isArray(p.chon) ? p.chon : []).forEach(function (c) {
        var g = tim(ctx.db.goi_them, 'ma', String(c.ma)); if (!g) throw loi('Không tìm thấy món này. Mời tải lại.');
        var co = choSet(g, p.ma_noi); if (co === !!c.bat) return;
        if (co !== !!c.cu) throw loi('Món ' + g.ten + ' vừa được sửa ở máy khác. Mời đóng rồi mở lại.', 'phien_ban');
        g.set = ctx.db.noi.map(function (n) { return n.ma_noi; }).filter(function (x) { return x === p.ma_noi ? c.bat : choSet(g, x); }); g.phien_ban++;
      });
      (Array.isArray(p.moi) ? p.moi : []).forEach(function (m, i) {
        try { VIEC['goi-them-luu'](ctx, { req_id: req + '-' + i, ten: m.ten, luong: m.luong, don_vi: m.don_vi, gia_ban: m.gia_ban, gia_von: m.gia_von, dang_ban: true, set: [p.ma_noi], phien_ban: null }); }
        catch (e) { if (e.nghiepVu) e.message = chuoi(m.ten, 40) + ': ' + e.message; throw e; }
      });
      return thucDon(ctx);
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
      var so = p.so_ngay === 30 ? 30 : 7, ngay = [], t = { tien_hang: 0, tong_thu: 0, tong_chi: 0, so_noi: 0, lai_gop: 0, noi_thieu_gia_von: 0, theo_noi: {}, tien_them: 0 };
      for (var i = so - 1; i >= 0; i--) {
        var s = soNgay(ctx, congNgay(p.den, -i));
        ngay.push({ ngay: s.ngay, tien_hang: s.tien_hang, tong_chi: s.tong_chi, so_noi: s.so_noi });
        t.tien_hang += s.tien_hang; t.tong_thu += s.tong_thu; t.tong_chi += s.tong_chi; t.so_noi += s.so_noi;
        t.tien_them += s.tien_them; t.noi_thieu_gia_von += s.noi_thieu_gia_von; t.lai_gop += s.tien_hang - s.gia_von;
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
  return { xuLy: xuLy, gioVN: gioVN, congNgay: congNgay, TRANG_THAI: TRANG_THAI, CHUYEN: CHUYEN, NHOM_CHI: NHOM_CHI, KENH: KENH, MUC_LAI: MUC_LAI, MAX_NGAY_LUI: MAX_NGAY_LUI, DON_VI: DON_VI, tienHang: tienHang, tongDon: tongDon, tenThem: tenThem };
})();
if (typeof module !== 'undefined') module.exports = LauBoCore;
