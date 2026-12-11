-- Theo dõi thực hiện văn bản lãnh đạo, chỉ đạo theo phân tầng và đánh giá theo kỳ hội nghị Ban Chấp hành.
-- Hệ thống văn bản: Trung ương -> Thành ủy -> Đảng ủy phường (mỗi văn bản ghi văn bản cấp trên mà nó triển khai).
-- Nhiệm vụ, chỉ tiêu giao đơn vị chủ trì/phối hợp; đơn vị cập nhật khi có kết quả, gửi báo cáo kết quả kỳ kèm tự đánh giá;
-- VPĐU, UBKT thẩm định theo kỳ hội nghị (Hoàn thành / Đúng tiến độ / Chậm tiến độ / Chưa thực hiện) rồi kết thúc kỳ đánh giá.
-- Toàn bộ quy tắc nằm trong cơ sở dữ liệu để sau này chuyển kho tệp sang Cloudflare không phải viết lại.

create table if not exists public.ld_van_ban (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.ld_van_ban(id) on delete restrict,
  cap text not null check (cap in ('trung_uong','thanh_uy','dang_uy_phuong')),
  loai text not null check (loai in ('nghi_quyet','ket_luan','chi_thi','quy_dinh','quyet_dinh','chuong_trinh_hanh_dong',
    'ke_hoach','nghi_quyet_nam','nghi_quyet_chuyen_de','chuong_trinh_cong_tac','huong_dan','van_ban_khac')),
  so_hieu text not null check (length(btrim(so_hieu)) > 0),
  ngay date,
  co_quan text,
  trich_yeu text not null check (length(btrim(trich_yeu)) > 0),
  ten_ngan text,
  nhom text,
  nam integer check (nam between 2000 and 2100),
  -- Văn bản cấp trên cần Đảng ủy phường cụ thể hóa: một đơn vị chủ trì xây dựng, có hạn.
  don_vi_xay_dung text,
  han_xay_dung date,
  minh_chung_path text,
  minh_chung_ten text,
  thu_tu integer not null default 0,
  dang_theo_doi boolean not null default true,
  bao_cao_boi uuid,
  bao_cao_luc timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid,
  check (parent_id is distinct from id)
);
create index if not exists ld_van_ban_parent_idx on public.ld_van_ban(parent_id, thu_tu);
create unique index if not exists ld_van_ban_so_hieu_idx on public.ld_van_ban(lower(btrim(so_hieu)), coalesce(ngay, '1900-01-01'::date));

create table if not exists public.ld_nhiem_vu (
  id text primary key check (id ~ '^[A-Za-z0-9._-]{1,40}$'),
  van_ban_id uuid not null references public.ld_van_ban(id) on delete restrict,
  loai text not null default 'nhiem_vu' check (loai in ('nhiem_vu','chi_tieu')),
  noi_dung text not null check (length(btrim(noi_dung)) > 0),
  muc_tieu numeric,
  don_vi_tinh text,
  han date,
  don_vi_chu_tri text,
  don_vi_phoi_hop text[] not null default '{}',
  thu_tu integer not null default 0,
  dang_theo_doi boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid,
  check (loai = 'nhiem_vu' or muc_tieu is not null)
);
create index if not exists ld_nhiem_vu_van_ban_idx on public.ld_nhiem_vu(van_ban_id, thu_tu);

-- Kỳ đánh giá theo ngày hội nghị Ban Chấp hành thực tế; chỉ một kỳ đang mở.
create table if not exists public.ld_ky_danh_gia (
  id uuid primary key default gen_random_uuid(),
  ten text not null check (length(btrim(ten)) > 0),
  tu_ngay date not null,
  den_ngay date not null,
  han_bao_cao date not null,
  ngay_hoi_nghi date,
  trang_thai text not null default 'mo' check (trang_thai in ('mo','tham_dinh','da_chot')),
  chot_boi uuid,
  chot_luc timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid,
  check (tu_ngay <= den_ngay)
);
create unique index if not exists ld_ky_mot_ky_mo on public.ld_ky_danh_gia((true)) where trang_thai = 'mo';

create table if not exists public.ld_bao_cao (
  id uuid primary key default gen_random_uuid(),
  nhiem_vu_id text not null references public.ld_nhiem_vu(id) on update cascade on delete restrict,
  ky_id uuid references public.ld_ky_danh_gia(id),
  don_vi text,
  vai_tro text check (vai_tro in ('chu_tri','phoi_hop')),
  tu_danh_gia text not null check (tu_danh_gia in ('hoan_thanh','dung_tien_do','cham','chua_thuc_hien')),
  ket_qua text not null check (length(btrim(ket_qua)) > 0),
  so_lieu numeric,
  van_ban text,
  minh_chung_path text,
  minh_chung_ten text,
  chot boolean not null default false,
  nguon text not null default 'he_thong' check (nguon in ('he_thong','google_sheets')),
  author_id uuid,
  author_name text,
  danh_gia text check (danh_gia in ('tra_lai','da_xem')),
  danh_gia_ghi_chu text,
  danh_gia_boi uuid,
  danh_gia_luc timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists ld_bao_cao_nv_idx on public.ld_bao_cao(nhiem_vu_id, created_at desc);
create index if not exists ld_bao_cao_ky_idx on public.ld_bao_cao(ky_id);

create table if not exists public.ld_tham_dinh (
  ky_id uuid not null references public.ld_ky_danh_gia(id),
  nhiem_vu_id text not null references public.ld_nhiem_vu(id) on update cascade on delete restrict,
  muc text not null check (muc in ('hoan_thanh','dung_tien_do','cham','chua_thuc_hien')),
  nhan_xet text,
  don_vi text,
  tham_dinh_boi uuid,
  tham_dinh_luc timestamptz not null default now(),
  primary key (ky_id, nhiem_vu_id)
);

alter table public.ld_van_ban enable row level security;
alter table public.ld_nhiem_vu enable row level security;
alter table public.ld_ky_danh_gia enable row level security;
alter table public.ld_bao_cao enable row level security;
alter table public.ld_tham_dinh enable row level security;
revoke all on public.ld_van_ban, public.ld_nhiem_vu, public.ld_ky_danh_gia, public.ld_bao_cao, public.ld_tham_dinh from anon, authenticated;
grant select, insert, update on public.ld_van_ban, public.ld_nhiem_vu, public.ld_ky_danh_gia to authenticated;
grant select on public.ld_bao_cao, public.ld_tham_dinh to authenticated;

-- ---------- Quyền ----------
create or replace function private.ld_unit_role(p_nhiem_vu_id text)
returns text language sql stable security definer set search_path = '' as $$
  select case
    when not (select private.is_approved_unit()) then null
    when n.don_vi_chu_tri = (select private.current_unit()) then 'chu_tri'
    when (select private.current_unit()) = any(n.don_vi_phoi_hop) then 'phoi_hop'
  end
  from public.ld_nhiem_vu n join public.ld_van_ban v on v.id = n.van_ban_id
  where n.id = p_nhiem_vu_id and n.dang_theo_doi and v.dang_theo_doi;
$$;

-- Thư mục tệp: <mã nhiệm vụ>/... cho kết quả; vb-<mã văn bản>/... cho văn bản triển khai do đơn vị ban hành.
create or replace function public.can_access_ld_evidence(p_folder text)
returns boolean language sql stable security invoker set search_path = '' as $$
  select coalesce((select private.is_admin()), false)
    or (p_folder like 'vb-%' and exists (
          select 1 from public.ld_van_ban v
          where 'vb-' || v.id::text = p_folder and (select private.is_approved_unit())
            and (v.don_vi_xay_dung = (select private.current_unit())
                 or exists (select 1 from public.ld_van_ban p where p.id = v.parent_id and p.don_vi_xay_dung = (select private.current_unit())))))
    or (p_folder not like 'vb-%' and private.ld_unit_role(p_folder) is not null);
$$;

revoke all on function private.ld_unit_role(text) from public, anon;
grant execute on function private.ld_unit_role(text) to authenticated;
revoke all on function public.can_access_ld_evidence(text) from public, anon;
grant execute on function public.can_access_ld_evidence(text) to authenticated;

drop policy if exists ld_van_ban_read on public.ld_van_ban;
create policy ld_van_ban_read on public.ld_van_ban for select to authenticated
using ((select private.is_admin()) or (dang_theo_doi and (select private.is_approved_unit())));
drop policy if exists ld_van_ban_admin_insert on public.ld_van_ban;
create policy ld_van_ban_admin_insert on public.ld_van_ban for insert to authenticated with check ((select private.is_admin()));
drop policy if exists ld_van_ban_admin_update on public.ld_van_ban;
create policy ld_van_ban_admin_update on public.ld_van_ban for update to authenticated
using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy if exists ld_nhiem_vu_read on public.ld_nhiem_vu;
create policy ld_nhiem_vu_read on public.ld_nhiem_vu for select to authenticated
using ((select private.is_admin()) or private.ld_unit_role(id) is not null);
drop policy if exists ld_nhiem_vu_admin_insert on public.ld_nhiem_vu;
create policy ld_nhiem_vu_admin_insert on public.ld_nhiem_vu for insert to authenticated with check ((select private.is_admin()));
drop policy if exists ld_nhiem_vu_admin_update on public.ld_nhiem_vu;
create policy ld_nhiem_vu_admin_update on public.ld_nhiem_vu for update to authenticated
using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy if exists ld_ky_read on public.ld_ky_danh_gia;
create policy ld_ky_read on public.ld_ky_danh_gia for select to authenticated
using ((select private.is_admin()) or (select private.is_approved_unit()));
drop policy if exists ld_ky_admin_insert on public.ld_ky_danh_gia;
create policy ld_ky_admin_insert on public.ld_ky_danh_gia for insert to authenticated with check ((select private.is_admin()));
drop policy if exists ld_ky_admin_update on public.ld_ky_danh_gia;
create policy ld_ky_admin_update on public.ld_ky_danh_gia for update to authenticated
using ((select private.is_admin()) and trang_thai <> 'da_chot') with check ((select private.is_admin()));

drop policy if exists ld_bao_cao_read on public.ld_bao_cao;
create policy ld_bao_cao_read on public.ld_bao_cao for select to authenticated
using ((select private.is_admin()) or private.ld_unit_role(nhiem_vu_id) is not null);

drop policy if exists ld_tham_dinh_read on public.ld_tham_dinh;
create policy ld_tham_dinh_read on public.ld_tham_dinh for select to authenticated
using ((select private.is_admin())
       or (private.ld_unit_role(nhiem_vu_id) is not null
           and exists (select 1 from public.ld_ky_danh_gia k where k.id = ky_id and k.trang_thai = 'da_chot')));

-- ---------- Ràng buộc dữ liệu ----------
create or replace function private.ld_touch()
returns trigger language plpgsql set search_path = '' as $$
declare v_cur uuid; v_depth integer := 0;
begin
  new.updated_at := now();
  new.updated_by := (select auth.uid());
  if tg_table_name = 'ld_van_ban' then
    new.don_vi_xay_dung := nullif(private.normalize_unit_name(new.don_vi_xay_dung), '');
    v_cur := new.parent_id;
    while v_cur is not null loop
      if v_cur = new.id then raise exception 'Văn bản cấp trên không hợp lệ (tạo vòng lặp).'; end if;
      v_depth := v_depth + 1;
      if v_depth > 12 then raise exception 'Hệ thống văn bản quá nhiều tầng.'; end if;
      select parent_id into v_cur from public.ld_van_ban where id = v_cur;
    end loop;
  elsif tg_table_name = 'ld_nhiem_vu' then
    new.don_vi_chu_tri := nullif(private.normalize_unit_name(new.don_vi_chu_tri), '');
    new.don_vi_phoi_hop := coalesce((
      select array_agg(distinct u order by u)
      from unnest(new.don_vi_phoi_hop) raw, lateral (select private.normalize_unit_name(raw) u) n
      where u is not null and u is distinct from new.don_vi_chu_tri), '{}');
  elsif tg_table_name = 'ld_ky_danh_gia' then
    if tg_op = 'UPDATE' and old.trang_thai = 'da_chot' then raise exception 'Kỳ đánh giá đã kết thúc, không sửa được.'; end if;
    if new.trang_thai = 'da_chot' and (tg_op = 'INSERT' or old.trang_thai <> 'da_chot') then
      new.chot_boi := (select auth.uid()); new.chot_luc := now();
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.ld_touch() from public, anon, authenticated;

drop trigger if exists ld_van_ban_touch on public.ld_van_ban;
create trigger ld_van_ban_touch before insert or update on public.ld_van_ban for each row execute function private.ld_touch();
drop trigger if exists ld_nhiem_vu_touch on public.ld_nhiem_vu;
create trigger ld_nhiem_vu_touch before insert or update on public.ld_nhiem_vu for each row execute function private.ld_touch();
drop trigger if exists ld_ky_touch on public.ld_ky_danh_gia;
create trigger ld_ky_touch before insert or update on public.ld_ky_danh_gia for each row execute function private.ld_touch();

create or replace function private.ld_today()
returns date language sql stable set search_path = '' as $$ select (now() at time zone 'Asia/Ho_Chi_Minh')::date; $$;
revoke all on function private.ld_today() from public, anon;
grant execute on function private.ld_today() to authenticated;

create or replace function private.ld_open_ky()
returns uuid language sql stable security definer set search_path = '' as $$
  select id from public.ld_ky_danh_gia where trang_thai = 'mo' limit 1;
$$;
revoke all on function private.ld_open_ky() from public, anon;
grant execute on function private.ld_open_ky() to authenticated;

-- ---------- Đơn vị cập nhật kết quả / gửi báo cáo kết quả kỳ ----------
create or replace function private.ld_cap_nhat(p jsonb)
returns public.ld_bao_cao language plpgsql security definer set search_path = '' as $$
declare
  v_nv public.ld_nhiem_vu;
  v_admin boolean := coalesce(private.is_admin(), false);
  v_unit text; v_role text; v_ky uuid := private.ld_open_ky();
  v_chot boolean := coalesce((p->>'chot')::boolean, false);
  v_row public.ld_bao_cao; v_name text; v_path text := nullif(p->>'minh_chung_path','');
begin
  select n.* into v_nv from public.ld_nhiem_vu n join public.ld_van_ban v on v.id = n.van_ban_id
   where n.id = p->>'nhiem_vu_id' and n.dang_theo_doi and v.dang_theo_doi;
  if not found then raise exception 'Không tìm thấy nhiệm vụ.'; end if;
  if v_admin then
    v_unit := coalesce(private.normalize_unit_name(p->>'don_vi'), v_nv.don_vi_chu_tri);
    if v_unit is null then raise exception 'Nhiệm vụ chưa giao đơn vị chủ trì.'; end if;
    v_role := case when v_unit = v_nv.don_vi_chu_tri then 'chu_tri' when v_unit = any(v_nv.don_vi_phoi_hop) then 'phoi_hop' end;
    if v_role is null then raise exception 'Đơn vị không được giao nhiệm vụ này.'; end if;
  else
    v_role := private.ld_unit_role(v_nv.id);
    if v_role is null then raise exception 'Đơn vị không được giao nhiệm vụ này.'; end if;
    v_unit := private.current_unit();
  end if;
  if v_chot then
    if v_ky is null then raise exception 'Chưa mở kỳ đánh giá.'; end if;
    if v_role <> 'chu_tri' then raise exception 'Báo cáo kết quả kỳ do đơn vị chủ trì gửi.'; end if;
  end if;
  if nullif(btrim(p->>'ket_qua'), '') is null then raise exception 'Chưa nhập kết quả thực hiện.'; end if;
  if coalesce(p->>'tu_danh_gia','') not in ('hoan_thanh','dung_tien_do','cham','chua_thuc_hien') then raise exception 'Chưa chọn mức tự đánh giá.'; end if;
  if v_nv.loai = 'chi_tieu' and v_role = 'chu_tri' and nullif(p->>'so_lieu','') is null then raise exception 'Chưa nhập số liệu đạt được.'; end if;
  if v_path is not null and split_part(v_path, '/', 1) <> v_nv.id and v_path not like 'r2:lanh-dao/' || v_nv.id || '/%' then
    raise exception 'Tệp minh chứng không thuộc nhiệm vụ này.';
  end if;
  select coalesce(nullif(btrim(full_name),''), nullif(btrim(position_title),''), 'Tài khoản') into v_name
  from public.user_profiles where id = (select auth.uid());
  insert into public.ld_bao_cao(nhiem_vu_id, ky_id, don_vi, vai_tro, tu_danh_gia, ket_qua, so_lieu, van_ban, minh_chung_path, minh_chung_ten, chot, author_id, author_name)
  values (v_nv.id, v_ky, v_unit, v_role, p->>'tu_danh_gia', btrim(p->>'ket_qua'), nullif(p->>'so_lieu','')::numeric,
          nullif(btrim(p->>'van_ban'),''), v_path, case when v_path is null then null else nullif(p->>'minh_chung_ten','') end,
          v_chot, (select auth.uid()), v_name)
  returning * into v_row;
  return v_row;
end;
$$;
create or replace function public.ld_cap_nhat(p jsonb)
returns public.ld_bao_cao language sql security invoker set search_path = '' as $$ select * from private.ld_cap_nhat(p); $$;

-- ---------- VPĐU, UBKT: trả lại / đã xem một báo cáo ----------
create or replace function private.ld_danh_gia_bao_cao(p_id uuid, p_danh_gia text, p_ghi_chu text)
returns public.ld_bao_cao language plpgsql security definer set search_path = '' as $$
declare v_row public.ld_bao_cao; v_so text;
begin
  if not coalesce(private.is_admin(), false) then raise exception 'Chỉ VPĐU, UBKT được đánh giá báo cáo.'; end if;
  if p_danh_gia not in ('tra_lai','da_xem') then raise exception 'Đánh giá không hợp lệ.'; end if;
  if p_danh_gia = 'tra_lai' and nullif(btrim(p_ghi_chu),'') is null then raise exception 'Chưa nhập lý do trả lại.'; end if;
  update public.ld_bao_cao set danh_gia = p_danh_gia, danh_gia_ghi_chu = nullif(btrim(p_ghi_chu),''),
         danh_gia_boi = (select auth.uid()), danh_gia_luc = now()
   where id = p_id and nguon = 'he_thong' returning * into v_row;
  if not found then raise exception 'Không tìm thấy báo cáo.'; end if;
  if p_danh_gia = 'tra_lai' then
    select v.so_hieu into v_so from public.ld_nhiem_vu n join public.ld_van_ban v on v.id = n.van_ban_id where n.id = v_row.nhiem_vu_id;
    insert into public.system_notifications(recipient_id, category, title, body, action_page, dedupe_key)
    select p.id, 'nghi-quyet', 'Báo cáo thực hiện nhiệm vụ bị trả lại',
           coalesce(v_so || ' – ', '') || v_row.nhiem_vu_id || ': ' || btrim(p_ghi_chu), 'resolutions', 'ld-tra-lai-' || v_row.id::text
    from public.user_profiles p
    where p.role = 'unit' and p.approval_status = 'approved' and p.is_active and private.normalize_unit_name(p.unit_name) = v_row.don_vi
    on conflict do nothing;
  end if;
  return v_row;
end;
$$;
create or replace function public.ld_danh_gia_bao_cao(p_id uuid, p_danh_gia text, p_ghi_chu text default null)
returns public.ld_bao_cao language sql security invoker set search_path = '' as $$ select * from private.ld_danh_gia_bao_cao(p_id, p_danh_gia, p_ghi_chu); $$;

-- ---------- VPĐU, UBKT thẩm định theo kỳ ----------
create or replace function private.ld_tham_dinh(p_ky_id uuid, p_items jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare v_ky public.ld_ky_danh_gia; v_item jsonb; v_count integer := 0; v_unit text;
begin
  if not coalesce(private.is_admin(), false) then raise exception 'Chỉ VPĐU, UBKT được thẩm định.'; end if;
  select * into v_ky from public.ld_ky_danh_gia where id = p_ky_id;
  if not found then raise exception 'Không tìm thấy kỳ đánh giá.'; end if;
  if v_ky.trang_thai = 'da_chot' then raise exception 'Kỳ đánh giá đã kết thúc, không thẩm định lại được.'; end if;
  for v_item in select * from jsonb_array_elements(coalesce(p_items,'[]')) loop
    if coalesce(v_item->>'muc','') not in ('hoan_thanh','dung_tien_do','cham','chua_thuc_hien') then raise exception 'Chưa chọn mức thẩm định.'; end if;
    if v_item->>'muc' in ('cham','chua_thuc_hien') and nullif(btrim(v_item->>'nhan_xet'),'') is null then
      raise exception 'Mức chậm tiến độ, chưa thực hiện phải có nhận xét (%).', v_item->>'nhiem_vu_id';
    end if;
    select don_vi_chu_tri into v_unit from public.ld_nhiem_vu where id = v_item->>'nhiem_vu_id';
    if not found then raise exception 'Không tìm thấy nhiệm vụ %.', v_item->>'nhiem_vu_id'; end if;
    insert into public.ld_tham_dinh(ky_id, nhiem_vu_id, muc, nhan_xet, don_vi, tham_dinh_boi, tham_dinh_luc)
    values (p_ky_id, v_item->>'nhiem_vu_id', v_item->>'muc', nullif(btrim(v_item->>'nhan_xet'),''), v_unit, (select auth.uid()), now())
    on conflict (ky_id, nhiem_vu_id) do update set muc = excluded.muc, nhan_xet = excluded.nhan_xet, don_vi = excluded.don_vi,
      tham_dinh_boi = excluded.tham_dinh_boi, tham_dinh_luc = excluded.tham_dinh_luc;
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
create or replace function public.ld_tham_dinh(p_ky_id uuid, p_items jsonb)
returns integer language sql security invoker set search_path = '' as $$ select private.ld_tham_dinh(p_ky_id, p_items); $$;

-- ---------- Đơn vị được giao xây dựng: báo cáo đã ban hành văn bản triển khai (tạo văn bản cấp phường trong cây) ----------
create or replace function private.ld_bao_cao_ban_hanh(p jsonb)
returns public.ld_van_ban language plpgsql security definer set search_path = '' as $$
declare
  v_parent public.ld_van_ban; v_admin boolean := coalesce(private.is_admin(), false);
  v_row public.ld_van_ban; v_path text := nullif(p->>'minh_chung_path','');
begin
  select * into v_parent from public.ld_van_ban where id = (p->>'parent_id')::uuid and dang_theo_doi;
  if not found then raise exception 'Không tìm thấy văn bản cấp trên.'; end if;
  if not v_admin and (v_parent.don_vi_xay_dung is null or v_parent.don_vi_xay_dung is distinct from private.current_unit() or not private.is_approved_unit()) then
    raise exception 'Đơn vị không được giao xây dựng văn bản triển khai của văn bản này.';
  end if;
  if coalesce(p->>'loai','') not in ('chuong_trinh_hanh_dong','ke_hoach','nghi_quyet_chuyen_de','huong_dan','van_ban_khac') then raise exception 'Chưa chọn loại văn bản.'; end if;
  if nullif(btrim(p->>'so_hieu'),'') is null then raise exception 'Chưa nhập số văn bản.'; end if;
  if nullif(p->>'ngay','') is null then raise exception 'Chưa nhập ngày ban hành.'; end if;
  if (p->>'ngay')::date > private.ld_today() then raise exception 'Ngày ban hành không hợp lệ.'; end if;
  if nullif(btrim(p->>'trich_yeu'),'') is null then raise exception 'Chưa nhập trích yếu.'; end if;
  if v_path is not null and v_path not like 'vb-' || v_parent.id::text || '/%' then raise exception 'Tệp văn bản không hợp lệ.'; end if;
  insert into public.ld_van_ban(parent_id, cap, loai, so_hieu, ngay, co_quan, trich_yeu, nhom, nam, minh_chung_path, minh_chung_ten,
                                thu_tu, bao_cao_boi, bao_cao_luc)
  values (v_parent.id, 'dang_uy_phuong', p->>'loai', btrim(p->>'so_hieu'), (p->>'ngay')::date, 'Ban Thường vụ Đảng ủy phường',
          btrim(p->>'trich_yeu'), v_parent.nhom, extract(year from (p->>'ngay')::date)::integer, v_path,
          case when v_path is null then null else nullif(p->>'minh_chung_ten','') end,
          (select coalesce(max(thu_tu),0) + 1 from public.ld_van_ban where parent_id = v_parent.id), (select auth.uid()), now())
  returning * into v_row;
  if not v_admin then
    insert into public.system_notifications(recipient_id, category, title, body, action_page, dedupe_key)
    select p2.id, 'nghi-quyet', 'Đơn vị báo cáo ban hành văn bản triển khai',
           v_parent.don_vi_xay_dung || ' – ' || v_row.so_hieu || ' triển khai ' || v_parent.so_hieu || '.', 'resolutions', 'ld-ban-hanh-' || v_row.id::text
    from public.user_profiles p2
    where p2.role in ('admin','vpdu','ubkt') and p2.approval_status = 'approved' and p2.is_active
    on conflict do nothing;
  end if;
  return v_row;
end;
$$;
create or replace function public.ld_bao_cao_ban_hanh(p jsonb)
returns public.ld_van_ban language sql security invoker set search_path = '' as $$ select * from private.ld_bao_cao_ban_hanh(p); $$;

-- ---------- Nhắc báo cáo tổng hợp: một thông báo mỗi đơn vị ----------
-- (1) nhiệm vụ theo thông báo kết luận, ý kiến chỉ đạo (Tab Nhiệm vụ) chưa báo cáo tiến độ tuần;
-- (2) nhiệm vụ thực hiện Nghị quyết, chương trình chủ trì chưa gửi báo cáo kết quả kỳ đang mở (không có kỳ mở: chưa cập nhật trong tháng);
-- (3) văn bản triển khai được giao xây dựng nhưng chưa ban hành.
create or replace function private.nhac_bao_cao_tong_hop(p_gui boolean default true)
returns table(don_vi text, nhiem_vu integer, nghi_quyet integer, chuong_trinh integer, nguoi_nhan integer)
language plpgsql security definer set search_path = '' as $$
declare
  v_local timestamp := now() at time zone 'Asia/Ho_Chi_Minh';
  v_week_start timestamptz := date_trunc('week', v_local) at time zone 'Asia/Ho_Chi_Minh';
  v_week_label text := to_char(date_trunc('week', v_local),'DD/MM')||'–'||to_char(date_trunc('week', v_local)+interval '6 days','DD/MM');
  v_ky public.ld_ky_danh_gia;
  v_since timestamptz := date_trunc('month', v_local) at time zone 'Asia/Ho_Chi_Minh';
  v_nq_text text;
  v_day text := to_char(v_local,'YYYY-MM-DD');
begin
  if not coalesce(private.is_admin(), false) then
    raise exception 'Chỉ VPĐU, UBKT hoặc Quản trị được nhắc đơn vị báo cáo' using errcode='42501';
  end if;
  select * into v_ky from public.ld_ky_danh_gia where trang_thai = 'mo' limit 1;
  v_nq_text := case when v_ky.id is null then ' nhiệm vụ thực hiện Nghị quyết, chương trình chưa cập nhật kết quả tháng ' || to_char(v_local,'MM/YYYY')
                    else ' nhiệm vụ thực hiện Nghị quyết, chương trình chưa gửi báo cáo kết quả ' || v_ky.ten || ' (hạn ' || to_char(v_ky.han_bao_cao,'DD/MM/YYYY') || ')' end;
  create temporary table if not exists pg_temp.nhac_tong_hop(dv text primary key, nv integer, nq integer, ct integer) on commit drop;
  truncate pg_temp.nhac_tong_hop;
  insert into pg_temp.nhac_tong_hop
  with nv as (
    select private.normalize_unit_name(t.data->>'unit') as dv, count(*)::integer as n
    from public.ubkt_tasks t
    where coalesce(nullif(t.data->>'mergedInto',''),'') = ''
      and lower(coalesce(t.data->>'is_deleted','false')) <> 'true'
      and nullif(btrim(t.data->>'unit'),'') is not null
      and coalesce(t.data->>'vpduAssessment','') not in ('Hoàn thành','Tạm dừng','Không hoàn thành')
      and coalesce(t.data->>'tinhTrangThucHien','') <> 'de_nghi_ket_thuc'
      and not exists (select 1 from public.task_progress_logs l where l.task_id = t.id and l.author_role = 'unit'
                        and l.entry_type in ('cap_nhat','de_nghi_ket_thuc') and l.created_at >= v_week_start)
    group by 1
  ), nq as (
    select n.don_vi_chu_tri as dv, count(*)::integer as n
    from public.ld_nhiem_vu n join public.ld_van_ban v on v.id = n.van_ban_id and v.dang_theo_doi
    where n.dang_theo_doi and n.don_vi_chu_tri is not null
      and not exists (
        select 1 from (select r.danh_gia from public.ld_bao_cao r
                        where r.nhiem_vu_id = n.id and r.don_vi = n.don_vi_chu_tri and r.nguon = 'he_thong'
                          and ((v_ky.id is not null and r.ky_id = v_ky.id and r.chot) or (v_ky.id is null and r.created_at >= v_since))
                        order by r.created_at desc limit 1) latest
        where latest.danh_gia is distinct from 'tra_lai')
    group by 1
  ), ct as (
    select v.don_vi_xay_dung as dv, count(*)::integer as n
    from public.ld_van_ban v
    where v.dang_theo_doi and v.don_vi_xay_dung is not null
      and not exists (select 1 from public.ld_van_ban c where c.parent_id = v.id and c.cap = 'dang_uy_phuong')
    group by 1
  )
  select u.dv, coalesce(nv.n,0), coalesce(nq.n,0), coalesce(ct.n,0)
  from (select dv from nv union select dv from nq union select dv from ct) u
  left join nv on nv.dv = u.dv left join nq on nq.dv = u.dv left join ct on ct.dv = u.dv
  where u.dv is not null;

  if p_gui then
    insert into public.system_notifications(recipient_id,category,title,body,action_page,dedupe_key)
    select p.id, 'task-updates', 'Nhắc báo cáo tình hình thực hiện',
      'Đề nghị đơn vị báo cáo: ' || array_to_string(array_remove(array[
        case when h.nv > 0 then h.nv || ' nhiệm vụ chủ trì theo thông báo kết luận, ý kiến chỉ đạo chưa báo cáo tiến độ tuần ' || v_week_label end,
        case when h.nq > 0 then h.nq || v_nq_text end,
        case when h.ct > 0 then h.ct || ' văn bản triển khai được giao xây dựng chưa ban hành' end
      ], null), '; ') || '.',
      case when h.nv > 0 then 'nhac-bao-cao-tuan' else 'resolutions' end,
      'nhac-bao-cao-tong-hop-' || h.dv || '-' || v_day
    from pg_temp.nhac_tong_hop h
    join public.user_profiles p on p.role = 'unit' and p.approval_status = 'approved' and p.is_active
     and private.normalize_unit_name(p.unit_name) = h.dv
    on conflict do nothing;
    insert into public.ubkt_audit_logs(id,data)
    values('nhac-bao-cao-'||gen_random_uuid()::text, jsonb_build_object('time',now(),'action','Nhắc đơn vị báo cáo tình hình thực hiện',
      'details','Tuần '||v_week_label||coalesce('; '||v_ky.ten,''),'actor',auth.uid()));
  end if;
  return query
  select h.dv, h.nv, h.nq, h.ct,
    (select count(*)::integer from public.user_profiles p
      where p.role = 'unit' and p.approval_status = 'approved' and p.is_active and private.normalize_unit_name(p.unit_name) = h.dv)
  from pg_temp.nhac_tong_hop h order by h.dv;
end;
$$;
create or replace function public.nhac_bao_cao_tong_hop(p_gui boolean default true)
returns table(don_vi text, nhiem_vu integer, nghi_quyet integer, chuong_trinh integer, nguoi_nhan integer)
language sql security invoker set search_path = '' as $$ select * from private.nhac_bao_cao_tong_hop(p_gui); $$;

-- ---------- Chuyển một lần từ bản đồng bộ Google Sheets (Theo dõi 11 Nghị quyết) ----------
create or replace function private.ld_nhap_google_sheets()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_payload jsonb; v_docs integer := 0; v_items integer := 0; v_reports integer := 0;
  r jsonb; i jsonb; v_period jsonb; v_doc uuid; v_so text; v_unit text; v_status text; v_order integer := 0;
begin
  if not coalesce(private.is_admin(), false) then raise exception 'Chỉ VPĐU, UBKT được chuyển dữ liệu.'; end if;
  select payload into v_payload from public.resolution_sync_snapshots where id = 'current';
  if v_payload is null then raise exception 'Chưa có bản đồng bộ từ Google Sheets.'; end if;
  for r in select * from jsonb_array_elements(coalesce(v_payload->'resolutions','[]')) loop
    v_so := coalesce(nullif(btrim(r->>'number'),''), r->>'id');
    select id into v_doc from public.ld_van_ban where lower(btrim(so_hieu)) = lower(v_so) and parent_id is null limit 1;
    if v_doc is null then
      insert into public.ld_van_ban(cap, loai, so_hieu, co_quan, trich_yeu, ten_ngan, nhom, thu_tu)
      values ('trung_uong', case when v_so ~* 'KL' then 'ket_luan' else 'nghi_quyet' end, v_so, null,
              coalesce(nullif(btrim(r->>'title'),''), v_so), nullif(btrim(r->>'shortTitle'),''), '11 Nghị quyết', coalesce((r->>'order')::integer, 0))
      returning id into v_doc;
    else
      update public.ld_van_ban set trich_yeu = coalesce(nullif(btrim(r->>'title'),''), trich_yeu),
        ten_ngan = coalesce(nullif(btrim(r->>'shortTitle'),''), ten_ngan), nhom = coalesce(nhom, '11 Nghị quyết') where id = v_doc;
    end if;
    v_docs := v_docs + 1;
    for i in select * from jsonb_array_elements(coalesce(r->'items','[]')) loop
      v_order := v_order + 1;
      v_unit := private.normalize_unit_name(nullif(btrim(i->>'unit'),''));
      insert into public.ld_nhiem_vu(id, van_ban_id, noi_dung, don_vi_chu_tri, thu_tu)
      values (i->>'id', v_doc, btrim(i->>'content'), v_unit, v_order)
      on conflict (id) do update set van_ban_id = excluded.van_ban_id, noi_dung = excluded.noi_dung,
        don_vi_chu_tri = coalesce(public.ld_nhiem_vu.don_vi_chu_tri, excluded.don_vi_chu_tri);
      v_items := v_items + 1;
      delete from public.ld_bao_cao where nhiem_vu_id = i->>'id' and nguon = 'google_sheets';
      v_period := null;
      select x into v_period from jsonb_array_elements(coalesce(i->'periods','[]')) x
       where nullif(btrim(x->>'result'),'') is not null order by x->>'key' desc limit 1;
      if v_period is not null then
        v_status := case when lower(v_period->>'status') like '%hoàn thành%' then 'hoan_thanh'
                         when lower(v_period->>'status') like '%chậm%' or lower(v_period->>'status') like '%khó khăn%' then 'cham'
                         when lower(v_period->>'status') like '%chưa thực hiện%' then 'chua_thuc_hien'
                         else 'dung_tien_do' end;
        insert into public.ld_bao_cao(nhiem_vu_id, don_vi, vai_tro, tu_danh_gia, ket_qua, van_ban, nguon, author_name)
        values (i->>'id', v_unit, case when v_unit is not null then 'chu_tri' end, v_status, btrim(v_period->>'result'),
                nullif(btrim(v_period->>'evidence'),''), 'google_sheets', 'Google Sheets');
        v_reports := v_reports + 1;
      end if;
    end loop;
  end loop;
  return jsonb_build_object('van_ban', v_docs, 'nhiem_vu', v_items, 'bao_cao', v_reports);
end;
$$;
create or replace function public.ld_nhap_google_sheets()
returns jsonb language sql security invoker set search_path = '' as $$ select private.ld_nhap_google_sheets(); $$;

do $$
declare f text;
begin
  foreach f in array array['ld_cap_nhat(jsonb)','ld_danh_gia_bao_cao(uuid, text, text)','ld_tham_dinh(uuid, jsonb)',
                           'ld_bao_cao_ban_hanh(jsonb)','nhac_bao_cao_tong_hop(boolean)','ld_nhap_google_sheets()'] loop
    execute format('revoke all on function private.%s from public, anon', f);
    execute format('grant execute on function private.%s to authenticated', f);
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- ---------- Kho tệp minh chứng ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ld-evidence', 'ld-evidence', false, 10485760, array[
  'application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','image/jpeg','image/png'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists ld_evidence_read on storage.objects;
create policy ld_evidence_read on storage.objects for select to authenticated
using (bucket_id = 'ld-evidence' and public.can_access_ld_evidence((storage.foldername(name))[1]));
drop policy if exists ld_evidence_insert on storage.objects;
create policy ld_evidence_insert on storage.objects for insert to authenticated
with check (bucket_id = 'ld-evidence' and owner_id = (select auth.uid()::text)
            and public.can_access_ld_evidence((storage.foldername(name))[1]));
