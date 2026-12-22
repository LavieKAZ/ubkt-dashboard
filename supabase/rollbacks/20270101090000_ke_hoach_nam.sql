-- Ngừng tính năng, giữ nguyên bảng, lịch sử và dữ liệu. Khôi phục trạng thái danh mục ban đầu.
update public.tdk_units set hieu_luc=true where id in ('TT011','CB008') or cap_tren='TT011';
revoke all on function public.tdk_kh_nop(jsonb),tdk_private.kh_nop(jsonb) from public,anon,authenticated;
revoke all on function public.tdk_kh_xem(jsonb),tdk_private.kh_xem(jsonb) from public,anon,authenticated;
revoke all on function public.tdk_kh_dat_han(jsonb),tdk_private.kh_dat_han(jsonb) from public,anon,authenticated;
create or replace function public.tdk_nop_cong_khai(p jsonb) returns text
language plpgsql security invoker set search_path='' as $$
begin
  return tdk_private.nop_cong_khai(p);
end $$;
create or replace function public.tdk_nop_thang(p jsonb) returns text
language plpgsql security invoker set search_path='' as $$
begin
  return tdk_private.nop_thang(p);
end $$;
