-- Đoàn, Tổ kiểm tra, giám sát: mỗi cuộc có thể chia nhiều Đoàn, Tổ; mỗi Đoàn, Tổ kiểm tra, giám sát nhiều đối tượng.
-- Từ 7 thành viên trở lên là Đoàn, dưới 7 thành viên là Tổ (tên gọi do giao diện tự đặt, không lưu).
-- Cột doan (mảng): tv (số thành viên), dv (số đảng viên là đối tượng), cu (trong đó cấp ủy viên), cd (chức danh, không ghi họ tên),
-- dt (mã đối tượng của Đoàn, Tổ; phải thuộc danh sách đối tượng của cuộc). Cột dv_cap_uy là tổng số cấp ủy viên là đối tượng.
-- Các cột cũ (doi_tuong, dv_so, so_dang_vien, dv_chuc_danh) vẫn là tổng của cả cuộc nên số liệu đang dùng không đổi.
alter table private.ctkg_cuoc add column if not exists doan jsonb not null default '[]'::jsonb;
alter table private.ctkg_cuoc add column if not exists dv_cap_uy int;
alter table private.tdn_cuoc add column if not exists doan jsonb not null default '[]'::jsonb;
alter table private.tdn_cuoc add column if not exists dv_cap_uy int;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'ctkg_cuoc_dv_cap_uy_check') then
    alter table private.ctkg_cuoc add constraint ctkg_cuoc_dv_cap_uy_check check (dv_cap_uy is null or dv_cap_uy >= 0); end if;
  if not exists (select 1 from pg_constraint where conname = 'tdn_cuoc_dv_cap_uy_check') then
    alter table private.tdn_cuoc add constraint tdn_cuoc_dv_cap_uy_check check (dv_cap_uy is null or dv_cap_uy >= 0); end if;
end $$;

-- Chuẩn hóa danh sách Đoàn, Tổ gửi lên; số liệu không hợp lệ thì báo lỗi bằng câu chữ hành chính.
create or replace function private.ktgs_doan(d jsonb, dt text[], giu_ma boolean default false)
 returns jsonb
 language plpgsql
 stable
 set search_path to ''
as $function$
declare e jsonb; t jsonb; i int := 0; kq jsonb := '[]'; dv int; cu int; ma text[]; ten jsonb; m text;
begin
  if d is null or jsonb_typeof(d) <> 'array' then return '[]'; end if;
  if jsonb_array_length(d) > 30 then raise exception 'Đoàn, Tổ: một cuộc không quá 30 Đoàn, Tổ.'; end if;
  for e in select * from jsonb_array_elements(d) loop
    i := i + 1;
    if jsonb_typeof(e) <> 'object' then raise exception 'Đoàn, Tổ số %: thông tin chưa hợp lệ.', i; end if;
    if coalesce(e->>'tv','') !~ '^\d{1,3}$' or (e->>'tv')::int < 1 then raise exception 'Đoàn, Tổ số %: nhập số thành viên (từ 1 trở lên).', i; end if;
    if nullif(e->>'dv','') is not null and (e->>'dv') !~ '^\d{1,5}$' then raise exception 'Đoàn, Tổ số %: số đảng viên là số không âm.', i; end if;
    if nullif(e->>'cu','') is not null and (e->>'cu') !~ '^\d{1,5}$' then raise exception 'Đoàn, Tổ số %: số cấp ủy viên là số không âm.', i; end if;
    dv := nullif(e->>'dv','')::int; cu := nullif(e->>'cu','')::int;
    if cu is not null and dv is not null and cu > dv then raise exception 'Đoàn, Tổ số %: số cấp ủy viên không được lớn hơn số đảng viên.', i; end if;
    ma := coalesce((select array_agg(distinct x order by x) from jsonb_array_elements_text(coalesce(e->'dt','[]')) x where btrim(x) <> ''), '{}');
    if not ma <@ coalesce(dt, '{}') then raise exception 'Đoàn, Tổ số %: có đối tượng không thuộc danh sách đối tượng của cuộc.', i; end if;
    -- Tên đối tượng do khối ngoài Đảng ghi tự do; ma là đối tượng trong danh mục do Ủy ban Kiểm tra đối chiếu ('' là không thuộc danh mục).
    ten := '[]';
    for t in select * from jsonb_array_elements(case when jsonb_typeof(e->'ten') = 'array' then e->'ten' else '[]' end) loop
      if btrim(coalesce(t->>'t','')) = '' then continue; end if;
      if jsonb_array_length(ten) >= 60 then raise exception 'Đoàn, Tổ số %: không quá 60 tên đối tượng.', i; end if;
      m := case when giu_ma then t->>'ma' end;
      if m is not null and m <> '' and not exists (select 1 from public.tdk_units u where u.id = m and u.hieu_luc)
         and not exists (select 1 from private.tdn_co_quan c where c.ma = m) then
        raise exception 'Đoàn, Tổ số %: đối tượng đối chiếu không có trong danh mục.', i;
      end if;
      ten := ten || jsonb_build_array(jsonb_build_object('t', left(btrim(t->>'t'), 200), 'ma', m));
    end loop;
    kq := kq || jsonb_build_array(jsonb_build_object('tv', (e->>'tv')::int, 'dv', dv, 'cu', cu,
      'cd', nullif(left(btrim(coalesce(e->>'cd','')), 300), ''), 'dt', to_jsonb(ma), 'ten', ten));
  end loop;
  return kq;
end $function$;

-- Tổng số cấp ủy viên là đối tượng: cộng theo Đoàn, Tổ; cuộc chưa chia Đoàn, Tổ thì lấy số nhập chung.
create or replace function private.ktgs_cap_uy(p jsonb, dt text[])
 returns int
 language sql
 immutable
 set search_path to ''
as $function$
  select coalesce(
    (select sum((e->>'cu')::int)::int from jsonb_array_elements(private.ktgs_doan(p->'doan', dt)) e where e->>'cu' is not null),
    case when coalesce(p->>'dv_cap_uy','') ~ '^\d{1,5}$' then (p->>'dv_cap_uy')::int end)
$function$;

revoke all on function private.ktgs_doan(jsonb, text[], boolean) from public, anon, authenticated;

-- Ủy ban Kiểm tra thẩm định kết quả giám sát của Mặt trận Tổ quốc, đoàn thể (sau khi Mặt trận thẩm định đạt), Hội đồng nhân dân;
-- khi thẩm định, Ủy ban Kiểm tra đối chiếu tên đối tượng với danh mục. Thời gian đầu Ủy ban Kiểm tra được nhập thay các khối này.
alter table private.tdn_lich_su drop constraint if exists tdn_lich_su_hanh_dong_check;
alter table private.tdn_lich_su add constraint tdn_lich_su_hanh_dong_check check (hanh_dong in ('them','sua','xoa','tham_dinh','ubkt_tham_dinh'));
-- Cuộc ghi tên đối tượng tự do chưa có đối tượng trong danh mục cho đến khi Ủy ban Kiểm tra đối chiếu.
alter table private.tdn_cuoc drop constraint if exists tdn_cuoc_check1;
alter table private.tdn_cuoc add constraint tdn_cuoc_check1 check (cardinality(doi_tuong_dang) + cardinality(doi_tuong_cq) <= 80);
alter table private.tdn_cuoc add column if not exists ubkt_tham_dinh text;
alter table private.tdn_cuoc add column if not exists ubkt_y_kien text;
alter table private.tdn_cuoc add column if not exists ubkt_tham_dinh_luc timestamptz;
alter table private.tdn_cuoc add column if not exists nguoi_ubkt uuid;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'tdn_cuoc_ubkt_tham_dinh_check') then
    alter table private.tdn_cuoc add constraint tdn_cuoc_ubkt_tham_dinh_check check (ubkt_tham_dinh in ('cho','dat','tra')); end if;
end $$;

create or replace function private.tdn_la_ubkt() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select n.vai in ('admin','ubkt') or n.don_vi = 'UBKT' from private.tdn_nguoi() n), false)
$$;

create or replace function private.tdn_chu_nhap() returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce((select case
    when n.vai = 'admin' then array['ban_thuong_vu','uy_ban_kiem_tra','van_phong_dang_uy','ban_xay_dung_dang','mat_tran','doan_thanh_nien','hoi_phu_nu',
      'hoi_cuu_chien_binh','thuong_truc_hdnd','ban_kinh_te_ngan_sach','ban_van_hoa_xa_hoi']
    when n.vai = 'ubkt' or n.don_vi = 'UBKT' then array['uy_ban_kiem_tra','mat_tran','doan_thanh_nien','hoi_phu_nu','hoi_cuu_chien_binh',
      'thuong_truc_hdnd','ban_kinh_te_ngan_sach','ban_van_hoa_xa_hoi']
    when n.don_vi = 'VPĐU' then array['van_phong_dang_uy']
    when n.don_vi = 'Ban Xây dựng Đảng' then array['ban_xay_dung_dang']
    when n.don_vi = 'MTTQ' then array['mat_tran','doan_thanh_nien','hoi_phu_nu','hoi_cuu_chien_binh']
    when n.don_vi = 'HĐND' then array['thuong_truc_hdnd','ban_kinh_te_ngan_sach','ban_van_hoa_xa_hoi']
    else array[]::text[] end from private.tdn_nguoi() n where n.vai is not null), array[]::text[])
$$;

-- Mặt trận thẩm định đạt kết quả giám sát của đoàn thể thì chuyển Ủy ban Kiểm tra thẩm định.
create or replace function private.tdn_tham_dinh(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare cu private.tdn_cuoc; kq text := p->>'ket_qua'; yk text := nullif(btrim(p->>'y_kien'), '');
begin
  if not private.tdn_duoc_tham_dinh() then raise insufficient_privilege; end if;
  select * into cu from private.tdn_cuoc where id = nullif(p->>'id', '')::uuid for update;
  if cu.id is null or cu.chu_the not in ('doan_thanh_nien','hoi_phu_nu','hoi_cuu_chien_binh') then raise exception 'Không tìm thấy cuộc giám sát của đoàn thể.'; end if;
  if kq not in ('dat','tra') then raise exception 'Kết quả thẩm định không hợp lệ.'; end if;
  if kq = 'tra' and yk is null then raise exception 'Ghi lý do trả lại.'; end if;
  update private.tdn_cuoc set tham_dinh = kq, y_kien_tham_dinh = yk, tham_dinh_luc = now(), nguoi_tham_dinh = auth.uid(),
    ubkt_tham_dinh = case when kq = 'dat' then 'cho' end, ubkt_y_kien = null
  where id = cu.id returning * into cu;
  insert into private.tdn_lich_su(cuoc_id, hanh_dong, du_lieu) values (cu.id, 'tham_dinh', jsonb_build_object('ket_qua', kq, 'y_kien', yk));
  return jsonb_build_object('id', cu.id, 'tham_dinh', kq);
end $$;

-- Ủy ban Kiểm tra thẩm định: đối chiếu từng tên đối tượng (theo thứ tự Đoàn, Tổ và tên) với danh mục rồi kết luận đạt hoặc trả lại.
create or replace function private.tdn_ubkt_tham_dinh(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare cu private.tdn_cuoc; kq text := p->>'ket_qua'; yk text := nullif(btrim(p->>'y_kien'), ''); dc jsonb := coalesce(p->'doi_chieu', '[]');
  moi jsonb := '[]'; e jsonb; t jsonb; i int := 0; j int; ten jsonb; m text; con int := 0;
begin
  if not private.tdn_la_ubkt() then raise insufficient_privilege; end if;
  select * into cu from private.tdn_cuoc where id = nullif(p->>'id', '')::uuid for update;
  if cu.id is null or private.tdn_chu_dang(cu.chu_the) then raise exception 'Không tìm thấy cuộc giám sát cần thẩm định.'; end if;
  if kq not in ('dat','tra') then raise exception 'Kết quả thẩm định không hợp lệ.'; end if;
  if kq = 'tra' and yk is null then raise exception 'Ghi lý do trả lại.'; end if;
  for e in select * from jsonb_array_elements(cu.doan) loop
    i := i + 1; j := 0; ten := '[]';
    for t in select * from jsonb_array_elements(coalesce(e->'ten', '[]')) loop
      j := j + 1;
      m := dc->(i - 1)->>(j - 1);
      if m is not null and m <> '' and not exists (select 1 from public.tdk_units u where u.id = m and u.hieu_luc)
         and not exists (select 1 from private.tdn_co_quan c where c.ma = m) then
        raise exception 'Đối tượng đối chiếu không có trong danh mục.';
      end if;
      if m is null then con := con + 1; end if;
      ten := ten || jsonb_build_array(jsonb_build_object('t', t->>'t', 'ma', m));
    end loop;
    moi := moi || jsonb_build_array(jsonb_set(e, '{ten}', ten));
  end loop;
  if kq = 'dat' and con > 0 then raise exception 'Còn % đối tượng chưa đối chiếu với danh mục.', con; end if;
  update private.tdn_cuoc k set doan = moi, ubkt_tham_dinh = kq, ubkt_y_kien = yk, ubkt_tham_dinh_luc = now(), nguoi_ubkt = auth.uid(),
    doi_tuong_dang = coalesce((select array_agg(distinct x->>'ma') from jsonb_array_elements(moi) d, jsonb_array_elements(d->'ten') x
      where exists (select 1 from public.tdk_units u where u.id = x->>'ma')), '{}'),
    doi_tuong_cq = coalesce((select array_agg(distinct x->>'ma') from jsonb_array_elements(moi) d, jsonb_array_elements(d->'ten') x
      where exists (select 1 from private.tdn_co_quan c where c.ma = x->>'ma')), '{}')
  where k.id = cu.id;
  insert into private.tdn_lich_su(cuoc_id, hanh_dong, du_lieu) values (cu.id, 'ubkt_tham_dinh', jsonb_build_object('ket_qua', kq, 'y_kien', yk, 'doi_chieu', dc));
  return jsonb_build_object('id', cu.id, 'ubkt_tham_dinh', kq);
end $$;
create or replace function public.tdn_ubkt_tham_dinh(p jsonb) returns jsonb language sql security invoker set search_path = '' as $$ select private.tdn_ubkt_tham_dinh(p) $$;
revoke all on function private.tdn_la_ubkt(), private.tdn_chu_nhap(), private.tdn_tham_dinh(jsonb), private.tdn_ubkt_tham_dinh(jsonb) from public, anon, authenticated;
grant execute on function private.tdn_tham_dinh(jsonb), private.tdn_ubkt_tham_dinh(jsonb) to authenticated;
revoke all on function public.tdn_ubkt_tham_dinh(jsonb) from public, anon;
grant execute on function public.tdn_ubkt_tham_dinh(jsonb) to authenticated;
revoke all on function private.ktgs_cap_uy(jsonb, text[]) from public, anon, authenticated;

create or replace function private.ctkg_luu(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
    where not exists (select 1 from public.tdk_units u where u.id = x and u.hieu_luc and u.cap_tren is null and u.bieu in ('A','B','C'));
  if sai > 0 then return jsonb_build_object('loi','Có đối tượng không thuộc danh sách tổ chức đảng trực thuộc, cơ quan tham mưu, giúp việc.'); end if;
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
  update private.ctkg_cuoc k set doan = case when k.loai = 'thuong_xuyen' then '[]'::jsonb else private.ktgs_doan(p->'doan', k.doi_tuong) end,
    dv_cap_uy = case when k.loai = 'thuong_xuyen' then null else private.ktgs_cap_uy(p, k.doi_tuong) end
  where k.id = moi.id;
  return jsonb_build_object('id', moi.id);
exception
  when raise_exception then
    if sqlerrm like 'Đoàn, Tổ%' then return jsonb_build_object('loi', sqlerrm); end if;
    raise;
  when insufficient_privilege then raise;
  when check_violation or invalid_text_representation or not_null_violation or numeric_value_out_of_range
    or invalid_datetime_format or datetime_field_overflow then
    return jsonb_build_object('loi','Thông tin chưa hợp lệ: kiểm tra tên cuộc, tháng thực hiện và ngày văn bản.');
end $function$;

create or replace function private.tdn_luu(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  nhap text[] := private.tdn_chu_nhap();
  v_id uuid := nullif(p->>'id', '')::uuid;
  cu private.tdn_cuoc;
  chu text := p->>'chu_the';
  dang boolean := private.tdn_chu_dang(p->>'chu_the');
  v_nam int := (p->>'nam')::int;
  nay int := private.tdn_nam_nay();
  dt text[] := coalesce((select array_agg(distinct v) from jsonb_array_elements_text(coalesce(p->'doi_tuong', '[]')) v where btrim(v) <> ''), '{}');
  da_lam boolean;
  moi private.tdn_cuoc;
  ubkt boolean := private.tdn_la_ubkt();
  gui boolean := coalesce((p->>'gui')::boolean, false);
begin
  if cardinality(nhap) = 0 then raise insufficient_privilege; end if;
  if v_id is not null then
    select * into cu from private.tdn_cuoc where id = v_id for update;
    if cu.id is null then raise exception 'Không tìm thấy cuộc cần sửa.'; end if;
    if not cu.chu_the = any(nhap) then raise insufficient_privilege; end if;
  end if;
  if chu is null or not chu = any(nhap) then raise exception 'Tài khoản không được nhập cuộc của chủ thể này.'; end if;
  if v_nam is null or v_nam not between 2000 and nay + 5 then raise exception 'Năm không hợp lệ.'; end if;
  if chu in ('ban_thuong_vu','uy_ban_kiem_tra') and v_nam > nay then
    raise exception 'Chương trình năm sau của Ban Thường vụ, Ủy ban Kiểm tra nhập tại trang Chương trình kiểm tra, giám sát.';
  end if;
  if (dang and p->>'loai' not in ('kiem_tra','giam_sat','kiem_soat_tai_san')) or (p->>'loai' = 'kiem_soat_tai_san' and chu <> 'uy_ban_kiem_tra')
     or (not dang and p->>'loai' is distinct from 'giam_sat') then
    raise exception 'Loại cuộc không phù hợp với chủ thể.';
  end if;
  -- Khối ngoài Đảng (Mặt trận, đoàn thể, Hội đồng nhân dân) ghi tên đối tượng tự do theo Đoàn, Tổ; Ủy ban Kiểm tra đối chiếu với danh mục khi thẩm định.
  if cardinality(dt) = 0 and not (not dang and exists (select 1 from jsonb_array_elements(case when jsonb_typeof(p->'doan') = 'array' then p->'doan' else '[]' end) e,
      jsonb_array_elements(case when jsonb_typeof(e->'ten') = 'array' then e->'ten' else '[]' end) t where btrim(coalesce(t->>'t', '')) <> '')) then
    raise exception 'Chọn hoặc ghi tên ít nhất một đối tượng.';
  end if;
  if dang and exists (select 1 from unnest(dt) v where not exists (select 1 from public.tdk_units u where u.id = v and u.hieu_luc)) then
    raise exception 'Đối tượng phải là tổ chức đảng trực thuộc.';
  end if;
  if not dang and exists (select 1 from unnest(dt) v where not exists (select 1 from private.tdn_co_quan c where c.ma = v)) then
    raise exception 'Đối tượng phải là cơ quan, đơn vị chính quyền.';
  end if;
  if coalesce((p->>'tu_thang')::int, 0) not between 1 and 12 or coalesce((p->>'den_thang')::int, 0) not between 1 and 12
     or (p->>'den_thang')::int < (p->>'tu_thang')::int then
    raise exception 'Thời gian không hợp lệ.';
  end if;
  if nullif(p->>'so_dang_vien', '') is not null and (p->>'so_dang_vien') !~ '^\d+$' then raise exception 'Số đảng viên là số không âm.'; end if;
  da_lam := v_nam <= nay;
  if v_id is null then
    insert into private.tdn_cuoc(nam, chu_the, loai, linh_vuc, noi_dung, loai_vb, so_vb, ngay_vb, co_quan_vb, trich_yeu, tu_thang, den_thang,
      doi_tuong_dang, doi_tuong_cq, so_dang_vien, uu_diem, han_che, kien_nghi, tham_dinh)
    values (v_nam, chu, p->>'loai', p->>'linh_vuc', btrim(p->>'noi_dung'), nullif(btrim(p->>'loai_vb'), ''), nullif(btrim(p->>'so_vb'), ''),
      nullif(p->>'ngay_vb', '')::date, nullif(btrim(p->>'co_quan_vb'), ''), nullif(btrim(p->>'trich_yeu'), ''),
      (p->>'tu_thang')::int, (p->>'den_thang')::int, case when dang then dt else '{}' end, case when dang then '{}' else dt end,
      nullif(p->>'so_dang_vien', '')::int,
      case when da_lam then nullif(btrim(p->>'uu_diem'), '') end, case when da_lam then nullif(btrim(p->>'han_che'), '') end,
      case when da_lam then nullif(btrim(p->>'kien_nghi'), '') end,
      case when chu in ('doan_thanh_nien','hoi_phu_nu','hoi_cuu_chien_binh') and not ubkt then 'cho' end)
    returning * into moi;
    insert into private.tdn_lich_su(cuoc_id, hanh_dong, du_lieu) values (moi.id, 'them', to_jsonb(moi));
  else
    update private.tdn_cuoc set nam = v_nam, chu_the = chu, loai = p->>'loai', linh_vuc = p->>'linh_vuc', noi_dung = btrim(p->>'noi_dung'),
      loai_vb = nullif(btrim(p->>'loai_vb'), ''), so_vb = nullif(btrim(p->>'so_vb'), ''), ngay_vb = nullif(p->>'ngay_vb', '')::date,
      co_quan_vb = nullif(btrim(p->>'co_quan_vb'), ''), trich_yeu = nullif(btrim(p->>'trich_yeu'), ''),
      tu_thang = (p->>'tu_thang')::int, den_thang = (p->>'den_thang')::int,
      doi_tuong_dang = case when dang then dt else '{}' end, doi_tuong_cq = case when dang then '{}' else dt end,
      so_dang_vien = nullif(p->>'so_dang_vien', '')::int,
      uu_diem = case when da_lam then nullif(btrim(p->>'uu_diem'), '') end, han_che = case when da_lam then nullif(btrim(p->>'han_che'), '') end,
      kien_nghi = case when da_lam then nullif(btrim(p->>'kien_nghi'), '') end,
      tham_dinh = case when chu in ('doan_thanh_nien','hoi_phu_nu','hoi_cuu_chien_binh') and not ubkt then 'cho' end,
      y_kien_tham_dinh = case when chu in ('doan_thanh_nien','hoi_phu_nu','hoi_cuu_chien_binh') then y_kien_tham_dinh end,
      sua_luc = now(), nguoi_sua = auth.uid()
    where id = v_id returning * into moi;
    insert into private.tdn_lich_su(cuoc_id, hanh_dong, du_lieu) values (moi.id, 'sua', to_jsonb(moi));
  end if;
  update private.tdn_cuoc k set
    doan = case when dang then private.ktgs_doan(p->'doan', k.doi_tuong_dang) else private.ktgs_doan(p->'doan', dt, ubkt) end,
    dv_cap_uy = private.ktgs_cap_uy(p, case when dang then k.doi_tuong_dang else dt end),
    ubkt_tham_dinh = case when dang then null
      when k.chu_the in ('doan_thanh_nien','hoi_phu_nu','hoi_cuu_chien_binh') and k.tham_dinh is not null then null
      when gui then 'cho' end,
    ubkt_y_kien = case when gui then null else k.ubkt_y_kien end
  where k.id = moi.id;
  if not dang then
    -- Đối tượng trong danh mục lấy từ kết quả đối chiếu (chỉ Ủy ban Kiểm tra được ghi).
    update private.tdn_cuoc k set
      doi_tuong_dang = coalesce((select array_agg(distinct t->>'ma') from jsonb_array_elements(k.doan) e, jsonb_array_elements(e->'ten') t
        where exists (select 1 from public.tdk_units u where u.id = t->>'ma')), '{}'),
      doi_tuong_cq = coalesce((select array_agg(distinct x) from (select unnest(dt) x union
        select t->>'ma' from jsonb_array_elements(k.doan) e, jsonb_array_elements(e->'ten') t
        where exists (select 1 from private.tdn_co_quan c where c.ma = t->>'ma')) s), '{}')
    where k.id = moi.id;
  end if;
  return jsonb_build_object('id', moi.id);
end $$;

create or replace function private.tdn_xem(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare nhap text[] := private.tdn_chu_nhap(); tat_ca boolean := private.tdn_xem_tat_ca(); cq text[] := private.tdn_co_quan_toi();
begin
  if (select vai from private.tdn_nguoi()) is null or (not tat_ca and cardinality(nhap) = 0 and cardinality(cq) = 0) then raise insufficient_privilege; end if;
  return jsonb_build_object(
    'nam_hien_tai', private.tdn_nam_nay(),
    'quyen', jsonb_build_object('nhap', to_jsonb(nhap), 'xem_tat_ca', tat_ca, 'tham_dinh', private.tdn_duoc_tham_dinh(), 'ubkt_tham_dinh', private.tdn_la_ubkt()),
    'to_chuc', coalesce((select jsonb_agg(jsonb_build_object('ma', u.id, 'ten', u.ten) order by u.stt)
      from public.tdk_units u where u.hieu_luc and u.cap_tren is null and u.bieu in ('A','B')), '[]'),
    'co_quan_tm', coalesce((select jsonb_agg(jsonb_build_object('ma', u.id, 'ten', u.ten) order by u.stt) from public.tdk_units u where u.hieu_luc and u.cap_tren is null and u.bieu = 'C'), '[]'),
    'co_quan', coalesce((select jsonb_agg(jsonb_build_object('ma', c.ma, 'ten', c.ten) order by c.stt) from private.tdn_co_quan c), '[]'),
    'cuoc', coalesce((select jsonb_agg(x order by x->>'nam', x->>'tu_thang') from (
      select jsonb_build_object('id', c.id, 'nguon', 'phieu', 'nam', c.nam, 'chu_the', c.chu_the, 'loai', c.loai, 'linh_vuc', c.linh_vuc,
        'noi_dung', c.noi_dung, 'loai_vb', c.loai_vb, 'so_vb', c.so_vb, 'ngay_vb', c.ngay_vb, 'co_quan_vb', c.co_quan_vb, 'trich_yeu', c.trich_yeu,
        'tu_thang', c.tu_thang, 'den_thang', c.den_thang, 'doi_tuong_dang', to_jsonb(c.doi_tuong_dang), 'doi_tuong_cq', to_jsonb(c.doi_tuong_cq),
        'so_dang_vien', c.so_dang_vien, 'uu_diem', c.uu_diem, 'han_che', c.han_che, 'kien_nghi', c.kien_nghi,
        'tham_dinh', c.tham_dinh, 'y_kien_tham_dinh', c.y_kien_tham_dinh, 'sua', c.chu_the = any(nhap), 'doan', c.doan, 'dv_cap_uy', c.dv_cap_uy, 'ubkt_tham_dinh', c.ubkt_tham_dinh, 'ubkt_y_kien', c.ubkt_y_kien, 'ubkt_luc', c.ubkt_tham_dinh_luc) x
      from private.tdn_cuoc c
      where tat_ca or c.chu_the = any(nhap) or c.doi_tuong_cq && cq
      union all
      select jsonb_build_object('id', k.id, 'nguon', 'chuong_trinh', 'nam', k.nam, 'chu_the', k.chu_the, 'loai', k.loai, 'linh_vuc', null,
        'noi_dung', coalesce(nullif(btrim(k.noi_dung), ''), k.ten), 'tu_thang', k.tu_thang, 'den_thang', k.den_thang,
        'doi_tuong_dang', to_jsonb(k.doi_tuong), 'doi_tuong_cq', '[]'::jsonb, 'so_dang_vien', k.dv_so,
        'chi_dao', k.chi_dao, 'tham_muu', k.tham_muu, 'so_qd', k.so_qd, 'ngay_qd', k.ngay_qd, 'so_tb', k.so_tb, 'ngay_tb', k.ngay_tb,
        'uu_diem', k.uu_diem, 'han_che', k.han_che, 'kien_nghi', k.kien_nghi, 'sua', false, 'doan', k.doan, 'dv_cap_uy', k.dv_cap_uy)
      from private.ctkg_cuoc k where tat_ca and k.loai <> 'thuong_xuyen'
    ) s), '[]')
  );
end $function$;
