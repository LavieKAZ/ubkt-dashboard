-- Gỡ trang Theo dõi kiểm tra, giám sát qua các năm. Bảng dữ liệu được giữ lại (không xóa dữ liệu người dùng), chỉ thu quyền gọi hàm.
drop function if exists public.tdn_xem(jsonb), public.tdn_luu(jsonb), public.tdn_xoa(jsonb), public.tdn_tham_dinh(jsonb);
revoke all on function private.tdn_xem(jsonb), private.tdn_luu(jsonb), private.tdn_xoa(jsonb), private.tdn_tham_dinh(jsonb) from authenticated;
