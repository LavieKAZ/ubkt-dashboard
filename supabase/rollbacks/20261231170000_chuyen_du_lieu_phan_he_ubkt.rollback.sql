-- Gỡ các bản ghi đã chuyển từ trang cũ (bảng cũ vẫn còn nguyên).
delete from public.gs_nhat_ky where author_id is null and author_label = 'Dữ liệu chuyển từ trang cũ';
delete from public.gs_tt_kien_nghi where ket_luan_id in (select id from public.gs_tt_ket_luan where legacy_id is not null);
delete from public.gs_tt_ket_luan where legacy_id is not null;
delete from public.gs_phan_anh where legacy_id is not null;
