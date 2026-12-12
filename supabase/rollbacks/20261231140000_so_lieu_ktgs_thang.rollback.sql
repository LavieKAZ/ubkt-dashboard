-- Gỡ số liệu kiểm tra, giám sát hằng tháng. CHÚ Ý: xóa toàn bộ báo cáo tháng đã nộp; chỉ chạy khi được phép.
drop function if exists public.tdk_tk_luy_ke(int, int);
drop function if exists tdk_private.tk_luy_ke(int, int);
drop function if exists public.tdk_tk_luu_dau_ky(int, int, jsonb);
drop function if exists tdk_private.tk_luu_dau_ky(int, int, jsonb);
drop function if exists public.tdk_tk_xac_nhan(uuid, boolean, text);
drop function if exists tdk_private.tk_xac_nhan(uuid, boolean, text);
drop function if exists public.tdk_nop_thang(jsonb);
drop function if exists tdk_private.nop_thang(jsonb);
drop function if exists tdk_private.tham_dinh_thang(uuid);
drop function if exists tdk_private.tk_nhan(text);
drop table if exists public.tdk_tk_nhan_xet;
drop table if exists public.tdk_tk_muc;
drop table if exists public.tdk_tk_bao_cao;
drop table if exists public.tdk_tk_dau_ky;
drop table if exists public.tdk_tk_anh_xa;
drop table if exists public.tdk_tk_loai;
drop table if exists public.tdk_tk_dong;
delete from public.tdk_periods p where p.loai = 'thang'
  and not exists (select 1 from public.tdk_reports r where r.period_id = p.id);
alter table public.tdk_periods drop constraint if exists tdk_periods_loai_check;
alter table public.tdk_periods add constraint tdk_periods_loai_check check (loai in ('nam','6_thang'));
alter table public.tdk_units drop constraint if exists tdk_units_cap_tk_check;
alter table public.tdk_units drop column if exists cap_tk;
