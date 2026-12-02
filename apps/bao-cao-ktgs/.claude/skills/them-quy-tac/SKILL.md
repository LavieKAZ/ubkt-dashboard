---
name: them-quy-tac
description: Thêm mới hoặc sửa một quy tắc thẩm định (R00, R01…) của hệ thống thẩm định báo cáo KT-GS. Dùng khi người dùng muốn hệ thống phát hiện thêm một loại sai sót, đổi mức Lỗi/Cảnh báo, hoặc sửa căn cứ.
---

# Thêm hoặc sửa quy tắc thẩm định

Đọc skill `nghiep-vu-ktgs` trước.

1. Chốt với người dùng: mã quy tắc (số tiếp theo), mô tả, mức (`loi` = chặn nộp; `canh_bao` = chỉ nhắc), biểu áp dụng, căn cứ (văn bản, Điều, Khoản, Điểm).
2. Thêm hoặc sửa dòng trong `supabase/03_seed_danh_muc.sql`, khối `insert into public.tdk_rules`.
3. Thêm khối kiểm tra trong hàm `public.tdk_tham_dinh` ở `supabase/02_tham_dinh.sql`:
   - Quy tắc theo cả báo cáo: đặt trước vòng `for a in`, chèn `tdk_findings` với `activity_id` để trống.
   - Quy tắc theo từng cuộc: đặt trong vòng `for a in`, chèn kèm `a.id`.
   - Thông điệp tiếng Việt, một câu, nói rõ sai gì; không ghi căn cứ trong thông điệp (giao diện tự lấy từ `tdk_rules`).
4. Viết ca kiểm thử trong `supabase/tests/` theo mẫu `test_quy_tac.sql`: một cuộc vi phạm phải ra mã mới, một cuộc đúng không ra.
5. Chạy lại 02, 03 rồi chạy kiểm thử (skill `kiem-thu`).
6. Cập nhật bảng quy tắc trong `docs/SPEC.md`.

Không sửa giao diện để chấm quy tắc. Giao diện chỉ đọc `tdk_findings`.
Quy tắc tạm dừng thì đặt `bat = false`, không xóa.
