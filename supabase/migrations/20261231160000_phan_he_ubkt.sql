-- Phân hệ riêng của Cơ quan Ủy ban Kiểm tra:
--  (1) Theo dõi thông tin phản ánh theo quy định của Ban Thường vụ Thành ủy (Tổ công tác 1374):
--      tiếp nhận -> giao đơn vị xác minh -> kết quả xử lý -> báo cáo Tổ công tác.
--  (2) Giám sát việc thực hiện kết luận thanh tra theo từng kiến nghị.
-- Chỉ tài khoản đã duyệt có vai trò Ủy ban Kiểm tra (ubkt) hoặc Quản trị hệ thống (admin) được xem và cập nhật.
-- Không có quyền xóa; không lưu thông tin người cung cấp thông tin phản ánh.

create or replace function private.is_ubkt_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_profiles p
    where p.id = (select auth.uid())
      and p.role in ('ubkt', 'admin')
      and p.approval_status = 'approved'
      and p.is_active is true
  );
$$;
revoke all on function private.is_ubkt_member() from public, anon;
grant execute on function private.is_ubkt_member() to authenticated;

create table if not exists public.gs_phan_anh (
  id uuid primary key default gen_random_uuid(),
  so_thu_tu text not null check (length(btrim(so_thu_tu)) > 0),
  ngay_tiep_nhan date not null,
  nguon text not null check (nguon in ('cu_tri','co_quan_dan_cu','bao_chi','don_thu','truc_tiep','cap_tren_chuyen','khac')),
  nguon_chi_tiet text,
  tieu_de text,
  noi_dung text not null check (length(btrim(noi_dung)) > 0),
  doi_tuong text,
  linh_vuc text,
  huong_xu_ly text,
  don_vi_xac_minh text,
  han_xu_ly date,
  tinh_trang text not null default 'tiep_nhan'
    check (tinh_trang in ('tiep_nhan','dang_xac_minh','da_co_ket_qua','da_bao_cao','luu_theo_doi')),
  ket_luan text check (ket_luan in ('dung','dung_mot_phan','khong_dung')),
  ket_qua text,
  hinh_thuc_xu_ly text,
  van_ban_ket_qua text,
  legacy_id text unique,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_by uuid,
  updated_at timestamptz not null default now()
);
create unique index if not exists gs_phan_anh_so_idx on public.gs_phan_anh(lower(btrim(so_thu_tu)), extract(year from ngay_tiep_nhan));
create index if not exists gs_phan_anh_ngay_idx on public.gs_phan_anh(ngay_tiep_nhan desc);

create table if not exists public.gs_tt_ket_luan (
  id uuid primary key default gen_random_uuid(),
  so_hieu text not null check (length(btrim(so_hieu)) > 0),
  ngay date,
  co_quan_ban_hanh text,
  don_vi_duoc_thanh_tra text,
  trich_yeu text not null check (length(btrim(trich_yeu)) > 0),
  han_thuc_hien date,
  dang_theo_doi boolean not null default true,
  legacy_id text unique,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_by uuid,
  updated_at timestamptz not null default now()
);
create unique index if not exists gs_tt_ket_luan_so_idx on public.gs_tt_ket_luan(lower(btrim(so_hieu)), coalesce(ngay, '1900-01-01'::date));

create table if not exists public.gs_tt_kien_nghi (
  id uuid primary key default gen_random_uuid(),
  ket_luan_id uuid not null references public.gs_tt_ket_luan(id) on delete restrict,
  thu_tu integer not null default 0,
  noi_dung text not null check (length(btrim(noi_dung)) > 0),
  nhom text not null default 'khac' check (nhom in ('kinh_te','hanh_chinh','trach_nhiem','co_che','chuyen_co_quan','khac')),
  so_tien_kien_nghi numeric check (so_tien_kien_nghi is null or so_tien_kien_nghi >= 0),
  so_tien_da_thu numeric check (so_tien_da_thu is null or so_tien_da_thu >= 0),
  don_vi_thuc_hien text,
  han date,
  tinh_trang text not null default 'chua_thuc_hien'
    check (tinh_trang in ('chua_thuc_hien','dang_thuc_hien','hoan_thanh','khong_thuc_hien_duoc')),
  ket_qua text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_by uuid,
  updated_at timestamptz not null default now()
);
create index if not exists gs_tt_kien_nghi_kl_idx on public.gs_tt_kien_nghi(ket_luan_id, thu_tu);

-- Nhật ký tiến độ dùng chung: chỉ thêm, không sửa, không xóa.
create table if not exists public.gs_nhat_ky (
  id uuid primary key default gen_random_uuid(),
  doi_tuong text not null check (doi_tuong in ('phan_anh','kien_nghi','ket_luan')),
  doi_tuong_id uuid not null,
  tinh_trang text,
  noi_dung text not null check (length(btrim(noi_dung)) > 0),
  author_id uuid default auth.uid(),
  author_label text,
  created_at timestamptz not null default now()
);
create index if not exists gs_nhat_ky_dt_idx on public.gs_nhat_ky(doi_tuong, doi_tuong_id, created_at desc);

create or replace function private.gs_touch()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at := now();
  new.updated_by := (select auth.uid());
  new.created_at := old.created_at;
  new.created_by := old.created_by;
  return new;
end;
$$;
revoke all on function private.gs_touch() from public, anon, authenticated;

drop trigger if exists gs_phan_anh_touch on public.gs_phan_anh;
create trigger gs_phan_anh_touch before update on public.gs_phan_anh for each row execute function private.gs_touch();
drop trigger if exists gs_tt_ket_luan_touch on public.gs_tt_ket_luan;
create trigger gs_tt_ket_luan_touch before update on public.gs_tt_ket_luan for each row execute function private.gs_touch();
drop trigger if exists gs_tt_kien_nghi_touch on public.gs_tt_kien_nghi;
create trigger gs_tt_kien_nghi_touch before update on public.gs_tt_kien_nghi for each row execute function private.gs_touch();

alter table public.gs_phan_anh enable row level security;
alter table public.gs_tt_ket_luan enable row level security;
alter table public.gs_tt_kien_nghi enable row level security;
alter table public.gs_nhat_ky enable row level security;
revoke all on public.gs_phan_anh, public.gs_tt_ket_luan, public.gs_tt_kien_nghi, public.gs_nhat_ky from public, anon, authenticated;
grant select, insert, update on public.gs_phan_anh, public.gs_tt_ket_luan, public.gs_tt_kien_nghi to authenticated;
grant select, insert on public.gs_nhat_ky to authenticated;

drop policy if exists gs_phan_anh_read on public.gs_phan_anh;
create policy gs_phan_anh_read on public.gs_phan_anh for select to authenticated using ((select private.is_ubkt_member()));
drop policy if exists gs_phan_anh_insert on public.gs_phan_anh;
create policy gs_phan_anh_insert on public.gs_phan_anh for insert to authenticated with check ((select private.is_ubkt_member()));
drop policy if exists gs_phan_anh_update on public.gs_phan_anh;
create policy gs_phan_anh_update on public.gs_phan_anh for update to authenticated
  using ((select private.is_ubkt_member())) with check ((select private.is_ubkt_member()));

drop policy if exists gs_tt_ket_luan_read on public.gs_tt_ket_luan;
create policy gs_tt_ket_luan_read on public.gs_tt_ket_luan for select to authenticated using ((select private.is_ubkt_member()));
drop policy if exists gs_tt_ket_luan_insert on public.gs_tt_ket_luan;
create policy gs_tt_ket_luan_insert on public.gs_tt_ket_luan for insert to authenticated with check ((select private.is_ubkt_member()));
drop policy if exists gs_tt_ket_luan_update on public.gs_tt_ket_luan;
create policy gs_tt_ket_luan_update on public.gs_tt_ket_luan for update to authenticated
  using ((select private.is_ubkt_member())) with check ((select private.is_ubkt_member()));

drop policy if exists gs_tt_kien_nghi_read on public.gs_tt_kien_nghi;
create policy gs_tt_kien_nghi_read on public.gs_tt_kien_nghi for select to authenticated using ((select private.is_ubkt_member()));
drop policy if exists gs_tt_kien_nghi_insert on public.gs_tt_kien_nghi;
create policy gs_tt_kien_nghi_insert on public.gs_tt_kien_nghi for insert to authenticated with check ((select private.is_ubkt_member()));
drop policy if exists gs_tt_kien_nghi_update on public.gs_tt_kien_nghi;
create policy gs_tt_kien_nghi_update on public.gs_tt_kien_nghi for update to authenticated
  using ((select private.is_ubkt_member())) with check ((select private.is_ubkt_member()));

drop policy if exists gs_nhat_ky_read on public.gs_nhat_ky;
create policy gs_nhat_ky_read on public.gs_nhat_ky for select to authenticated using ((select private.is_ubkt_member()));
drop policy if exists gs_nhat_ky_insert on public.gs_nhat_ky;
create policy gs_nhat_ky_insert on public.gs_nhat_ky for insert to authenticated
  with check ((select private.is_ubkt_member()) and author_id = (select auth.uid()));
