-- Số đảng viên là đối tượng của từng cuộc (ghi số lượng và chức danh, không ghi họ tên) để tổng hợp theo tháng.
alter table private.ctkg_cuoc add column if not exists dv_so int check (dv_so between 0 and 10000);
alter table private.ctkg_cuoc add column if not exists dv_chuc_danh text check (char_length(dv_chuc_danh) <= 300);

create or replace function private.ctkg_luu(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  cu private.ctkg_cuoc; moi private.ctkg_cuoc;
  chu text := p->>'chu_the'; loai text := p->>'loai';
  dt text[] := coalesce((select array_agg(distinct x) from jsonb_array_elements_text(coalesce(p->'doi_tuong','[]')) x), '{}');
  hop text[] := private.ctkg_ma_hop_le(p->>'chu_the', p->>'loai');
  ma text := nullif(p->>'ma_bieu','');
  sai int;
begin
  if p ? 'id' and nullif(p->>'id','') is not null then
    select * into cu from private.ctkg_cuoc where id = (p->>'id')::uuid for update;
    if not found then return jsonb_build_object('loi','Không tìm thấy cuộc này, có thể đã bị xóa.'); end if;
    if not private.ctkg_duoc_sua(cu.chu_the) then raise insufficient_privilege; end if;
  end if;
  if not private.ctkg_duoc_sua(chu) then raise insufficient_privilege; end if;
  select count(*) into sai from unnest(dt) x
    where not exists (select 1 from public.tdk_units u where u.id = x and u.hieu_luc and u.cap_tren is null and u.bieu in ('A','B'));
  if sai > 0 then return jsonb_build_object('loi','Có đối tượng không thuộc danh sách tổ chức đảng trực thuộc.'); end if;
  if ma is not null and not ma = any(hop) then
    return jsonb_build_object('loi','Mục của Biểu thống kê không phù hợp với chủ thể và loại cuộc.');
  end if;
  if ma is null and loai in ('kiem_tra','giam_sat') then ma := hop[1]; end if;
  if nullif(p->>'ngay_qd','') is not null and nullif(p->>'ngay_tb','') is not null and (p->>'ngay_tb')::date < (p->>'ngay_qd')::date then
    return jsonb_build_object('loi','Ngày thông báo kết luận không được trước ngày quyết định.');
  end if;
  if loai = 'thuong_xuyen' then dt := '{}'; end if;
  if cu.id is null then
    insert into private.ctkg_cuoc(nam, chu_the, loai, ten, noi_dung, tu_thang, den_thang, den_du_kien, chi_dao, tham_muu, doi_tuong, so_chua_ro, can_bo_sung, thu_tu,
      ma_bieu, so_qd, ngay_qd, so_tb, ngay_tb, dv_so, dv_chuc_danh)
    values (coalesce((p->>'nam')::int, 2027), chu, loai, btrim(p->>'ten'), nullif(btrim(p->>'noi_dung'),''),
      case when loai <> 'thuong_xuyen' then (p->>'tu_thang')::int end, case when loai <> 'thuong_xuyen' then (p->>'den_thang')::int end,
      coalesce((p->>'den_du_kien')::boolean, false), nullif(btrim(p->>'chi_dao'),''), nullif(btrim(p->>'tham_muu'),''), dt,
      coalesce((p->>'so_chua_ro')::int, 0), nullif(btrim(p->>'can_bo_sung'),''),
      coalesce((select max(thu_tu) + 10 from private.ctkg_cuoc), 10),
      ma, nullif(btrim(p->>'so_qd'),''), nullif(p->>'ngay_qd','')::date, nullif(btrim(p->>'so_tb'),''), nullif(p->>'ngay_tb','')::date,
      case when loai <> 'thuong_xuyen' then nullif(p->>'dv_so','')::int end, case when loai <> 'thuong_xuyen' then nullif(btrim(p->>'dv_chuc_danh'),'') end)
    returning * into moi;
    insert into private.ctkg_lich_su(cuoc, hanh_dong, sau) values (moi.id, 'them', to_jsonb(moi));
  else
    update private.ctkg_cuoc set chu_the = chu, loai = p->>'loai', ten = btrim(p->>'ten'), noi_dung = nullif(btrim(p->>'noi_dung'),''),
      tu_thang = case when p->>'loai' <> 'thuong_xuyen' then (p->>'tu_thang')::int end,
      den_thang = case when p->>'loai' <> 'thuong_xuyen' then (p->>'den_thang')::int end,
      den_du_kien = coalesce((p->>'den_du_kien')::boolean, false), chi_dao = nullif(btrim(p->>'chi_dao'),''),
      tham_muu = nullif(btrim(p->>'tham_muu'),''), doi_tuong = dt, so_chua_ro = coalesce((p->>'so_chua_ro')::int, 0),
      can_bo_sung = nullif(btrim(p->>'can_bo_sung'),''), ma_bieu = ma,
      so_qd = nullif(btrim(p->>'so_qd'),''), ngay_qd = nullif(p->>'ngay_qd','')::date,
      so_tb = nullif(btrim(p->>'so_tb'),''), ngay_tb = nullif(p->>'ngay_tb','')::date,
      dv_so = case when p->>'loai' <> 'thuong_xuyen' then nullif(p->>'dv_so','')::int end,
      dv_chuc_danh = case when p->>'loai' <> 'thuong_xuyen' then nullif(btrim(p->>'dv_chuc_danh'),'') end,
      sua_luc = now(), nguoi_sua = auth.uid()
    where id = cu.id returning * into moi;
    insert into private.ctkg_lich_su(cuoc, hanh_dong, truoc, sau) values (moi.id, 'sua', to_jsonb(cu), to_jsonb(moi));
  end if;
  return jsonb_build_object('id', moi.id);
exception
  when insufficient_privilege then raise;
  when check_violation or invalid_text_representation or not_null_violation or numeric_value_out_of_range
    or invalid_datetime_format or datetime_field_overflow then
    return jsonb_build_object('loi','Thông tin chưa hợp lệ: kiểm tra tên cuộc, tháng thực hiện và ngày văn bản.');
end $$;

revoke all on function private.ctkg_luu(jsonb) from public, anon, authenticated;
grant execute on function private.ctkg_luu(jsonb) to authenticated;
