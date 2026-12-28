var HAN_PHIEN = 7 * 86400000, SAI_TOI_DA = 5;
function hex_(b) { return b.map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join(''); }
function biMat_() { var s = PropertiesService.getScriptProperties().getProperty('BI_MAT'); if (!s) throw new Error('Chưa chạy caiDat'); return s; }
function hmac_(s, k) { return hex_(Utilities.computeHmacSha256Signature(s, k || biMat_(), Utilities.Charset.UTF_8)); }
function bam_(mk, muoi) { var k = biMat_(), h = muoi + ':' + mk; for (var i = 0; i < 300; i++) h = hmac_(muoi + h, k); return h; }
function bang_(a, b) { a = String(a); b = String(b); if (a.length !== b.length) return false; var k = 0; for (var i = 0; i < a.length; i++) k |= a.charCodeAt(i) ^ b.charCodeAt(i); return k === 0; }
// Đệm 60 giây: đổi mật khẩu hoặc tắt tài khoản trong Sheet có hiệu lực sau tối đa 1 phút.
function taiKhoan_(tk) { return qua_('taikhoan', 60, function () { return dong_('TaiKhoan').map(function (r) { return [String(r[0]).toLowerCase(), String(r[1]), String(r[2]), String(r[3]), String(r[4]), dung_(r[5])]; }); }).filter(function (r) { return r[0] === tk && r[5]; })[0] || null; }
function dangNhap_(p) {
  var tk = String(p.tk || '').trim().toLowerCase().slice(0, 40), n = nho_(), kh = 'sai:' + tk, sai = Number(n.get(kh) || 0);
  if (sai >= SAI_TOI_DA) throw loi_('Sai mật khẩu quá ' + SAI_TOI_DA + ' lần. Mời thử lại sau 10 phút.');
  var r = taiKhoan_(tk);
  if (!r || !bang_(bam_(String(p.mk || '').slice(0, 100), r[3]), r[4])) { n.put(kh, String(sai + 1), 600); throw loi_('Sai tài khoản hoặc mật khẩu.'); }
  n.remove(kh);
  try { khoa_(function () { themDong_('NhatKy', [[luc_(), '', 'nội bộ', 'Đăng nhập', '', r[1], 0, '']]); }, 3000); } catch (e) { console.error('Không ghi được nhật ký đăng nhập: ' + e); }
  return taoPhien_(tk, r);
}
function taoPhien_(tk, r) {
  var than = Utilities.base64EncodeWebSafe(JSON.stringify({ u: tk, het: Date.now() + HAN_PHIEN, v: String(r[4]).slice(0, 12) }), Utilities.Charset.UTF_8);
  return { token: than + '.' + hmac_('phien:' + than), tk: tk, ten: String(r[1]), quyen: r[2] === 'chu' ? 'chu' : 'nhanvien' };
}
function nguoiTuToken_(token) {
  var p = String(token || '').split('.');
  if (p.length !== 2 || !bang_(hmac_('phien:' + p[0]), p[1])) return null;
  var d = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(p[0])).getDataAsString());
  if (!(d.het > Date.now())) return null;
  var r = taiKhoan_(d.u);
  return r && r[4].slice(0, 12) === d.v ? { tk: d.u, ten: r[1], quyen: r[2] === 'chu' ? 'chu' : 'nhanvien' } : null;
}

// ===== Tài khoản. Đổi mật khẩu hoặc khóa thì mọi máy đang đăng nhập tài khoản đó bị thoát. =====
function mkMoi_(tk, mk) {
  mk = String(mk || '');
  if (mk.length < 8 || mk.length > 100) throw loi_('Mật khẩu mới cần ít nhất 8 ký tự.', 'moi');
  if (mk.toLowerCase() === tk) throw loi_('Mật khẩu không được trùng tên tài khoản.', 'moi');
  var m = Utilities.getUuid(); return [m, bam_(mk, m)];
}
function chiChu_(nguoi) { if (nguoi.quyen !== 'chu') throw loi_('Chỉ chủ quán dùng được phần này.', 'quyen'); }
function doiMatKhau_(p, nguoi) {
  var n = nho_(), kh = 'sai:' + nguoi.tk, sai = Number(n.get(kh) || 0), r = taiKhoan_(nguoi.tk);
  if (sai >= SAI_TOI_DA) throw loi_('Sai mật khẩu quá ' + SAI_TOI_DA + ' lần. Mời thử lại sau 10 phút.');
  if (!r || !bang_(bam_(String(p.cu || '').slice(0, 100), r[3]), r[4])) { n.put(kh, String(sai + 1), 600); throw loi_('Mật khẩu hiện tại chưa đúng.', 'cu'); }
  n.remove(kh); var moi = mkMoi_(nguoi.tk, p.moi);
  return taoPhien_(nguoi.tk, ghiTaiKhoan_('Đổi mật khẩu', p.req_id, nguoi.ten, nguoi.tk, function (d) { if (!d) throw loi_('Không tìm thấy tài khoản.'); d[3] = moi[0]; d[4] = moi[1]; return d; }));
}
function dsTaiKhoan_(p, nguoi) {
  chiChu_(nguoi);
  return { ds: dong_('TaiKhoan').map(function (r) { var tk = String(r[0]).toLowerCase(); return { tk: tk, ten: String(r[1]), quyen: r[2] === 'chu' ? 'chu' : 'nhanvien', dang_dung: dung_(r[5]), minh: tk === nguoi.tk }; }) };
}
function themTaiKhoan_(p, nguoi) {
  chiChu_(nguoi);
  var tk = String(p.tk || '').trim().toLowerCase(), ten = String(p.ten || '').trim().slice(0, 40), quyen = p.quyen === 'chu' ? 'chu' : 'nhanvien';
  if (!/^[a-z0-9._-]{3,30}$/.test(tk)) throw loi_('Tên tài khoản gồm 3 đến 30 chữ thường không dấu hoặc số.', 'tk');
  if (ten.length < 2) throw loi_('Nhập tên người dùng.', 'ten');
  var moi = mkMoi_(tk, p.moi);
  ghiTaiKhoan_('Thêm tài khoản', p.req_id, nguoi.ten, tk, function (d) { if (d) throw loi_('Tài khoản ' + tk + ' đã có.', 'tk'); return [tk, ten, quyen, moi[0], moi[1], true]; });
  return dsTaiKhoan_({}, nguoi);
}
// Không cho tự khóa mình: quán luôn còn ít nhất 1 chủ vào được.
function suaTaiKhoan_(p, nguoi) {
  chiChu_(nguoi); var tk = String(p.tk || '').toLowerCase();
  if (tk === nguoi.tk) throw loi_('Tài khoản đang dùng thì đổi ở mục Đổi mật khẩu.');
  var moi = p.moi != null ? mkMoi_(tk, p.moi) : null;
  ghiTaiKhoan_(moi ? 'Đặt lại mật khẩu' : p.dang_dung ? 'Mở khóa' : 'Khóa', p.req_id, nguoi.ten, tk, function (d) { if (!d) throw loi_('Không tìm thấy tài khoản.'); if (moi) { d[3] = moi[0]; d[4] = moi[1]; } else d[5] = !!p.dang_dung; return d; });
  if (moi) nho_().remove('sai:' + tk);
  return dsTaiKhoan_({}, nguoi);
}
