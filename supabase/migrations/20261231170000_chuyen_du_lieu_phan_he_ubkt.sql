-- Chuyển dữ liệu đang theo dõi từ hai trang cũ (ubkt_opinions, ubkt_conclusions) sang phân hệ mới.
-- Chỉ sao chép, không sửa, không xóa bảng cũ. Chạy lặp không nhân đôi (theo legacy_id).
-- Kết luận cũ thuộc nhóm "Văn bản chỉ đạo" không chuyển (đã theo dõi ở Tab Nhiệm vụ, nguồn Chỉ đạo TTĐU).

with src as (
  select o.id::text as legacy_id, o.data d,
         coalesce(nullif(o.data->>'receivedDate',''), nullif(o.data->>'date',''), o.created_at::date::text)::date as ngay
  from public.ubkt_opinions o
  where coalesce(o.data->>'is_deleted', o.data->>'isDeleted', 'false') <> 'true'
    and not exists (select 1 from public.gs_phan_anh g where g.legacy_id = o.id::text)
), numbered as (
  select s.*, (select count(*) from public.gs_phan_anh g where extract(year from g.ngay_tiep_nhan) = extract(year from s.ngay))
            + row_number() over (partition by extract(year from s.ngay) order by s.ngay, s.legacy_id) as stt
  from src s
)
insert into public.gs_phan_anh(so_thu_tu, ngay_tiep_nhan, nguon, nguon_chi_tiet, tieu_de, noi_dung, doi_tuong, linh_vuc, huong_xu_ly,
  don_vi_xac_minh, tinh_trang, ket_qua, legacy_id, created_by)
select lpad(stt::text, 2, '0'), ngay,
  case d->>'sourceGroup' when 'Giám sát của cơ quan dân cử, MTTQ' then 'co_quan_dan_cu'
                         when 'Đơn thư, phản ánh của nhân dân' then 'don_thu' else 'khac' end,
  nullif(btrim(coalesce(d->>'sourceChannel', d->>'source', '')), ''),
  nullif(btrim(coalesce(d->>'title', '')), ''),
  coalesce(nullif(btrim(concat_ws(E'\n', nullif(d->>'contentSummary',''), nullif(d->>'contentDetail',''))), ''), nullif(d->>'content',''), 'Chưa ghi nội dung'),
  nullif(btrim(concat_ws(' · ', nullif(d->>'relatedUnit',''), nullif(d->>'relatedPerson',''), nullif(d->>'entity',''))), ''),
  nullif(btrim(coalesce(nullif(d->>'field',''), d->>'area', '')), ''),
  nullif(btrim(coalesce(d->>'handlingDirection', '')), ''),
  nullif(btrim(coalesce(d->>'assignedUnit', d->>'unit', '')), ''),
  case when d->>'status' ilike '%kết thúc%' then 'luu_theo_doi'
       when d->>'status' ilike '%kết quả%' or d->>'status' ilike '%xác minh%' or d->>'status' ilike '%theo dõi%' then 'dang_xac_minh'
       else 'tiep_nhan' end,
  nullif(btrim(coalesce(d->>'result', '')), ''),
  legacy_id, null
from numbered;

insert into public.gs_nhat_ky(doi_tuong, doi_tuong_id, noi_dung, author_id, author_label, created_at)
select 'phan_anh', g.id, btrim(u->>'content'), null, 'Dữ liệu chuyển từ trang cũ',
  coalesce(nullif(u->>'date','')::date::timestamptz, g.created_at)
from public.gs_phan_anh g
join public.ubkt_opinions o on o.id::text = g.legacy_id
cross join lateral jsonb_array_elements(case when jsonb_typeof(o.data->'updates') = 'array' then o.data->'updates' else '[]'::jsonb end) u
where jsonb_typeof(u) = 'object' and length(btrim(coalesce(u->>'content',''))) > 0
  and not exists (select 1 from public.gs_nhat_ky n where n.doi_tuong = 'phan_anh' and n.doi_tuong_id = g.id and n.author_id is null);

insert into public.gs_tt_ket_luan(so_hieu, ngay, co_quan_ban_hanh, don_vi_duoc_thanh_tra, trich_yeu, han_thuc_hien, legacy_id, created_by)
select coalesce(nullif(btrim(c.data->>'documentCode'),''), nullif(btrim(c.data->>'doc'),''), 'Chưa ghi số hiệu ' || left(c.id::text, 8)),
  nullif(c.data->>'documentDate','')::date,
  nullif(btrim(coalesce(c.data->>'issuingAgency', c.data->>'issuer', '')), ''),
  nullif(btrim(coalesce(c.data->>'leadUnit', c.data->>'unit', '')), ''),
  coalesce(nullif(btrim(c.data->>'profileName'),''), nullif(btrim(c.data->>'documentCode'),''), 'Kết luận thanh tra'),
  nullif(c.data->>'expectedCompletion','')::date,
  c.id::text, null
from public.ubkt_conclusions c
where coalesce(c.data->>'is_deleted','false') <> 'true'
  and coalesce(c.data->>'group','') = 'Kết luận thanh tra'
  and not exists (select 1 from public.gs_tt_ket_luan k where k.legacy_id = c.id::text)
on conflict do nothing;

insert into public.gs_tt_kien_nghi(ket_luan_id, thu_tu, noi_dung, don_vi_thuc_hien, han, tinh_trang, ket_qua, created_by)
select k.id, 1,
  coalesce(nullif(btrim(c.data->>'contentToDo'),''), nullif(btrim(c.data->>'content'),''), k.trich_yeu),
  nullif(btrim(concat_ws('; ', nullif(c.data->>'leadUnit',''), nullif(c.data->>'cooperateUnit',''))), ''),
  nullif(c.data->>'expectedCompletion','')::date,
  case when c.data->>'status' ilike '%hoàn thành%' then 'hoan_thanh' else 'dang_thuc_hien' end,
  nullif(btrim(concat_ws(E'\n', nullif(c.data->>'currentProgress',''), nullif(c.data->>'result',''))), ''),
  null
from public.gs_tt_ket_luan k
join public.ubkt_conclusions c on c.id::text = k.legacy_id
where not exists (select 1 from public.gs_tt_kien_nghi n where n.ket_luan_id = k.id);

insert into public.gs_nhat_ky(doi_tuong, doi_tuong_id, noi_dung, author_id, author_label, created_at)
select 'kien_nghi', n.id, btrim(l->>'content'), null, 'Dữ liệu chuyển từ trang cũ',
  coalesce(nullif(l->>'date','')::date::timestamptz, n.created_at)
from public.gs_tt_kien_nghi n
join public.gs_tt_ket_luan k on k.id = n.ket_luan_id
join public.ubkt_conclusions c on c.id::text = k.legacy_id
cross join lateral jsonb_array_elements(case when jsonb_typeof(c.data->'progressLogs') = 'array' then c.data->'progressLogs' else '[]'::jsonb end) l
where jsonb_typeof(l) = 'object' and length(btrim(coalesce(l->>'content',''))) > 0
  and not exists (select 1 from public.gs_nhat_ky x where x.doi_tuong = 'kien_nghi' and x.doi_tuong_id = n.id and x.author_id is null);
