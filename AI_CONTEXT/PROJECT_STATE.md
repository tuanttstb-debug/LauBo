# PROJECT STATE — Lẩu Bò

**Cập nhật:** 2026-12-26 · **Version:** 0.2.1 chạy thật · **Repo:** https://github.com/tuanttstb-debug/LauBo (công khai) · **Web:** https://tuanttstb-debug.github.io/LauBo/ (chạy thật từ 2026-12-26)

- ✅ Demo web khách + app nội bộ, dữ liệu giả, lưu ngay trong trình duyệt. Test lõi 13/13, Chrome 24/24, sổ 24/12 khớp file gốc.
- ✅ Sheet + Apps Script đã tạo trên Gmail quán, triển khai @1. ID ở `.clasp.json` (không commit). Đăng nhập clasp riêng: `~/.clasprc-laubo.json`.
- ✅ Chủ tài khoản đã chạy `caiDat`. API thật: menu, đặt đơn, chống trùng, chặn truy cập trái phép đều đúng; mỗi lần gọi 3–6 giây.
- Chế độ chạy: `assets/js/config.js` (url rỗng = demo).
- Gửi thử qua Zalo: `node test/dong-goi.mjs` → `ban-gui/` (mỗi trang 1 file). Gửi riêng `index.html` sẽ vỡ vì thiếu CSS, ảnh.
- Chưa có: Telegram, tên và logo quán.
- v0.2.1 (2026-12-26): anh báo lỗi khi xác nhận đơn. Sửa cách ghi Sheet: tìm theo mã đơn thay vì vị trí dòng (dòng trống từng làm lỗi và có thể đè đơn cũ), lỗi nội bộ ghi vào sheet `NhatKyLoi`. ⏳ Chưa xác nhận trên tài khoản thật.
