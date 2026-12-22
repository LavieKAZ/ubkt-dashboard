-- Đợt 1. Chỉ các hàm bên dưới truy cập dữ liệu kế hoạch.
alter table public.tdk_units add column if not exists hieu_luc boolean not null default true;
-- Đảng bộ Bệnh viện đa khoa Nguyễn Thị Thập (và các chi bộ của đảng bộ) đã chuyển đi;
-- Chi bộ phòng Văn hóa - Xã hội đã đổi thành Chi bộ phòng Văn hóa - Khoa học (CB008B). Giữ dòng, chỉ thôi hiệu lực.
update public.tdk_units set hieu_luc=false where (id in ('TT011','CB008') or cap_tren='TT011') and hieu_luc;

create table if not exists tdk_private.kh_han (
  nam int not null, bieu text not null check (bieu in ('A','B')), han date,
  primary key(nam,bieu)
);
create table if not exists tdk_private.kh_lich_su (
  id bigint generated always as identity primary key, luc timestamptz default now(),
  tac_gia uuid default auth.uid(), doi_tuong text not null, nam int not null,
  truoc jsonb, sau jsonb not null, ly_do text not null
);
create table if not exists tdk_private.kh_phan_cong (
  don_vi text references public.tdk_units(id), can_bo uuid references auth.users(id),
  primary key(don_vi,can_bo)
);
create table if not exists tdk_private.kh_nam (
  id uuid primary key default gen_random_uuid(), don_vi text not null references public.tdk_units(id),
  nam int not null, chi_uy boolean, dang_vien int not null check (dang_vien>=0), to_dang boolean not null,
  trang_thai text not null check (trang_thai in ('chua','du_thao','ban_hanh')),
  so text, ngay date, trich_yeu text, phien_ban int not null default 1,
  unique(don_vi,nam)
);
create table if not exists tdk_private.kh_dong (
  ke_hoach uuid references tdk_private.kh_nam(id), phien_ban int, stt int,
  loai text not null check(loai in ('kt','tx','cd')), noi_dung text, doi_tuong text,
  thoi_gian text, phuong_phap text, phan_cong text,
  primary key(ke_hoach,phien_ban,stt)
);
create table if not exists tdk_private.muc_dia_ban (
  id uuid primary key default gen_random_uuid(), don_vi text not null references public.tdk_units(id),
  nhom text not null, so text not null, ngay date not null, trich_yeu text not null,
  nguon text not null, ma_nguon text not null, do_mat text, ma_tep text, ten_goc text, ten_luu text, tai_luc timestamptz,
  unique(nguon,ma_nguon),
  check (do_mat is not distinct from 'khong_mat' or (ma_tep is null and ten_goc is null and ten_luu is null and tai_luc is null))
);
do $$
declare t text;
begin
  foreach t in array array['kh_han','kh_lich_su','kh_phan_cong','kh_nam','kh_dong','muc_dia_ban'] loop
    execute format('alter table tdk_private.%I enable row level security',t);
    execute format('revoke all on tdk_private.%I from public,anon,authenticated',t);
  end loop;
end $$;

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
  insert into tdk_private.kh_dong
    select moi.id,moi.phien_ban,i,d->>'loai',d->>'noi_dung',d->>'doi_tuong',d->>'thoi_gian',d->>'phuong_phap',d->>'phan_cong'
    from jsonb_array_elements(ds) with ordinality as x(d,i);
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

create or replace function tdk_private.kh_admin() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.user_profiles where id=auth.uid() and role='admin' and is_active and approval_status='approved')
$$;

create or replace function tdk_private.kh_dat_han(p jsonb) returns text
language plpgsql security definer set search_path='' as $$
declare
  b text:=p->>'bieu'; n int:=(p->>'nam')::int; ly text:=btrim(p->>'ly_do'); cu date;
  moi date:=nullif(p->>'han','')::date;
begin
  if not tdk_private.kh_admin() then raise insufficient_privilege; end if;
  if coalesce(ly,'')='' or n not between 2027 and 2100 then return 'thieu'; end if;
  insert into tdk_private.kh_han(nam,bieu) values(n,b) on conflict do nothing;
  select han into cu from tdk_private.kh_han where nam=n and bieu=b for update;
  if cu is distinct from nullif(p->>'cu','')::date then return 'doi'; end if;
  update tdk_private.kh_han set han=moi where nam=n and bieu=b;
  insert into tdk_private.kh_lich_su(doi_tuong,nam,truoc,sau,ly_do)
    values('han_'||b,n,to_jsonb(cu),jsonb_build_object('han',moi),ly);
  return 'ok';
end $$;

create or replace function tdk_private.kh_danh_gia(k tdk_private.kh_nam) returns text
language sql stable security definer set search_path='' as $$
  select case
    when k.trang_thai is distinct from 'ban_hanh' then 'Chưa xét'
    when count(*)=0 then 'Thiếu nội dung'
    when bool_or(coalesce(btrim(noi_dung),'')='') then 'Thiếu nội dung'
    when bool_or(coalesce(btrim(doi_tuong),'')='') then 'Thiếu đối tượng'
    when bool_or(coalesce(btrim(thoi_gian),'')='') then 'Thiếu mốc thời gian'
    when bool_or(coalesce(btrim(phuong_phap),'')='') then 'Thiếu phương pháp'
    when bool_or(coalesce(btrim(phan_cong),'')='') then 'Thiếu phân công'
    when k.chi_uy is null then 'Đạt'
    when k.chi_uy or k.dang_vien>30 then case when bool_or(loai='cd') then 'Đạt' else 'Thiếu giám sát chuyên đề' end
    when bool_or(loai='tx') then 'Đạt' else 'Thiếu giám sát thường xuyên' end
  from tdk_private.kh_dong where ke_hoach=k.id and phien_ban=k.phien_ban
$$;

create or replace function tdk_private.kh_tinh_han(ngay date,han date,hom_nay date) returns text
language sql immutable security invoker set search_path='' as $$
 select case when han is null then 'Chưa đặt hạn' when ngay>han then 'Ban hành muộn'
   when ngay is not null then 'Đúng hạn' when hom_nay>han then 'Quá hạn' else 'Trong hạn' end
$$;

create or replace function tdk_private.kh_xem(p jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare n int:=(p->>'nam')::int;
begin
  if not tdk_private.is_ubkt() then raise insufficient_privilege; end if;
  return jsonb_build_object('admin',tdk_private.kh_admin(),
    'han',(select jsonb_object_agg(bieu,han) from tdk_private.kh_han where nam=n),
    'lich_su',(select jsonb_agg(jsonb_build_object('bieu',right(doi_tuong,1),'cu',truoc,'han',sau->>'han','ly_do',ly_do) order by id desc)
      from tdk_private.kh_lich_su where nam=n and doi_tuong in ('han_A','han_B')),
    'rows',(select jsonb_agg(jsonb_build_object('id',u.id,'ten',u.ten,'trang_thai',coalesce(k.trang_thai,'trong'),
      'dieu_kien',tdk_private.kh_danh_gia(k),'han',tdk_private.kh_tinh_han(k.ngay,h.han,(now() at time zone 'Asia/Ho_Chi_Minh')::date),
      'can_bo',(select jsonb_agg(jsonb_build_object('id',a.id,'ten',a.full_name)) from tdk_private.kh_phan_cong f
        join public.user_profiles a on a.id=f.can_bo where f.don_vi=u.id and a.is_active and a.approval_status='approved'),
      'ho_so',(select jsonb_build_object('so',m.so,'ngay',m.ngay,'trich_yeu',m.trich_yeu,'nhom',m.nhom,'do_mat',m.do_mat)
        from tdk_private.muc_dia_ban m where m.nguon='kh_nam' and m.ma_nguon=k.id::text and m.don_vi=u.id))
      order by u.stt) from public.tdk_units u left join tdk_private.kh_nam k on k.don_vi=u.id and k.nam=n
      left join tdk_private.kh_han h on h.nam=n and h.bieu=u.bieu
      where u.hieu_luc and u.cap_tren is null and u.bieu in ('A','B')));
end $$;

create or replace function public.tdk_kh_nop(p jsonb) returns text
language sql security invoker set search_path='' as $$ select tdk_private.kh_nop(p) $$;
revoke all on function public.tdk_kh_nop(jsonb),tdk_private.kh_nop(jsonb) from public,anon,authenticated;
grant execute on function public.tdk_kh_nop(jsonb),tdk_private.kh_nop(jsonb) to anon, authenticated;

create or replace function public.tdk_kh_xem(p jsonb) returns jsonb
language sql security invoker set search_path='' as $$ select tdk_private.kh_xem(p) $$;
revoke all on function public.tdk_kh_xem(jsonb),tdk_private.kh_xem(jsonb) from public,anon,authenticated;
grant execute on function public.tdk_kh_xem(jsonb),tdk_private.kh_xem(jsonb) to authenticated;

create or replace function public.tdk_kh_dat_han(p jsonb) returns text
language sql security invoker set search_path='' as $$ select tdk_private.kh_dat_han(p) $$;
revoke all on function public.tdk_kh_dat_han(jsonb),tdk_private.kh_dat_han(jsonb) from public,anon,authenticated;
grant execute on function public.tdk_kh_dat_han(jsonb),tdk_private.kh_dat_han(jsonb) to authenticated;
revoke all on function tdk_private.kh_danh_gia(tdk_private.kh_nam),tdk_private.kh_tinh_han(date,date,date),tdk_private.kh_admin() from public,anon,authenticated;
create or replace function public.tdk_nop_cong_khai(p jsonb) returns text
language plpgsql security invoker set search_path='' as $$
begin
  return tdk_private.nop_cong_khai(p);
exception when others then
  -- Câu nghiệp vụ do hàm nộp tự nêu (mã P0001) giữ nguyên để đơn vị biết cần sửa gì.
  if sqlstate='P0001' then
    raise exception '%',sqlerrm;
  end if;
  raise log 'tdk_nop_cong_khai %',sqlstate;
  raise exception 'Chưa nộp được báo cáo. Đề nghị thử lại sau.';
end $$;
create or replace function public.tdk_nop_thang(p jsonb) returns text
language plpgsql security invoker set search_path='' as $$
begin
  return tdk_private.nop_thang(p);
exception when others then
  -- Câu nghiệp vụ do hàm nộp tự nêu (mã P0001) giữ nguyên để đơn vị biết cần sửa gì.
  if sqlstate='P0001' then
    raise exception '%',sqlerrm;
  end if;
  raise log 'tdk_nop_thang %',sqlstate;
  raise exception 'Chưa nộp được báo cáo. Đề nghị thử lại sau.';
end $$;
