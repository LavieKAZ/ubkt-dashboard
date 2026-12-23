-- Văn phòng Đảng ủy không truy cập trang Chương trình kiểm tra, giám sát.
-- Chỉ tài khoản quản trị và Ủy ban Kiểm tra được xem; cuộc của Ban Thường vụ do tài khoản quản trị cập nhật.
create or replace function private.ctkg_vai_tro() returns text
language sql stable security definer set search_path = '' as $$
  select p.role from public.user_profiles p
  where p.id = (select auth.uid()) and p.approval_status = 'approved' and p.is_active is true
    and p.role in ('admin','ubkt')
$$;
create or replace function private.ctkg_duoc_sua(chu text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(private.ctkg_vai_tro() = 'admin'
    or (chu = 'uy_ban_kiem_tra' and private.ctkg_vai_tro() = 'ubkt'), false)
$$;
revoke all on function private.ctkg_vai_tro(), private.ctkg_duoc_sua(text) from public, anon, authenticated;
