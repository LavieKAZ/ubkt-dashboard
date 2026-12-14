-- Gỡ phân hệ riêng của Cơ quan UBKT. Chỉ chạy khi các bảng chưa có dữ liệu thật cần giữ.
drop table if exists public.gs_nhat_ky;
drop table if exists public.gs_tt_kien_nghi;
drop table if exists public.gs_tt_ket_luan;
drop table if exists public.gs_phan_anh;
drop function if exists private.gs_touch();
drop function if exists private.is_ubkt_member();
