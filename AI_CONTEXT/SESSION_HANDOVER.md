# SESSION HANDOVER — Lẩu Bò

## 2026-12-30 — v0.10.0 đĩa thịt 200k
- **Task completed:** gọi thêm theo đĩa 200k, 2 lựa chọn: đĩa tổng hợp hoặc đĩa riêng từng loại 300g.
- **Files changed:** `assets/js/{khach,app}.js`, `assets/css/khach.css`, 2 trang html (`?v=0.10.0`), `test/dia-thit.mjs`.
- **Decision made:** nhận ra đĩa theo tên món, không thêm cột Sheet, không sửa máy chủ.
- **Blocker:** không.
- **Next step:** xem `TODO_NEXT.md`.
- **Regression risk:** đổi tên đĩa ở tab Thực đơn làm đổi cách nhóm trên trang khách.

## 2026-12-29 — v0.9.0 doanh thu từ lúc đặt
- **Task completed:** sổ ngày và tổng quan tính doanh thu từ lúc khách đặt; đơn hủy thì trừ; tách phần chưa thu tiền. Đã triển khai máy chủ @18 và web.
- **Files changed:** `assets/js/{core,app}.js`, `gas/Core.js`, `test/{core.test,e2e}.mjs`, 2 trang html (`?v=0.9.0`).
- **Decision made:** doanh thu vào ngày đặt, đơn nhập bù vào ngày nhận.
- **Blocker:** không.
- **Next step:** xem `TODO_NEXT.md`.
- **Regression risk:** đơn thử hoặc đơn ảo không hủy sẽ làm tăng doanh thu.

## 2026-12-29 — v0.8.2 định lượng theo ảnh
- **Task completed:** định lượng 3 set trên web khớp ảnh quán gửi.
- **Files changed:** `assets/js/{khach,config}.js`, 2 trang html (`?v=0.8.2`). Sheet: tên dòng `DinhLuong`, cột `thanh_phan` của `Noi`.
- **Decision made:** tên món lấy theo sheet `DinhLuong`; lượng sửa qua app, tên dòng và thành phần nồi sửa thẳng trên Sheet vì app chưa có chỗ đổi.
- **Blocker:** không.
- **Next step:** xem `TODO_NEXT.md`.
- **Regression risk:** giá vốn từng nồi chưa tính lại theo định lượng mới, lãi gộp vẫn là dự phóng.

## 2026-12-29 — v0.8.1 ảnh đủ 3 set
- **Task completed:** thay ảnh 3 set bằng ảnh quán gửi (bỏ dải SĐT và nút chụp màn hình ở cuối ảnh), ô phóng to hiện cả ảnh dọc.
- **Files changed:** `assets/img/set-*.webp`, `assets/js/{config,khach}.js`, `assets/css/khach.css`, 2 trang html (`?v=0.8.1`).
- **Decision made:** giữ chữ ghi món, lượng trên ảnh vì là ảnh quán làm sẵn.
- **Blocker:** lượng ghi trên ảnh lệch bảng định lượng trên web, chờ quán chốt.
- **Next step:** xem `TODO_NEXT.md`.
- **Regression risk:** `e2e.mjs` chạy cùng lúc với `co-man.mjs` thì quá giờ tải trang; chạy riêng.

## 2026-12-29 — v0.8.0 quán tự nhập đơn
- **Task completed:** nhập đơn khách gọi điện, nhận đơn đã giao ngày trước; triển khai máy chủ @17 và web.
- **Files changed:** `assets/js/{core,app,khach}.js`, `gas/Core.js`, css, 2 trang html, `test/`.
- **Decision made:** nhập ở phần quản lý có đăng nhập; tiền đơn cũ vào sổ ngày nhận; lùi tối đa 45 ngày; giá theo bảng giá hiện tại.
- **Blocker:** không.
- **Next step:** xem `TODO_NEXT.md`.
- **Regression risk:** giá đã đổi thì đơn cũ nhập bù lệch giá; lùi máy chủ về @16 thì web v0.8.0 không nhập được đơn ngày cũ.

## 2026-12-29 — v0.7.0 giao diện Hiển Quán
- **Task completed:** trang khách theo thương hiệu quán, ảnh thật, hiệu ứng thao tác; sửa thông báo che nút ở trang quản lý.
- **Files changed:** `index.html`, `assets/`, `test/`.
- **Decision made:** ảnh, số người ăn từng nồi khai ở `config.js`; hiệu ứng tách riêng `hieu-ung.js`.
- **Blocker:** chờ quán chốt định lượng, ảnh đủ set 800k.
- **Next step:** xem `TODO_NEXT.md`.
- **Regression risk:** chưa thử trên điện thoại thật.

## 2026-12-28 — v0.5.1 nạp số cũ · v0.6.0 tài khoản, theo dõi đơn, giao diện
- **Task completed:** nạp sổ cũ 24–27/12; tài khoản; khách theo dõi đơn; tự tải; giao diện nội bộ mới.
- **Files changed:** `assets/`, `gas/`, `test/`, 2 file HTML.
- **Decision made:** cổng khách có thêm việc đọc `tra-don`, chỉ trả 1 đơn khi đúng mã + SĐT. `co-man.mjs` đo ô tích theo vùng nhãn.
- **Blocker:** chờ tên quán, logo, SĐT, ảnh thật.
- **Next step:** xem `TODO_NEXT.md`.
- **Regression risk:** `clasp push` không gỡ tệp nếu chỉ có tệp bị xóa, phải có 1 tệp đổi nội dung. Chưa kiểm trên tài khoản thật: đổi mật khẩu, thêm người dùng, chuông.

## 2026-12-27 — v0.4.0 định lượng, đồ gọi thêm · v0.5.0 cài đặt set
- **Task completed:** khách xem định lượng từng set; chủ quán chọn món gọi thêm cho từng set; khách gọi thêm ngay trong ô set; đơn, phiếu cân ghi rõ đồ thêm thuộc set nào. Đã thử trọn 1 đơn trên máy chủ thật rồi hủy.
- **Files changed:** `assets/js/`, `assets/css/`, `gas/`, `test/`, 2 file HTML.
- **Decision made:** đồ thêm gắn với set qua `them[].ma_noi`; đơn cũ thiếu trường này vẫn chạy. Apps Script @14 = v0.5.0, bản lùi @13 = v0.4.0.
- **Blocker:** chờ chủ quán chốt giá bán món gọi thêm.
- **Next step:** xem `TODO_NEXT.md`.
- **Regression risk:** lên bản phải tăng số `?v=` ở 2 file HTML; đọc lại sổ so theo JSON nên thứ tự trường phải khớp. Chưa kiểm trên live: tài khoản Nhân viên, nhập đơn tay và thu tiền có đồ gọi thêm, Telegram, điện thoại thật.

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
