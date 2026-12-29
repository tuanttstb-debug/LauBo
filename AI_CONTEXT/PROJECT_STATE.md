# PROJECT STATE — Lẩu Bò

**Cập nhật:** 2026-12-28 · **Version:** 0.6.0 chạy thật · **Repo:** https://github.com/tuanttstb-debug/LauBo (công khai) · **Web:** https://tuanttstb-debug.github.io/LauBo/ (chạy thật từ 2026-12-26)

- 🟡 v0.8.0 (2026-12-29): quán tự nhập đơn khách gọi điện. Đã triển khai, máy chủ @17 (giữ nguyên mã triển khai), bản lùi @16 (v0.6.0).
  - `don-tao` nhận thêm `xong` (đơn đã giao, lùi tối đa 45 ngày), `thu` (chỉ chủ, tiền vào sổ **ngày nhận**), `da_chot` (vào thẳng "Đã xác nhận"). SĐT bỏ trống được; đơn đã giao bỏ trống được địa chỉ. Cổng khách `dat-hang` bỏ qua 3 trường này, vẫn chặn ngày cũ.
  - Đường vào: `quan-ly/#nhap`, nút ở chân trang khách, thanh vàng đầu trang khách khi máy đã đăng nhập quản lý.
- 🟡 v0.7.0 (2026-12-29): trang khách mang thương hiệu **Hiển Quán**. Chỉ sửa web, máy chủ không đổi. Sửa luôn thông báo "Có đơn mới" che nút ở trang quản lý.
  - Tên, logo, SĐT, khu vực giao, số người ăn, ảnh thật lấy từ Facebook quán. Ảnh gốc ở `D:\Công việc\Lau bo ho c Trang\TuLieu_FB_20261229\`.
  - Ảnh và số người ăn từng nồi khai ở `gioi_thieu` trong `assets/js/config.js`. Màu gỗ, vàng đặt trong `khach.css` để không đổi trang quản lý.
  - Hiệu ứng ở `assets/js/hieu-ung.js` và cuối `khach.css`: phóng to ảnh, báo đúng/sai khi rời ô, bước đã xong, chờ gửi, chép mã đơn. Hỏng tệp này vẫn đặt được đơn. Test: `node test/dong-goi.mjs && node test/hieu-ung.mjs`.
  - Ảnh món là webp, cắt từ ảnh gốc của quán.
  - Đã bỏ `noindex`. `dong-goi.mjs` gói được ảnh khai trong js.
- 🟡 v0.6.0 (2026-12-28): tài khoản, theo dõi đơn, khung giao diện mới. Bản lùi máy chủ @15 (v0.5.1).
  - Tài khoản: đổi mật khẩu (`mk-doi`), chủ thêm/khóa/đặt lại (`tk-ds`, `tk-them`, `tk-sua`). Đổi mật khẩu là thoát mọi máy. Ghi qua `ghiTaiKhoan_`; nhật ký không chứa mật khẩu.
  - Khách: `tra-don` công khai, phải đúng mã đơn + SĐT, sai 10 lần/10 phút thì chặn; không trả tên, địa chỉ, giá vốn. Trang nhớ thông tin trên máy khách, bỏ tích là xóa.
  - Nội bộ: tự tải 30 giây, giờ cập nhật, báo mất mạng, chuông đơn mới, nền tối, menu trái từ 1024px, tổng chi theo nhóm.
- v0.5.1 (2026-12-28): hiện được số liệu cũ "chưa rõ cách trả", đơn không SĐT. Đã nạp số bán, mua 24–27/12 vào sổ thật bằng script chạy 1 lần (đã gỡ).
- 🟡 v0.5.0 (2026-12-27): **cài đặt set**. Máy chủ triển khai trước, bản lùi @13 (v0.4.0).
  - Mỗi set có nút "Cài đặt set": tích món nào khách gọi thêm được, thêm nhanh món từ bảng định lượng (điền giá). Việc mới `set-luu`; sheet `GoiThem` thêm cột `cho_set` (máy tự thêm).
  - Trang khách: đồ gọi thêm mở ngay trong ô set đã chọn. Đồ thêm nay gắn với set (`them[].ma_noi`, `ten_noi`), thay cách gắn cả đơn ở v0.4.0; đơn cũ không có `ma_noi` vẫn sửa được.
  - Tệp js/css trong 2 trang HTML có `?v=`: mỗi lần lên bản phải tăng số.
- 🟡 v0.4.0 (2026-12-27): định lượng từng set + đồ gọi thêm. **Đã triển khai 2026-12-27** (máy chủ @13, bản lùi @12).
  - Tab "Thực đơn": chủ sửa định lượng, đánh dấu dòng nào khách thấy; thêm/sửa/ngừng bán đồ gọi thêm (lượng, giá bán, giá vốn 1 phần). Nhân viên chỉ xem.
  - Giá đơn = giá set + số phần × giá phần. Đồ thêm gắn vào cả đơn (`don.them`), sửa được tới trước khi thu tiền; dòng đã có giữ giá đã báo.
  - Sheet mới `GoiThem`, máy tự tạo. Lưu cấu hình qua `luuCauHinh_` (nhật ký trước, sổ sau). Đệm `thucdon` 60 giây, lưu là xóa.
  - Triển khai: máy chủ trước, web sau.
- ✅ Demo web khách + app nội bộ, dữ liệu giả, lưu ngay trong trình duyệt. Test lõi 13/13, Chrome 24/24, sổ 24/12 khớp file gốc.
- ✅ Sheet + Apps Script đã tạo trên Gmail quán, triển khai @1. ID ở `.clasp.json` (không commit). Đăng nhập clasp riêng: `~/.clasprc-laubo.json`.
- ✅ Chủ tài khoản đã chạy `caiDat`. API thật: menu, đặt đơn, chống trùng, chặn truy cập trái phép đều đúng; mỗi lần gọi 3–6 giây.
- Chế độ chạy: `assets/js/config.js` (url rỗng = demo).
- Gửi thử qua Zalo: `node test/dong-goi.mjs` → `ban-gui/` (mỗi trang 1 file). Gửi riêng `index.html` sẽ vỡ vì thiếu CSS, ảnh.
- Chưa có: Telegram, tên và logo quán.
- v0.2.1 (2026-12-26): anh báo lỗi khi xác nhận đơn. Sửa cách ghi Sheet: tìm theo mã đơn thay vì vị trí dòng (dòng trống từng làm lỗi và có thể đè đơn cũ), lỗi nội bộ ghi vào sheet `NhatKyLoi`. ⏳ Chưa xác nhận trên tài khoản thật.
- v0.3.0 (2026-12-26): viết lại lớp ghi theo bài học SHTD, chịu 100 người cùng lúc.
  - Tách API: `gas/ApiKhach.js` (công khai, chỉ thêm đơn) · `gas/ApiNoiBo.js` (đăng nhập) · `gas/HeThong.js` là nơi DUY NHẤT ghi Sheet (`themNhieu_`, `suaDong_`).
  - Luật ghi: NhatKy trước, sổ chính sau, cùng 1 lần đẩy · dòng thêm phải trống · sửa tìm theo mã + `phien_ban` · đọc lại đối chiếu · `kiemToan()` so sổ với nhật ký.
  - Gộp đơn: khách thả đơn vào khe đệm, 1 lượt giữ khóa ghi cho cả nhóm. Khách KHÔNG được mở bảng tính ngoài khóa (Google từ chối khi nhiều lượt cùng mở).
  - Đo trên Google thật (sheet THU_, đã xóa): 100 khách đặt + 100 mở menu cùng lúc, 120/120 lượt đạt, giữa 9–11 giây, chậm nhất 19 giây, không trùng, không mất.
  - Lịch sử đơn đọc từ sheet NhatKy, chủ và nhân viên bấm vào đơn là thấy.
