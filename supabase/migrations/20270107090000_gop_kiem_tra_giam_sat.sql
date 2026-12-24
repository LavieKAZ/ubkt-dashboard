-- Gộp trang Chương trình kiểm tra, giám sát vào nhóm Kiểm tra, giám sát.
-- Cuộc trong chương trình năm của Ban Thường vụ, Ủy ban Kiểm tra có thêm ưu điểm, hạn chế, kiến nghị (cập nhật khi có thông báo kết luận);
-- trang theo dõi qua các năm nhận đủ quyết định, thông báo kết luận, chỉ đạo, tham mưu và kết quả của các cuộc này để xem chi tiết tại chỗ.
alter table private.ctkg_cuoc add column if not exists uu_diem text check (char_length(uu_diem) <= 3000);
alter table private.ctkg_cuoc add column if not exists han_che text check (char_length(han_che) <= 3000);
alter table private.ctkg_cuoc add column if not exists kien_nghi text check (char_length(kien_nghi) <= 3000);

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
      ma_bieu, so_qd, ngay_qd, so_tb, ngay_tb, dv_so, dv_chuc_danh, uu_diem, han_che, kien_nghi)
    values (coalesce((p->>'nam')::int, 2027), chu, loai, btrim(p->>'ten'), nullif(btrim(p->>'noi_dung'),''),
      case when loai <> 'thuong_xuyen' then (p->>'tu_thang')::int end, case when loai <> 'thuong_xuyen' then (p->>'den_thang')::int end,
      coalesce((p->>'den_du_kien')::boolean, false), nullif(btrim(p->>'chi_dao'),''), nullif(btrim(p->>'tham_muu'),''), dt,
      coalesce((p->>'so_chua_ro')::int, 0), nullif(btrim(p->>'can_bo_sung'),''),
      coalesce((select max(thu_tu) + 10 from private.ctkg_cuoc), 10),
      ma, nullif(btrim(p->>'so_qd'),''), nullif(p->>'ngay_qd','')::date, nullif(btrim(p->>'so_tb'),''), nullif(p->>'ngay_tb','')::date,
      case when loai <> 'thuong_xuyen' then nullif(p->>'dv_so','')::int end, case when loai <> 'thuong_xuyen' then nullif(btrim(p->>'dv_chuc_danh'),'') end,
      case when loai <> 'thuong_xuyen' then nullif(btrim(p->>'uu_diem'),'') end, case when loai <> 'thuong_xuyen' then nullif(btrim(p->>'han_che'),'') end,
      case when loai <> 'thuong_xuyen' then nullif(btrim(p->>'kien_nghi'),'') end)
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
      uu_diem = case when p->>'loai' <> 'thuong_xuyen' then nullif(btrim(p->>'uu_diem'),'') end,
      han_che = case when p->>'loai' <> 'thuong_xuyen' then nullif(btrim(p->>'han_che'),'') end,
      kien_nghi = case when p->>'loai' <> 'thuong_xuyen' then nullif(btrim(p->>'kien_nghi'),'') end,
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

create or replace function private.tdn_xem_tat_ca() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select n.vai in ('admin','ubkt') or n.don_vi = 'UBKT' from private.tdn_nguoi() n), false)
$$;
create or replace function private.tdn_co_quan_toi() returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(c.ma), '{}') from private.tdn_co_quan c, private.tdn_nguoi() n where n.don_vi is not null and c.don_vi = n.don_vi
$$;
create or replace function private.tdn_duoc_tham_dinh() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select n.vai = 'admin' or n.don_vi = 'MTTQ' from private.tdn_nguoi() n), false)
$$;

create or replace function private.tdn_xem(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare nhap text[] := private.tdn_chu_nhap(); tat_ca boolean := private.tdn_xem_tat_ca(); cq text[] := private.tdn_co_quan_toi();
begin
  if (select vai from private.tdn_nguoi()) is null or (not tat_ca and cardinality(nhap) = 0 and cardinality(cq) = 0) then raise insufficient_privilege; end if;
  return jsonb_build_object(
    'nam_hien_tai', private.tdn_nam_nay(),
    'quyen', jsonb_build_object('nhap', to_jsonb(nhap), 'xem_tat_ca', tat_ca, 'tham_dinh', private.tdn_duoc_tham_dinh()),
    'to_chuc', coalesce((select jsonb_agg(jsonb_build_object('ma', u.id, 'ten', u.ten) order by u.stt)
      from public.tdk_units u where u.hieu_luc and u.cap_tren is null and u.bieu in ('A','B')), '[]'),
    'co_quan', coalesce((select jsonb_agg(jsonb_build_object('ma', c.ma, 'ten', c.ten) order by c.stt) from private.tdn_co_quan c), '[]'),
    'cuoc', coalesce((select jsonb_agg(x order by x->>'nam', x->>'tu_thang') from (
      select jsonb_build_object('id', c.id, 'nguon', 'phieu', 'nam', c.nam, 'chu_the', c.chu_the, 'loai', c.loai, 'linh_vuc', c.linh_vuc,
        'noi_dung', c.noi_dung, 'loai_vb', c.loai_vb, 'so_vb', c.so_vb, 'ngay_vb', c.ngay_vb, 'co_quan_vb', c.co_quan_vb, 'trich_yeu', c.trich_yeu,
        'tu_thang', c.tu_thang, 'den_thang', c.den_thang, 'doi_tuong_dang', to_jsonb(c.doi_tuong_dang), 'doi_tuong_cq', to_jsonb(c.doi_tuong_cq),
        'so_dang_vien', c.so_dang_vien, 'uu_diem', c.uu_diem, 'han_che', c.han_che, 'kien_nghi', c.kien_nghi,
        'tham_dinh', c.tham_dinh, 'y_kien_tham_dinh', c.y_kien_tham_dinh, 'sua', c.chu_the = any(nhap)) x
      from private.tdn_cuoc c
      where tat_ca or c.chu_the = any(nhap) or c.doi_tuong_cq && cq
      union all
      select jsonb_build_object('id', k.id, 'nguon', 'chuong_trinh', 'nam', k.nam, 'chu_the', k.chu_the, 'loai', k.loai, 'linh_vuc', null,
        'noi_dung', coalesce(nullif(btrim(k.noi_dung), ''), k.ten), 'tu_thang', k.tu_thang, 'den_thang', k.den_thang,
        'doi_tuong_dang', to_jsonb(k.doi_tuong), 'doi_tuong_cq', '[]'::jsonb, 'so_dang_vien', k.dv_so,
        'chi_dao', k.chi_dao, 'tham_muu', k.tham_muu, 'so_qd', k.so_qd, 'ngay_qd', k.ngay_qd, 'so_tb', k.so_tb, 'ngay_tb', k.ngay_tb,
        'uu_diem', k.uu_diem, 'han_che', k.han_che, 'kien_nghi', k.kien_nghi, 'sua', false)
      from private.ctkg_cuoc k where tat_ca and k.loai <> 'thuong_xuyen'
    ) s), '[]')
  );
end $$;

revoke all on function private.tdn_xem(jsonb) from public, anon;
grant execute on function private.tdn_xem(jsonb) to authenticated;
