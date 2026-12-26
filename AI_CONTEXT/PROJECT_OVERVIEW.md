---
id: PRJ-LAUBO
type: project-card
title: Lẩu Bò — Web đặt hàng và phần mềm nội bộ quán lẩu bò (việc gia đình)
status: active
owner: PER-TTT
tags: []
related: []
created: 2026-12-26
updated: 2026-12-26
version: 1
source: local (chưa có remote)
---

## Tóm tắt điều hành
Web cho khách đặt lẩu bò và app nội bộ theo dõi đơn, thu chi, lãi gộp. Đầu bài, quyết định D01–D05: `D:\Workspace\AIOS\09_Personal\lau-bo\`.

## Cấu trúc
| File | Vai trò |
|---|---|
| `assets/js/core.js` | Lõi nghiệp vụ + phân quyền, dùng chung demo, test và Apps Script sau này |
| `assets/js/api.js` | Cổng dữ liệu: demo (localStorage, số giả) hoặc chạy thật, tùy `config.js` |
| `gas/` | Máy chủ Apps Script. `Core.js` là bản chép (`node test/dong-bo.mjs`), không sửa tay. `SoLieu.local.js` chứa giá vốn thật, không commit |
| `index.html`, `khach.js`, `khach.css` | Trang khách |
| `quan-ly/`, `app.js`, `app.css` | App nội bộ |

## Luật nghiệp vụ
- Giá bán chốt lúc khách đặt, giá vốn chốt lúc quán xác nhận.
- Doanh thu tính theo ngày thu tiền. Lãi gộp = tiền lẩu − giá vốn; phí ship không vào lãi. Thiếu giá vốn → "Chưa đủ số", không coi là 0.
- Tiền vào − tiền ra không gọi là lãi.
- Trạng thái đi tới hoặc lùi 1 bước; đơn đã thu tiền không hủy được. Xóa khoản chi là xóa mềm.
- Chỉ Chủ được thu tiền, ghi chi (tạm đặt, chờ chị chốt).

## Test
`node --test test/core.test.mjs` · `node --test test/gas.test.mjs` · `node test/co-man.mjs` (cỡ máy, chạy `dong-goi` trước) · `node test/e2e.mjs [thư mục ảnh]` (Playwright lấy từ repo SHTD cạnh bên).
