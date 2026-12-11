-- Chỉ gỡ các hàm; giữ bảng ktgs_luu_tru_nhat_ky vì đó là sổ ghi các tháng đã chuyển sang R2.
begin;
drop function if exists public.nhat_ky_xoa_thang_da_luu(text, integer, text, text);
drop function if exists public.nhat_ky_thong_ke_thang(text);
drop function if exists public.nhat_ky_xuat_thang(text);
drop function if exists public.nhat_ky_cac_thang_can_luu(integer);
drop function if exists private.nhat_ky_thang_bytes(text);
drop function if exists public.ktgs_la_quan_tri();
drop function if exists public.can_access_task_evidence(text);
commit;
