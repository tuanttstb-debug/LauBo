# SESSION HANDOVER — Lẩu Bò

## 2026-12-26 #3 — v0.3.0 chịu 100 người cùng lúc
- **Task completed:** viết lại lớp ghi, tách API, nhật ký, lịch sử đơn, thử tải trên Google thật.
- **Files changed:** `gas/`, `assets/js/`, `test/`.
- **Decision made:** nhật ký ghi trước sổ chính; chỉ người giữ khóa được mở bảng tính trên đường của khách.
- **Blocker:** chờ anh xác nhận đơn bằng tài khoản thật; chưa rõ nguyên nhân gốc lỗi ở v0.2.0.
- **Next step:** xem `TODO_NEXT.md`.
- **Regression risk:** đổi `gas/` phải chạy đủ 4 bộ test, gồm `dong-thoi.test.mjs` (30 luồng song song).

## 2026-12-26 #2 — v0.2.0 chạy thật
- **Task completed:** máy chủ Apps Script, web GitHub Pages, chế độ chạy thật, bản gói 1 file cho Zalo, rà cỡ máy.
- **Files changed:** `gas/`, `assets/js/`, `test/`.
- **Decision made:** repo công khai; giá vốn, mật khẩu chỉ ở Google của quán.
- **Blocker:** chờ tên quán, SĐT, ảnh.
- **Next step:** xem `TODO_NEXT.md`.
- **Regression risk:** sửa `core.js` phải chạy `node test/dong-bo.mjs` rồi `clasp push` và triển khai lại (giữ mã triển khai), nếu không web và máy chủ lệch nhau.

## 2026-12-26 — Demo v0.1.0
- **Task completed:** demo web khách, app nội bộ, test.
- **Files changed:** toàn bộ repo (mới).
- **Decision made:** lõi nghiệp vụ tách riêng để dùng lại ở Apps Script; chỉ Chủ được thu tiền (tạm).
- **Blocker:** chờ Gmail quán để chạy thật.
- **Next step:** xem `TODO_NEXT.md`.
- **Regression risk:** sửa `core.js` phải chạy lại cả 2 bộ test.
