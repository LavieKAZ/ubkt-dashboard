-- Kho lưu trữ trên Cloudflare R2.
-- 1. Cổng minh chứng hỏi quyền theo đúng quy tắc của kho task-evidence.
-- 2. Nhật ký thao tác cũ được xuất theo tháng sang R2; chỉ xóa khi số dòng và mã md5 khớp.

create or replace function public.can_access_task_evidence(p_task_id text)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce((select private.is_admin()), false)
    or exists (
      select 1
      from public.ubkt_tasks task
      where task.id = p_task_id
        and (select private.is_approved_unit())
        and (
          private.normalize_unit_name(task.data ->> 'unit') = (select private.current_unit())
          or private.is_task_partner(task.data)
        )
    );
$$;

create or replace function public.ktgs_la_quan_tri()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce((select private.is_admin()), false);
$$;

revoke all on function public.can_access_task_evidence(text) from public, anon;
revoke all on function public.ktgs_la_quan_tri() from public, anon;
grant execute on function public.can_access_task_evidence(text) to authenticated;
grant execute on function public.ktgs_la_quan_tri() to authenticated;

create table if not exists public.ktgs_luu_tru_nhat_ky (
  thang text primary key check (thang ~ '^[0-9]{4}-[0-9]{2}$'),
  tu timestamptz not null,
  den timestamptz not null,
  so_dong integer not null check (so_dong >= 0),
  so_byte bigint not null check (so_byte >= 0),
  md5 text not null,
  r2_key text not null,
  created_at timestamptz not null default now()
);

alter table public.ktgs_luu_tru_nhat_ky enable row level security;
revoke all on public.ktgs_luu_tru_nhat_ky from anon, authenticated;
grant select on public.ktgs_luu_tru_nhat_ky to authenticated;
grant select, insert, update on public.ktgs_luu_tru_nhat_ky to service_role;

drop policy if exists ktgs_luu_tru_nhat_ky_admin_read on public.ktgs_luu_tru_nhat_ky;
create policy ktgs_luu_tru_nhat_ky_admin_read
on public.ktgs_luu_tru_nhat_ky
for select
to authenticated
using ((select private.is_admin()));

create or replace function private.nhat_ky_thang_bytes(p_thang text)
returns bytea
language sql
stable
security definer
set search_path = ''
as $$
  with khoang as (
    select make_timestamptz(split_part(p_thang,'-',1)::int, split_part(p_thang,'-',2)::int, 1, 0, 0, 0, 'Asia/Ho_Chi_Minh') as tu
  )
  select convert_to(coalesce(string_agg(
    jsonb_build_object('id', l.id, 'data', l.data, 'created_at', l.created_at, 'updated_at', l.updated_at)::text,
    E'\n' order by l.created_at, l.id
  ) || E'\n', ''), 'UTF8')
  from public.ubkt_audit_logs l, khoang k
  where l.created_at >= k.tu and l.created_at < k.tu + interval '1 month';
$$;

revoke all on function private.nhat_ky_thang_bytes(text) from public, anon, authenticated;

-- Các tháng đã đủ hạn chuyển: toàn bộ tháng nằm trước mốc p_giu_thang tháng gần nhất (giờ Việt Nam).
create or replace function public.nhat_ky_cac_thang_can_luu(p_giu_thang integer default 6)
returns table(thang text, so_dong bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select to_char(date_trunc('month', l.created_at at time zone 'Asia/Ho_Chi_Minh'), 'YYYY-MM') as thang, count(*) as so_dong
  from public.ubkt_audit_logs l
  where l.created_at < (date_trunc('month', now() at time zone 'Asia/Ho_Chi_Minh') - make_interval(months => greatest(p_giu_thang, 3))) at time zone 'Asia/Ho_Chi_Minh'
  group by 1
  order by 1;
$$;

create or replace function public.nhat_ky_xuat_thang(p_thang text)
returns bytea
language plpgsql
stable
security invoker
set search_path = ''
as $$
begin
  if p_thang !~ '^[0-9]{4}-[0-9]{2}$' then raise exception 'Tháng không hợp lệ'; end if;
  return private.nhat_ky_thang_bytes(p_thang);
end;
$$;

create or replace function public.nhat_ky_thong_ke_thang(p_thang text)
returns table(so_dong integer, so_byte bigint, md5 text)
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  v_bytes bytea;
  v_tu timestamptz;
begin
  if p_thang !~ '^[0-9]{4}-[0-9]{2}$' then raise exception 'Tháng không hợp lệ'; end if;
  v_tu := make_timestamptz(split_part(p_thang,'-',1)::int, split_part(p_thang,'-',2)::int, 1, 0, 0, 0, 'Asia/Ho_Chi_Minh');
  v_bytes := private.nhat_ky_thang_bytes(p_thang);
  return query
    select (select count(*)::integer from public.ubkt_audit_logs l where l.created_at >= v_tu and l.created_at < v_tu + interval '1 month'),
           length(v_bytes)::bigint,
           pg_catalog.md5(v_bytes);
end;
$$;

-- Chỉ xóa khi nội dung trong cơ sở dữ liệu vẫn đúng bằng bản đã ghi vào R2.
create or replace function public.nhat_ky_xoa_thang_da_luu(p_thang text, p_so_dong integer, p_md5 text, p_r2_key text)
returns integer
language plpgsql
volatile
security invoker
set search_path = ''
as $$
declare
  v_tu timestamptz;
  v_bytes bytea;
  v_count integer;
  v_deleted integer;
begin
  if p_thang !~ '^[0-9]{4}-[0-9]{2}$' then raise exception 'Tháng không hợp lệ'; end if;
  v_tu := make_timestamptz(split_part(p_thang,'-',1)::int, split_part(p_thang,'-',2)::int, 1, 0, 0, 0, 'Asia/Ho_Chi_Minh');
  if v_tu >= (date_trunc('month', now() at time zone 'Asia/Ho_Chi_Minh') - interval '3 months') at time zone 'Asia/Ho_Chi_Minh' then
    raise exception 'Không xóa nhật ký của 3 tháng gần nhất';
  end if;
  v_bytes := private.nhat_ky_thang_bytes(p_thang);
  select count(*)::integer into v_count from public.ubkt_audit_logs l where l.created_at >= v_tu and l.created_at < v_tu + interval '1 month';
  if v_count <> p_so_dong or pg_catalog.md5(v_bytes) <> p_md5 then
    raise exception 'Nội dung nhật ký tháng % không khớp bản lưu trữ', p_thang;
  end if;
  delete from public.ubkt_audit_logs l where l.created_at >= v_tu and l.created_at < v_tu + interval '1 month';
  get diagnostics v_deleted = row_count;
  if v_deleted <> v_count then
    raise exception 'Nội dung nhật ký tháng % thay đổi trong lúc xóa', p_thang;
  end if;
  insert into public.ktgs_luu_tru_nhat_ky(thang, tu, den, so_dong, so_byte, md5, r2_key)
  values (p_thang, v_tu, v_tu + interval '1 month', v_deleted, length(v_bytes), p_md5, p_r2_key)
  on conflict (thang) do update
    set so_dong = public.ktgs_luu_tru_nhat_ky.so_dong + excluded.so_dong,
        so_byte = excluded.so_byte, md5 = excluded.md5, r2_key = excluded.r2_key, created_at = now();
  return v_deleted;
end;
$$;

revoke all on function public.nhat_ky_cac_thang_can_luu(integer) from public, anon, authenticated;
revoke all on function public.nhat_ky_xuat_thang(text) from public, anon, authenticated;
revoke all on function public.nhat_ky_thong_ke_thang(text) from public, anon, authenticated;
revoke all on function public.nhat_ky_xoa_thang_da_luu(text, integer, text, text) from public, anon, authenticated;
grant execute on function public.nhat_ky_cac_thang_can_luu(integer) to service_role;
grant execute on function public.nhat_ky_xuat_thang(text) to service_role;
grant execute on function public.nhat_ky_thong_ke_thang(text) to service_role;
grant execute on function public.nhat_ky_xoa_thang_da_luu(text, integer, text, text) to service_role;
grant execute on function private.nhat_ky_thang_bytes(text) to service_role;
grant usage on schema private to service_role;
