---
name: giao-viec-codex
description: Soạn phiếu giao việc cho Codex và nghiệm thu kết quả trong dự án thẩm định báo cáo KT-GS. Dùng khi người dùng muốn giao thêm tính năng cho Codex, hoặc báo Codex đã làm xong một phiếu.
---

# Giao việc cho Codex và nghiệm thu

## Soạn phiếu mới

1. Đánh số tiếp theo trong `docs/codex/README.md`, tạo `docs/codex/<số>-<ten-ngan>.md` theo mẫu các phiếu có sẵn, đủ 5 mục: **Mục tiêu**, **Làm** (các bước, tên tệp cụ thể), **Không được**, **Nghiệm thu** (cách chứng minh xong), **Lệnh dán vào Codex** (một dòng).
2. Câu chữ nghiệp vụ (tiêu đề, thông điệp, căn cứ) viết sẵn trong phiếu, lấy theo skill `nghiep-vu-ktgs`. Codex không tự đặt.
3. Mỗi phiếu một việc, làm xong trong một lượt. Việc lớn thì chia nhiều phiếu.
4. Cập nhật bảng trạng thái trong `docs/codex/README.md` ("Đã giao").
5. Gửi người dùng đúng dòng lệnh ngắn để dán.

## Nghiệm thu khi Codex báo xong

1. Đọc `docs/codex/KET_QUA.md` và các tệp đã đổi (`git diff` nếu có git).
2. Đối chiếu 9 quy tắc bắt buộc trong `AGENTS.md`, nhất là: không lưu họ tên đảng viên, RLS, không có khóa `service_role` trong `web/`, câu chữ đúng phiếu.
3. Chạy `npm run typecheck`, `npm run build`, kiểm thử quy tắc (skill `kiem-thu`).
4. Đạt: đánh dấu "Xong" trong README, triển khai (skill `trien-khai`). Chưa đạt: ghi phần cần sửa vào cuối phiếu dưới mục "Sửa lần 1" và gửi lại lệnh cũ.
