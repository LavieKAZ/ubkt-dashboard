drop function if exists public.ctkg_xem(jsonb), public.ctkg_luu(jsonb), public.ctkg_xoa(jsonb);
drop function if exists private.ctkg_xem(jsonb), private.ctkg_luu(jsonb), private.ctkg_xoa(jsonb), private.ctkg_duoc_sua(text), private.ctkg_vai_tro();
-- Giữ lại bảng private.ctkg_cuoc, private.ctkg_lich_su để không mất dữ liệu; xóa bằng tay nếu thật sự cần.
