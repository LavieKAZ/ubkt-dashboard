-- Liên thông chương trình kiểm tra, giám sát với Biểu thống kê tình hình thực hiện nhiệm vụ kiểm tra, giám sát
-- và kỷ luật Đảng (nộp Ủy ban Kiểm tra Thành ủy hằng tháng) và với kế hoạch của tổ chức đảng trực thuộc.
-- 1. Mỗi cuộc gắn một mục của Biểu thống kê (public.tdk_tk_loai), số, ngày quyết định và thông báo kết luận.
-- 2. Dòng kế hoạch của đơn vị có tháng thực hiện và mục của Biểu thống kê.
-- 3. Mục khai số liệu tháng có thể gắn với cuộc trong chương trình; nếu chưa gắn thì đối chiếu theo số văn bản.

alter table private.ctkg_cuoc add column if not exists ma_bieu text references public.tdk_tk_loai(ma);
alter table private.ctkg_cuoc add column if not exists so_qd text check (char_length(so_qd) <= 100);
alter table private.ctkg_cuoc add column if not exists ngay_qd date;
alter table private.ctkg_cuoc add column if not exists so_tb text check (char_length(so_tb) <= 100);
alter table private.ctkg_cuoc add column if not exists ngay_tb date;

alter table tdk_private.kh_dong add column if not exists tu_thang int check (tu_thang between 1 and 12);
alter table tdk_private.kh_dong add column if not exists den_thang int check (den_thang between 1 and 12);
alter table tdk_private.kh_dong add column if not exists ma_bieu text references public.tdk_tk_loai(ma);

alter table public.tdk_tk_muc add column if not exists ctkg_cuoc uuid references private.ctkg_cuoc(id) on delete set null;
create index if not exists tdk_tk_muc_ctkg_idx on public.tdk_tk_muc(ctkg_cuoc) where ctkg_cuoc is not null;

-- Các mục của Biểu thống kê được chọn theo chủ thể và loại cuộc. Phần ghi đầu tiên là mặc định.
create or replace function private.ctkg_ma_hop_le(chu text, loai text) returns text[]
language sql immutable set search_path = '' as $$
  select case
    when chu = 'ban_thuong_vu' and loai = 'kiem_tra' then array['I_K30','I_KDH']
    when chu = 'ban_thuong_vu' and loai = 'giam_sat' then array['I_GSCD']
    when chu = 'uy_ban_kiem_tra' and loai = 'kiem_tra' then array['II_KNV','II_KTHKL','II_TCD','II_DP','II_KDH']
    when chu = 'uy_ban_kiem_tra' and loai = 'giam_sat' then array['II_GSCD']
    when chu = 'uy_ban_kiem_tra' and loai = 'kiem_soat_tai_san' then array['II_XMTS']
    else array[]::text[] end
$$;
-- Dòng kế hoạch của đơn vị: chi bộ (biểu A) chỉ có phần I; đảng bộ (biểu B) có phần I và phần II.
create or replace function tdk_private.kh_ma_hop_le(bieu text, loai text) returns text[]
language sql immutable set search_path = '' as $$
  select case
    when loai = 'kt' and bieu = 'A' then array['I_K30','I_KDH']
    when loai = 'kt' and bieu = 'B' then array['I_K30','I_KDH','II_KNV','II_KTHKL','II_TCD','II_DP','II_KDH']
    when loai = 'cd' and bieu = 'A' then array['I_GSCD']
    when loai = 'cd' and bieu = 'B' then array['I_GSCD','II_GSCD']
    else array[]::text[] end
$$;
-- Tháng suy ra từ mốc thời gian ghi bằng chữ (dòng kế hoạch nộp trước khi có ô tháng): "tháng 3", "quý II".
create or replace function tdk_private.kh_thang_chu(t text) returns int[]
language plpgsql immutable set search_path = '' as $$
declare s text := lower(coalesce(t,'')); ds int[] := '{}'; m text[]; q int;
begin
  for m in select regexp_matches(s, 'th[aá]ng\s*0?(1[0-2]|[1-9])(?![0-9])', 'g') loop ds := ds || m[1]::int; end loop;
  for m in select regexp_matches(s, 'qu[yý]\s*(iv|iii|ii|i|[1-4])(?![a-z0-9])', 'g') loop
    q := case m[1] when 'i' then 1 when 'ii' then 2 when 'iii' then 3 when 'iv' then 4 else m[1]::int end;
    ds := ds || (q*3-2) || (q*3);
  end loop;
  if cardinality(ds) = 0 then return null; end if;
  return array[(select min(x) from unnest(ds) x), (select max(x) from unnest(ds) x)];
end $$;

-- Gắn mục của Biểu thống kê cho các cuộc đã có.
update private.ctkg_cuoc set ma_bieu = case
    when chu_the = 'uy_ban_kiem_tra' and loai = 'kiem_tra' and ten ilike '%thi hành kỷ luật%' then 'II_KTHKL'
    when chu_the = 'uy_ban_kiem_tra' and loai = 'kiem_tra' and ten ilike '%tài chính%' then 'II_TCD'
    else (private.ctkg_ma_hop_le(chu_the, loai))[1] end
  where ma_bieu is null and loai in ('kiem_tra','giam_sat');

create or replace function private.ctkg_xem(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n int := coalesce((p->>'nam')::int, 2027);
begin
  if private.ctkg_vai_tro() is null then raise insufficient_privilege; end if;
  return jsonb_build_object(
    'nam', n,
    'quyen', jsonb_build_object('ban_thuong_vu', private.ctkg_duoc_sua('ban_thuong_vu'), 'uy_ban_kiem_tra', private.ctkg_duoc_sua('uy_ban_kiem_tra')),
    'bieu', coalesce((select jsonb_agg(jsonb_build_object('ma', l.ma, 'phan', l.phan, 'ten', l.ten) order by l.phan, l.stt)
      from public.tdk_tk_loai l where l.kieu = 'cuoc'), '[]'),
    'cuoc', coalesce((select jsonb_agg((to_jsonb(c) - 'nguoi_sua') || jsonb_build_object('da_khai', coalesce((
        select jsonb_agg(distinct jsonb_build_object('ky', pe.ten, 'thang', extract(month from pe.tu_ngay)::int, 'dat', b.trang_thai = 'dat'))
        from public.tdk_tk_muc m join public.tdk_tk_bao_cao b on b.id = m.bao_cao_id
        join public.tdk_periods pe on pe.id = b.period_id join public.tdk_units uu on uu.id = b.unit_id
        where extract(year from pe.tu_ngay) = n and (m.ctkg_cuoc = c.id or (m.ctkg_cuoc is null and uu.cap_tk = 'F' and m.loai = c.ma_bieu
          and nullif(lower(regexp_replace(m.so_vb, '\s', '', 'g')), '') in (lower(regexp_replace(c.so_qd, '\s', '', 'g')), lower(regexp_replace(c.so_tb, '\s', '', 'g')))))
      ), '[]')) order by c.thu_tu, c.tao_luc) from private.ctkg_cuoc c where c.nam = n), '[]'),
    'han', (select jsonb_object_agg(h.bieu, h.han) from tdk_private.kh_han h where h.nam = n),
    'don_vi', coalesce((select jsonb_agg(jsonb_build_object(
        'id', u.id, 'ten', u.ten, 'loai', u.bieu, 'stt', u.stt,
        'chi_bo', coalesce((select jsonb_agg(s.ten order by s.stt) from public.tdk_units s where s.cap_tren = u.id and s.hieu_luc), '[]'),
        'ke_hoach', (select k.trang_thai from tdk_private.kh_nam k where k.don_vi = u.id and k.nam = n),
        'dieu_kien', (select tdk_private.kh_danh_gia(k) from tdk_private.kh_nam k where k.don_vi = u.id and k.nam = n),
        'ho_so', (select count(*) from tdk_private.muc_dia_ban m where m.don_vi = u.id),
        'tu_thuc_hien', coalesce((select jsonb_agg(jsonb_build_object('stt', d.stt, 'loai', d.loai, 'noi_dung', d.noi_dung, 'doi_tuong', d.doi_tuong,
            'thoi_gian', d.thoi_gian, 'ma_bieu', d.ma_bieu,
            'tu', coalesce(d.tu_thang, (tdk_private.kh_thang_chu(d.thoi_gian))[1]),
            'den', coalesce(d.den_thang, d.tu_thang, (tdk_private.kh_thang_chu(d.thoi_gian))[2]),
            'uoc', d.tu_thang is null) order by d.stt)
          from tdk_private.kh_nam k join tdk_private.kh_dong d on d.ke_hoach = k.id and d.phien_ban = k.phien_ban
          where k.don_vi = u.id and k.nam = n), '[]'),
        'thang_nop', coalesce((select jsonb_agg(jsonb_build_object('thang', extract(month from pe.tu_ngay)::int, 'trang_thai', b.trang_thai,
            'khong_phat_sinh', b.khong_phat_sinh) order by pe.tu_ngay)
          from public.tdk_tk_bao_cao b join public.tdk_periods pe on pe.id = b.period_id
          where b.unit_id = u.id and pe.loai = 'thang' and extract(year from pe.tu_ngay) = n), '[]'),
        'so_lieu', coalesce((select jsonb_agg(jsonb_build_object('loai', m.loai, 'thang', extract(month from pe.tu_ngay)::int, 'dat', b.trang_thai = 'dat')
            order by pe.tu_ngay, m.stt)
          from public.tdk_tk_muc m join public.tdk_tk_bao_cao b on b.id = m.bao_cao_id join public.tdk_periods pe on pe.id = b.period_id
          join public.tdk_tk_loai l on l.ma = m.loai and l.kieu = 'cuoc'
          where b.unit_id = u.id and extract(year from pe.tu_ngay) = n), '[]')
      ) order by u.stt) from public.tdk_units u where u.hieu_luc and u.cap_tren is null and u.bieu in ('A','B')), '[]')
  );
end $$;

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
      ma_bieu, so_qd, ngay_qd, so_tb, ngay_tb)
    values (coalesce((p->>'nam')::int, 2027), chu, loai, btrim(p->>'ten'), nullif(btrim(p->>'noi_dung'),''),
      case when loai <> 'thuong_xuyen' then (p->>'tu_thang')::int end, case when loai <> 'thuong_xuyen' then (p->>'den_thang')::int end,
      coalesce((p->>'den_du_kien')::boolean, false), nullif(btrim(p->>'chi_dao'),''), nullif(btrim(p->>'tham_muu'),''), dt,
      coalesce((p->>'so_chua_ro')::int, 0), nullif(btrim(p->>'can_bo_sung'),''),
      coalesce((select max(thu_tu) + 10 from private.ctkg_cuoc), 10),
      ma, nullif(btrim(p->>'so_qd'),''), nullif(p->>'ngay_qd','')::date, nullif(btrim(p->>'so_tb'),''), nullif(p->>'ngay_tb','')::date)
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

-- Nộp kế hoạch của đơn vị: nhận thêm tháng và mục của Biểu thống kê cho từng dòng. Giá trị không hợp lệ được bỏ trống.
create or replace function tdk_private.kh_nop(p jsonb) returns text
language plpgsql security definer set search_path='' as $$
declare
  u text:=p->>'don_vi'; n int:=2027; b text; ma text; tt text:=p->>'trang_thai';
  cu tdk_private.kh_nam; moi tdk_private.kh_nam;
  ly text:=btrim(coalesce(p->>'ly_do','')); ds jsonb:=coalesce(p->'dong','[]');
begin
  select value into ma from public.tdk_settings where key='ma_nop';
  if coalesce(btrim(ma),'')<>'' and btrim(coalesce(p->>'ma_nop',''))<>btrim(ma) then return 'ma'; end if;
  select bieu into b from public.tdk_units where id=u and hieu_luc and cap_tren is null and bieu in ('A','B') for update;
  if not found or (p->>'nam')::int is distinct from n then return 'don_vi'; end if;
  select * into cu from tdk_private.kh_nam where don_vi=u and nam=n;
  if cu.trang_thai='ban_hanh' then
    if tt is distinct from 'ban_hanh' then return 'lui'; end if;
    if ly='' then return 'ly_do'; end if;
  end if;
  if (b='A' and p->>'chi_uy' is null) or jsonb_typeof(ds)<>'array' or jsonb_array_length(ds)>200
    or (tt='ban_hanh' and (nullif(btrim(p->>'so'),'') is null or nullif(p->>'ngay','') is null
    or nullif(btrim(p->>'trich_yeu'),'') is null)) then return 'thieu'; end if;
  insert into tdk_private.kh_nam(don_vi,nam,chi_uy,dang_vien,to_dang,trang_thai,so,ngay,trich_yeu)
  values(u,n,case when b='A' then (p->>'chi_uy')::boolean end,(p->>'dang_vien')::int,(p->>'to_dang')::boolean,tt,
    case when tt='ban_hanh' then btrim(p->>'so') end,case when tt='ban_hanh' then (p->>'ngay')::date end,
    case when tt='ban_hanh' then btrim(p->>'trich_yeu') end)
  on conflict(don_vi,nam) do update set chi_uy=excluded.chi_uy,dang_vien=excluded.dang_vien,to_dang=excluded.to_dang,
    trang_thai=excluded.trang_thai,so=excluded.so,ngay=excluded.ngay,trich_yeu=excluded.trich_yeu,phien_ban=cu.phien_ban+1
  returning * into moi;
  insert into tdk_private.kh_dong(ke_hoach,phien_ban,stt,loai,noi_dung,doi_tuong,thoi_gian,phuong_phap,phan_cong,tu_thang,den_thang,ma_bieu)
    select moi.id,moi.phien_ban,i,d->>'loai',d->>'noi_dung',d->>'doi_tuong',d->>'thoi_gian',d->>'phuong_phap',d->>'phan_cong',
      t.tu, case when t.tu is not null then greatest(t.tu, coalesce(t.den, t.tu)) end,
      case when d->>'ma_bieu' = any(tdk_private.kh_ma_hop_le(b, d->>'loai')) then d->>'ma_bieu' end
    from jsonb_array_elements(ds) with ordinality as x(d,i)
    cross join lateral (select case when d->>'tu_thang' ~ '^(1[0-2]|[1-9])$' then (d->>'tu_thang')::int end as tu,
                               case when d->>'den_thang' ~ '^(1[0-2]|[1-9])$' then (d->>'den_thang')::int end as den) t;
  insert into tdk_private.kh_lich_su(doi_tuong,nam,truoc,sau,ly_do) values(u,n,to_jsonb(cu),to_jsonb(moi),ly);
  if tt='ban_hanh' then
    insert into tdk_private.muc_dia_ban(don_vi,nhom,so,ngay,trich_yeu,nguon,ma_nguon)
      values(u,'Kế hoạch kiểm tra, giám sát',moi.so,moi.ngay,moi.trich_yeu,'kh_nam',moi.id::text)
      on conflict(nguon,ma_nguon) do update set so=excluded.so,ngay=excluded.ngay,trich_yeu=excluded.trich_yeu;
  end if;
  return 'ok';
exception when others then
  raise log 'kh_nop %',sqlstate;
  return 'loi';
end $$;

-- Mốc thời gian: đạt khi có tháng thực hiện hoặc có ghi mốc bằng chữ.
create or replace function tdk_private.kh_danh_gia(k tdk_private.kh_nam) returns text
language sql stable security definer set search_path='' as $$
  select case
    when k.trang_thai is distinct from 'ban_hanh' then 'Chưa xét'
    when count(*)=0 then 'Thiếu nội dung'
    when bool_or(coalesce(btrim(noi_dung),'')='') then 'Thiếu nội dung'
    when bool_or(coalesce(btrim(doi_tuong),'')='') then 'Thiếu đối tượng'
    when bool_or(coalesce(btrim(thoi_gian),'')='' and tu_thang is null) then 'Thiếu mốc thời gian'
    when bool_or(coalesce(btrim(phuong_phap),'')='') then 'Thiếu phương pháp'
    when bool_or(coalesce(btrim(phan_cong),'')='') then 'Thiếu phân công'
    when k.chi_uy is null then 'Đạt'
    when k.chi_uy or k.dang_vien>30 then case when bool_or(loai='cd') then 'Đạt' else 'Thiếu giám sát chuyên đề' end
    when bool_or(loai='tx') then 'Đạt' else 'Thiếu giám sát thường xuyên' end
  from tdk_private.kh_dong where ke_hoach=k.id and phien_ban=k.phien_ban
$$;

revoke all on function private.ctkg_ma_hop_le(text,text), tdk_private.kh_ma_hop_le(text,text), tdk_private.kh_thang_chu(text) from public, anon, authenticated;
revoke all on function tdk_private.kh_danh_gia(tdk_private.kh_nam) from public, anon, authenticated;
revoke all on function private.ctkg_xem(jsonb), private.ctkg_luu(jsonb), tdk_private.kh_nop(jsonb) from public, anon, authenticated;
grant execute on function private.ctkg_xem(jsonb), private.ctkg_luu(jsonb) to authenticated;
grant execute on function tdk_private.kh_nop(jsonb) to anon, authenticated;
