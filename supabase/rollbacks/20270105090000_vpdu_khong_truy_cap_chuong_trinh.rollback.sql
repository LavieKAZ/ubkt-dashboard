-- Khôi phục quyền Văn phòng Đảng ủy xem chương trình và sửa phần Ban Thường vụ.
create or replace function private.ctkg_vai_tro() returns text
language sql stable security definer set search_path = '' as $$
  select p.role from public.user_profiles p
  where p.id = (select auth.uid()) and p.approval_status = 'approved' and p.is_active is true
    and p.role in ('admin','vpdu','ubkt')
$$;
create or replace function private.ctkg_duoc_sua(chu text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(private.ctkg_vai_tro() = 'admin'
    or (chu = 'ban_thuong_vu' and private.ctkg_vai_tro() = 'vpdu')
    or (chu = 'uy_ban_kiem_tra' and private.ctkg_vai_tro() = 'ubkt'), false)
$$;
