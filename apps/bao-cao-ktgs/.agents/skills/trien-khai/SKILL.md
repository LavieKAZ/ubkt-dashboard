---
name: trien-khai
description: Build giao diện và đưa hệ thống thẩm định KT-GS lên Vercel, cập nhật cơ sở dữ liệu Supabase. Dùng khi người dùng nói "đưa lên mạng", "cập nhật bản mới", "triển khai".
---

# Triển khai

## Cơ sở dữ liệu (Supabase)

1. Chạy các tệp `supabase/0*.sql` theo thứ tự (01 → 06) (SQL Editor của Supabase, hoặc công cụ MCP `execute_sql`).
2. Sau khi đổi bảng hoặc hàm: chạy cố vấn bảo mật (MCP `get_advisors`, loại `security`) và sửa cảnh báo.
3. Gói miễn phí Supabase tạm dừng dự án nếu một tuần không có truy cập. Nhắc người dùng mở hệ thống ít nhất mỗi tuần, hoặc đặt tác vụ truy cập định kỳ.

## Giao diện (Vercel)

1. `web/.env` có `VITE_SUPABASE_URL`, `VITE_SUPABASE_KEY` (khóa publishable hoặc anon, KHÔNG dùng service_role).
2. `cd web && npm install && npm run typecheck && npm run build`.
3. Đưa thư mục `web/dist` lên Vercel: dự án dạng tĩnh, không framework. Có `web/vercel.json` để mọi đường dẫn trả về `index.html`.
   - Có Vercel MCP: `create_deployment` với các tệp trong `dist`, `target: production`.
   - Có Vercel CLI: `cd web && npx vercel deploy --prod` (cấu hình biến môi trường trên Vercel nếu để Vercel tự build).
4. Mở trang, đăng nhập thử tài khoản UBKT và một đơn vị, kiểm tra màn hình tổng hợp.

## Sao lưu

Hằng tuần xuất Excel từ màn hình UBKT (nút "Xuất Excel") và lưu về máy. Gói miễn phí không có sao lưu tự động.
