---
name: kiem-thu
description: Chạy kịch bản kiểm thử bộ quy tắc thẩm định KT-GS trên Supabase để chắc quy tắc bắt đúng lỗi. Dùng sau mỗi lần sửa quy tắc, danh mục hoặc hàm SQL.
---

# Kiểm thử quy tắc

1. Chạy `supabase/tests/test_quy_tac.sql` bằng `execute_sql` (quyền postgres). Kịch bản tạo báo cáo thử cho đơn vị `TEST-A`, `TEST-B`, `TEST-C` ở kỳ `TEST`, gọi `tdk_tham_dinh`, so mã quy tắc thực tế với mong đợi, rồi xóa toàn bộ dữ liệu thử.
2. Kết quả là bảng `ca | mong_doi | thuc_te | dat`. Mọi dòng phải `dat = true`.
3. Có dòng sai: sửa hàm hoặc mong đợi (nếu nghiệp vụ đổi), chạy lại.
4. Không chạy kiểm thử bằng đơn vị thật hoặc kỳ thật.

## Kiểm thử không cần Supabase

`cd scripts && npm i @electric-sql/pglite && cd .. && node scripts/test_pglite.mjs`
Chạy 01–04 và kịch bản kiểm thử trên Postgres giả lập, đồng thời cập nhật `web/src/demoData.json` cho bản demo.
