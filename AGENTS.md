# Hướng dẫn làm việc trong kho Dashboard

Module báo cáo, thẩm định KT-GS nằm tại `apps/bao-cao-ktgs/`. Đọc `apps/bao-cao-ktgs/AGENTS.md` trước khi sửa module.

## Kỹ năng nâng cấp hệ thống

Trước khi sửa giao diện, cơ sở dữ liệu hoặc rà soát trải nghiệm, đọc `docs/ky-nang/nang-cap-ubkt-dashboard.md` (vai trò, quy tắc câu chữ, cách rà soát, giới hạn khi viết mã).

Khi thiết kế màn hình hoặc phân tích luồng xử lý, đọc thêm `docs/ky-nang/giao-dien-va-logic.md` (ngôn ngữ thiết kế, mô hình nghiệp vụ, cách phân tích logic, phiếu thiết kế, tự kiểm).

## Ngôn ngữ thiết kế chuẩn và phối hợp Claude Code với Codex

- Trước khi vẽ hoặc sửa bất kỳ giao diện, bản mẫu nào: đọc `docs/ky-nang/ngon-ngu-thiet-ke-chuan.md` (biến màu, chữ, thành phần chép từ trang Chương trình kiểm tra, giám sát; ảnh mẫu `tools/demo/out/p40/`; khung mẫu `docs/ky-nang/mau/khung-mau.html`; tự kiểm bằng mắt).
- Khi Claude Code và Codex cùng làm một việc: đọc `docs/ky-nang/phoi-hop-claude-codex.md`.
- Kỹ năng tự nạp: `.claude/skills/` (Claude Code) và `.agents/skills/` (Codex), cùng nội dung.

## Rà soát cấu trúc mã bằng deslop-please

Dùng [`deslop-please`](https://github.com/deterministic-machines/deslop-please) để kiểm tra cấu trúc mã theo nguyên tắc "mô-đun sâu, giao diện hẹp".

- Cài đặt: `cargo install deslop-please` (hoặc tệp cài đặt trong kho của công cụ).
- Chạy: `sh tools/deslop.sh`. Kho không có `package.json` ở gốc (để Vercel không chạy bước dựng), nên tập lệnh chép mã đã commit ra thư mục tạm, thêm `package.json` rồi quét. Không thêm `package.json` vào gốc kho.
- Chỉ quét các tệp đang được `index.html` gọi; các bản cũ trong `assets/` (đổi tên để xóa bộ nhớ đệm) được bỏ qua.
- Lỗi phải sửa từ gốc, không dời mã cho qua lỗi:
    - `module-cycle`, `tangle`: xác định mỗi mô-đun thuộc tầng trừu tượng nào.
    - `field-leak`, `shallow-module`: vì sao các trường, hàm này lộ ra ngoài; gom lại sau một giao diện hẹp, sửa cả cụm, không sửa từng chỗ.
    - `long-file`, `wide-directory`: tách theo trách nhiệm (ví dụ `app-core` tách phần dữ liệu, phần vẽ bảng, phần biểu mẫu), không cắt theo số dòng.
    - `time-in-test`: kiểm thử chờ đúng sự kiện cần chờ, không ngủ theo thời gian.
    - Vẽ sơ đồ trước và sau khi sửa để người dùng hiểu thay đổi.
- Không gộp việc sửa cấu trúc vào cùng PR với tính năng mới; mỗi lần tách mô-đun phải chạy lại toàn bộ kiểm thử p27… và PGlite.
