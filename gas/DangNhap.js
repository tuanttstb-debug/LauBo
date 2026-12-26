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
  var than = Utilities.base64EncodeWebSafe(JSON.stringify({ u: tk, het: Date.now() + HAN_PHIEN, v: r[4].slice(0, 12) }), Utilities.Charset.UTF_8);
  return { token: than + '.' + hmac_('phien:' + than), ten: r[1], quyen: r[2] === 'chu' ? 'chu' : 'nhanvien' };
}
function nguoiTuToken_(token) {
  var p = String(token || '').split('.');
  if (p.length !== 2 || !bang_(hmac_('phien:' + p[0]), p[1])) return null;
  var d = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(p[0])).getDataAsString());
  if (!(d.het > Date.now())) return null;
  var r = taiKhoan_(d.u);
  return r && r[4].slice(0, 12) === d.v ? { ten: r[1], quyen: r[2] === 'chu' ? 'chu' : 'nhanvien' } : null;
}
