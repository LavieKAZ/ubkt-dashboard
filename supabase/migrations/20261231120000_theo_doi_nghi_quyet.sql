-- Theo dõi thực hiện Nghị quyết trên hệ thống (thay cho nhập liệu Google Sheets).
-- Danh mục Nghị quyết -> nội dung thực hiện -> đơn vị chủ trì/phối hợp -> báo cáo hằng tháng có minh chứng.
-- Toàn bộ quy tắc nằm trong cơ sở dữ liệu (bảng, quyền, hàm) để sau này chuyển kho tệp sang Cloudflare không phải viết lại.

create table if not exists public.nq_documents (
  id text primary key,
  thu_tu integer not null default 0,
  so_hieu text not null,
  ten text not null,
  ten_ngan text,
  van_ban_trien_khai text,
  dang_theo_doi boolean not null default true,
  -- Chương trình hành động / kế hoạch thực hiện của Đảng ủy phường: một đơn vị chủ trì xây dựng.
  ctr_don_vi text,
  ctr_han date,
  ctr_loai text check (ctr_loai in ('chuong_trinh_hanh_dong','ke_hoach_thuc_hien')),
  ctr_so_hieu text,
  ctr_ngay date,
  ctr_trich_yeu text,
  ctr_minh_chung_path text,
  ctr_minh_chung_ten text,
  ctr_bao_cao_luc timestamptz,
  ctr_bao_cao_boi uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid
);

create table if not exists public.nq_items (
  id text primary key,
  document_id text not null references public.nq_documents(id) on update cascade,
  thu_tu integer not null default 0,
  noi_dung text not null,
  don_vi_chu_tri text,
  don_vi_phoi_hop text[] not null default '{}',
  dang_theo_doi boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid
);

create index if not exists nq_items_document_idx on public.nq_items(document_id, thu_tu);

create table if not exists public.nq_reports (
  id uuid primary key default gen_random_uuid(),
  item_id text not null references public.nq_items(id) on update cascade,
  ky text not null check (ky ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  don_vi text,
  vai_tro text check (vai_tro in ('chu_tri','phoi_hop')),
  trang_thai text not null check (trang_thai in ('chua_thuc_hien','dang_thuc_hien','hoan_thanh','kho_khan')),
  ket_qua text not null check (length(btrim(ket_qua)) > 0),
  van_ban text,
  minh_chung_path text,
  minh_chung_ten text,
  nguon text not null default 'he_thong' check (nguon in ('he_thong','google_sheets')),
  author_id uuid,
  author_name text,
  danh_gia text check (danh_gia in ('tra_lai','da_xem')),
  danh_gia_ghi_chu text,
  danh_gia_boi uuid,
  danh_gia_luc timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists nq_reports_item_ky_idx on public.nq_reports(item_id, ky, created_at desc);

alter table public.nq_documents enable row level security;
alter table public.nq_items enable row level security;
alter table public.nq_reports enable row level security;
revoke all on public.nq_documents, public.nq_items, public.nq_reports from anon, authenticated;
grant select, insert, update on public.nq_documents, public.nq_items to authenticated;
grant select on public.nq_reports to authenticated;

-- Đơn vị được giao nội dung (chủ trì hoặc phối hợp) của tài khoản đang đăng nhập.
create or replace function private.nq_unit_role(p_item_id text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when not (select private.is_approved_unit()) then null
    when i.don_vi_chu_tri = (select private.current_unit()) then 'chu_tri'
    when (select private.current_unit()) = any(i.don_vi_phoi_hop) then 'phoi_hop'
  end
  from public.nq_items i
  where i.id = p_item_id and i.dang_theo_doi;
$$;

-- Dùng chung cho kho tệp Supabase hiện nay và cổng lưu trữ Cloudflare sau này.
create or replace function public.can_access_nq_evidence(p_item_id text)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce((select private.is_admin()), false) or private.nq_unit_role(p_item_id) is not null;
$$;

-- Tệp minh chứng ban hành chương trình, kế hoạch: thư mục ctr/<mã Nghị quyết đã làm sạch>.
create or replace function private.nq_doc_key(p_id text)
returns text language sql immutable set search_path = '' as $$
  select regexp_replace(p_id, '[^A-Za-z0-9]+', '-', 'g');
$$;

create or replace function public.can_access_nq_ctr_evidence(p_doc_key text)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce((select private.is_admin()), false)
    or exists (
      select 1 from public.nq_documents d
      where private.nq_doc_key(d.id) = p_doc_key
        and (select private.is_approved_unit())
        and d.ctr_don_vi = (select private.current_unit())
    );
$$;

revoke all on function public.can_access_nq_ctr_evidence(text) from public, anon;
grant execute on function public.can_access_nq_ctr_evidence(text) to authenticated;
grant execute on function private.nq_doc_key(text) to authenticated;

revoke all on function private.nq_unit_role(text) from public, anon;
grant execute on function private.nq_unit_role(text) to authenticated;
revoke all on function public.can_access_nq_evidence(text) from public, anon;
grant execute on function public.can_access_nq_evidence(text) to authenticated;

drop policy if exists nq_documents_read on public.nq_documents;
create policy nq_documents_read on public.nq_documents for select to authenticated
using ((select private.is_admin()) or (dang_theo_doi and (select private.is_approved_unit())));
drop policy if exists nq_documents_admin_insert on public.nq_documents;
create policy nq_documents_admin_insert on public.nq_documents for insert to authenticated
with check ((select private.is_admin()));
drop policy if exists nq_documents_admin_update on public.nq_documents;
create policy nq_documents_admin_update on public.nq_documents for update to authenticated
using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy if exists nq_items_read on public.nq_items;
create policy nq_items_read on public.nq_items for select to authenticated
using ((select private.is_admin()) or private.nq_unit_role(id) is not null);
drop policy if exists nq_items_admin_insert on public.nq_items;
create policy nq_items_admin_insert on public.nq_items for insert to authenticated
with check ((select private.is_admin()));
drop policy if exists nq_items_admin_update on public.nq_items;
create policy nq_items_admin_update on public.nq_items for update to authenticated
using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy if exists nq_reports_read on public.nq_reports;
create policy nq_reports_read on public.nq_reports for select to authenticated
using ((select private.is_admin()) or private.nq_unit_role(item_id) is not null);

create or replace function private.nq_touch()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  new.updated_by := (select auth.uid());
  if tg_table_name = 'nq_documents' then
    new.ctr_don_vi := nullif(private.normalize_unit_name(new.ctr_don_vi), '');
  end if;
  if tg_table_name = 'nq_items' then
    new.don_vi_chu_tri := nullif(private.normalize_unit_name(new.don_vi_chu_tri), '');
    new.don_vi_phoi_hop := coalesce((
      select array_agg(distinct u order by u)
      from unnest(new.don_vi_phoi_hop) raw, lateral (select private.normalize_unit_name(raw) u) n
      where u is not null and u is distinct from new.don_vi_chu_tri
    ), '{}');
  end if;
  return new;
end;
$$;

drop trigger if exists nq_documents_touch on public.nq_documents;
create trigger nq_documents_touch before insert or update on public.nq_documents
for each row execute function private.nq_touch();
drop trigger if exists nq_items_touch on public.nq_items;
create trigger nq_items_touch before insert or update on public.nq_items
for each row execute function private.nq_touch();

create or replace function private.nq_current_month()
returns text language sql stable set search_path = '' as $$
  select to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM');
$$;

-- Đơn vị báo cáo kỳ tháng hiện tại; 10 ngày đầu tháng còn được báo cáo bổ sung cho tháng trước.
-- VPĐU, UBKT nhập thay thì ghi rõ đơn vị.
create or replace function private.nq_bao_cao(p jsonb)
returns public.nq_reports
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item public.nq_items;
  v_admin boolean := coalesce(private.is_admin(), false);
  v_unit text;
  v_role text;
  v_ky text := coalesce(nullif(p->>'ky',''), private.nq_current_month());
  v_now timestamp := now() at time zone 'Asia/Ho_Chi_Minh';
  v_prev text := to_char(date_trunc('month', v_now) - interval '1 month', 'YYYY-MM');
  v_row public.nq_reports;
  v_name text;
begin
  select * into v_item from public.nq_items where id = p->>'item_id' and dang_theo_doi;
  if not found then raise exception 'Không tìm thấy nội dung Nghị quyết.'; end if;
  if v_admin then
    v_unit := coalesce(private.normalize_unit_name(p->>'don_vi'), v_item.don_vi_chu_tri);
    if v_unit is null then raise exception 'Nội dung chưa giao đơn vị chủ trì.'; end if;
    v_role := case when v_unit = v_item.don_vi_chu_tri then 'chu_tri' when v_unit = any(v_item.don_vi_phoi_hop) then 'phoi_hop' end;
    if v_role is null then raise exception 'Đơn vị không được giao nội dung này.'; end if;
  else
    v_role := private.nq_unit_role(v_item.id);
    if v_role is null then raise exception 'Đơn vị không được giao nội dung này.'; end if;
    v_unit := private.current_unit();
    if v_ky <> private.nq_current_month() and not (v_ky = v_prev and extract(day from v_now) <= 10) then
      raise exception 'Kỳ báo cáo đã khóa.';
    end if;
  end if;
  if v_ky !~ '^[0-9]{4}-(0[1-9]|1[0-2])$' or v_ky > private.nq_current_month() then raise exception 'Kỳ báo cáo không hợp lệ.'; end if;
  if nullif(btrim(p->>'ket_qua'), '') is null then raise exception 'Chưa nhập kết quả thực hiện.'; end if;
  if coalesce(p->>'trang_thai','') not in ('chua_thuc_hien','dang_thuc_hien','hoan_thanh','kho_khan') then raise exception 'Chưa chọn tình trạng.'; end if;
  if nullif(p->>'minh_chung_path','') is not null and split_part(p->>'minh_chung_path', '/', 1) <> v_item.id
     and not (p->>'minh_chung_path' like 'r2:nghi-quyet/' || v_item.id || '/%') then
    raise exception 'Tệp minh chứng không thuộc nội dung này.';
  end if;
  select coalesce(nullif(btrim(full_name),''), nullif(btrim(position_title),''), 'Tài khoản') into v_name
  from public.user_profiles where id = (select auth.uid());
  insert into public.nq_reports(item_id, ky, don_vi, vai_tro, trang_thai, ket_qua, van_ban, minh_chung_path, minh_chung_ten, author_id, author_name)
  values (v_item.id, v_ky, v_unit, v_role, p->>'trang_thai', btrim(p->>'ket_qua'), nullif(btrim(p->>'van_ban'),''),
          nullif(p->>'minh_chung_path',''), nullif(p->>'minh_chung_ten',''), (select auth.uid()), v_name)
  returning * into v_row;
  return v_row;
end;
$$;

create or replace function public.nq_bao_cao(p jsonb)
returns public.nq_reports language sql security invoker set search_path = '' as $$
  select * from private.nq_bao_cao(p);
$$;

-- VPĐU, UBKT ghi nhận đã xem hoặc trả lại báo cáo (trả lại phải có lý do, gửi thông báo cho đơn vị).
create or replace function private.nq_danh_gia(p_report_id uuid, p_danh_gia text, p_ghi_chu text)
returns public.nq_reports
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.nq_reports;
  v_doc text;
begin
  if not coalesce(private.is_admin(), false) then raise exception 'Chỉ VPĐU, UBKT được đánh giá báo cáo.'; end if;
  if p_danh_gia not in ('tra_lai','da_xem') then raise exception 'Đánh giá không hợp lệ.'; end if;
  if p_danh_gia = 'tra_lai' and nullif(btrim(p_ghi_chu),'') is null then raise exception 'Chưa nhập lý do trả lại.'; end if;
  update public.nq_reports
     set danh_gia = p_danh_gia, danh_gia_ghi_chu = nullif(btrim(p_ghi_chu),''), danh_gia_boi = (select auth.uid()), danh_gia_luc = now()
   where id = p_report_id and nguon = 'he_thong'
  returning * into v_row;
  if not found then raise exception 'Không tìm thấy báo cáo.'; end if;
  if p_danh_gia = 'tra_lai' then
    select d.so_hieu into v_doc from public.nq_items i join public.nq_documents d on d.id = i.document_id where i.id = v_row.item_id;
    insert into public.system_notifications(recipient_id, category, title, body, action_page, dedupe_key)
    select p.id, 'nghi-quyet', 'Báo cáo thực hiện Nghị quyết bị trả lại',
           coalesce(v_doc || ' – ', '') || btrim(p_ghi_chu), 'resolutions',
           'nq-tra-lai-' || v_row.id::text
    from public.user_profiles p
    where p.role = 'unit' and p.approval_status = 'approved' and p.is_active
      and private.normalize_unit_name(p.unit_name) = v_row.don_vi
    on conflict do nothing;
  end if;
  return v_row;
end;
$$;

create or replace function public.nq_danh_gia(p_report_id uuid, p_danh_gia text, p_ghi_chu text default null)
returns public.nq_reports language sql security invoker set search_path = '' as $$
  select * from private.nq_danh_gia(p_report_id, p_danh_gia, p_ghi_chu);
$$;

-- Đơn vị chủ trì báo cáo đã ban hành chương trình hành động / kế hoạch thực hiện Nghị quyết.
create or replace function private.nq_bao_cao_ban_hanh(p jsonb)
returns public.nq_documents
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_doc public.nq_documents;
  v_admin boolean := coalesce(private.is_admin(), false);
  v_path text := nullif(p->>'minh_chung_path','');
begin
  select * into v_doc from public.nq_documents where id = p->>'document_id' and dang_theo_doi;
  if not found then raise exception 'Không tìm thấy Nghị quyết.'; end if;
  if not v_admin and (v_doc.ctr_don_vi is null or v_doc.ctr_don_vi is distinct from private.current_unit() or not private.is_approved_unit()) then
    raise exception 'Đơn vị không được giao xây dựng chương trình, kế hoạch của Nghị quyết này.';
  end if;
  if coalesce(p->>'ctr_loai','') not in ('chuong_trinh_hanh_dong','ke_hoach_thuc_hien') then raise exception 'Chưa chọn loại văn bản.'; end if;
  if nullif(btrim(p->>'ctr_so_hieu'),'') is null then raise exception 'Chưa nhập số văn bản.'; end if;
  if nullif(p->>'ctr_ngay','') is null then raise exception 'Chưa nhập ngày ban hành.'; end if;
  if (p->>'ctr_ngay')::date > (now() at time zone 'Asia/Ho_Chi_Minh')::date then raise exception 'Ngày ban hành không hợp lệ.'; end if;
  if v_path is not null and v_path not like 'ctr/' || private.nq_doc_key(v_doc.id) || '/%'
     and v_path not like 'r2:nghi-quyet/ctr/' || private.nq_doc_key(v_doc.id) || '/%' then
    raise exception 'Tệp minh chứng không thuộc Nghị quyết này.';
  end if;
  update public.nq_documents set
    ctr_loai = p->>'ctr_loai', ctr_so_hieu = btrim(p->>'ctr_so_hieu'), ctr_ngay = (p->>'ctr_ngay')::date,
    ctr_trich_yeu = nullif(btrim(p->>'ctr_trich_yeu'),''),
    ctr_minh_chung_path = coalesce(v_path, ctr_minh_chung_path),
    ctr_minh_chung_ten = case when v_path is null then ctr_minh_chung_ten else nullif(p->>'minh_chung_ten','') end,
    ctr_bao_cao_luc = now(), ctr_bao_cao_boi = (select auth.uid())
  where id = v_doc.id
  returning * into v_doc;
  if not v_admin then
    insert into public.system_notifications(recipient_id, category, title, body, action_page, dedupe_key)
    select p2.id, 'nghi-quyet', 'Đơn vị báo cáo ban hành chương trình, kế hoạch',
           v_doc.ctr_don_vi || ' – ' || case v_doc.ctr_loai when 'chuong_trinh_hanh_dong' then 'Chương trình hành động' else 'Kế hoạch' end
             || ' số ' || v_doc.ctr_so_hieu || ' thực hiện Nghị quyết ' || v_doc.so_hieu || '.',
           'resolutions', 'nq-ban-hanh-' || v_doc.id || '-' || extract(epoch from statement_timestamp())::text
    from public.user_profiles p2
    where p2.role in ('admin','vpdu','ubkt') and p2.approval_status = 'approved' and p2.is_active
    on conflict do nothing;
  end if;
  return v_doc;
end;
$$;

create or replace function public.nq_bao_cao_ban_hanh(p jsonb)
returns public.nq_documents language sql security invoker set search_path = '' as $$
  select * from private.nq_bao_cao_ban_hanh(p);
$$;

-- Nhắc báo cáo tổng hợp: một thông báo cho mỗi đơn vị, gồm
-- (1) nhiệm vụ chủ trì (thông báo kết luận, ý kiến chỉ đạo) chưa báo cáo tiến độ tuần;
-- (2) nội dung Nghị quyết chủ trì chưa báo cáo kết quả tháng;
-- (3) chương trình hành động, kế hoạch được giao xây dựng nhưng chưa ban hành.
-- p_gui = false: chỉ xem trước số liệu, không gửi.
create or replace function private.nhac_bao_cao_tong_hop(p_gui boolean default true)
returns table(don_vi text, nhiem_vu integer, nghi_quyet integer, chuong_trinh integer, nguoi_nhan integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_local timestamp := now() at time zone 'Asia/Ho_Chi_Minh';
  v_week_start timestamptz := date_trunc('week', v_local) at time zone 'Asia/Ho_Chi_Minh';
  v_week_label text := to_char(date_trunc('week', v_local),'DD/MM')||'–'||to_char(date_trunc('week', v_local)+interval '6 days','DD/MM');
  v_ky text := to_char(v_local, 'YYYY-MM');
  v_ky_label text := to_char(v_local, 'MM/YYYY');
  v_day text := to_char(v_local,'YYYY-MM-DD');
begin
  if not coalesce(private.is_admin(), false) then
    raise exception 'Chỉ VPĐU, UBKT hoặc Quản trị được nhắc đơn vị báo cáo' using errcode='42501';
  end if;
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
      and not exists (
        select 1 from public.task_progress_logs l
        where l.task_id = t.id and l.author_role = 'unit'
          and l.entry_type in ('cap_nhat','de_nghi_ket_thuc') and l.created_at >= v_week_start)
    group by 1
  ), nq as (
    select i.don_vi_chu_tri as dv, count(*)::integer as n
    from public.nq_items i join public.nq_documents d on d.id = i.document_id and d.dang_theo_doi
    where i.dang_theo_doi and i.don_vi_chu_tri is not null
      and not exists (
        select 1 from (
          select r.danh_gia from public.nq_reports r
          where r.item_id = i.id and r.ky = v_ky and r.don_vi = i.don_vi_chu_tri and r.nguon = 'he_thong'
          order by r.created_at desc limit 1
        ) latest where latest.danh_gia is distinct from 'tra_lai')
    group by 1
  ), ct as (
    select d.ctr_don_vi as dv, count(*)::integer as n
    from public.nq_documents d
    where d.dang_theo_doi and d.ctr_don_vi is not null and nullif(btrim(d.ctr_so_hieu),'') is null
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
        case when h.nv > 0 then h.nv || ' nhiệm vụ chủ trì chưa báo cáo tiến độ tuần ' || v_week_label end,
        case when h.nq > 0 then h.nq || ' nội dung Nghị quyết chưa báo cáo kết quả tháng ' || v_ky_label end,
        case when h.ct > 0 then h.ct || ' chương trình hành động, kế hoạch thực hiện Nghị quyết chưa ban hành' end
      ], null), '; ') || '.',
      case when h.nv > 0 then 'nhac-bao-cao-tuan' else 'resolutions' end,
      'nhac-bao-cao-tong-hop-' || h.dv || '-' || v_day
    from pg_temp.nhac_tong_hop h
    join public.user_profiles p on p.role = 'unit' and p.approval_status = 'approved' and p.is_active
     and private.normalize_unit_name(p.unit_name) = h.dv
    on conflict do nothing;
    insert into public.ubkt_audit_logs(id,data)
    values('nhac-bao-cao-'||gen_random_uuid()::text, jsonb_build_object('time',now(),'action','Nhắc đơn vị báo cáo tình hình thực hiện',
      'details','Tuần '||v_week_label||'; tháng '||v_ky_label,'actor',auth.uid()));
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
language sql security invoker set search_path = '' as $$
  select * from private.nhac_bao_cao_tong_hop(p_gui);
$$;

-- Chuyển một lần dữ liệu từ bản đồng bộ Google Sheets vào hệ thống. Chạy lại được: chỉ thay phần lấy từ Google Sheets.
create or replace function private.nq_nhap_google_sheets(p_ky text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_payload jsonb;
  v_docs integer := 0;
  v_items integer := 0;
  v_reports integer := 0;
  r jsonb;
  i jsonb;
  v_period jsonb;
  v_status text;
  v_doc_id text;
  v_unit text;
begin
  if not coalesce(private.is_admin(), false) then raise exception 'Chỉ VPĐU, UBKT được chuyển dữ liệu.'; end if;
  if p_ky !~ '^[0-9]{4}-(0[1-9]|1[0-2])$' then raise exception 'Kỳ không hợp lệ.'; end if;
  select payload into v_payload from public.resolution_sync_snapshots where id = 'current';
  if v_payload is null then raise exception 'Chưa có bản đồng bộ từ Google Sheets.'; end if;
  for r in select * from jsonb_array_elements(coalesce(v_payload->'resolutions', '[]')) loop
    v_doc_id := coalesce(nullif(btrim(r->>'number'),''), r->>'id');
    insert into public.nq_documents(id, thu_tu, so_hieu, ten, ten_ngan)
    values (v_doc_id, coalesce((r->>'order')::integer, 0), v_doc_id, coalesce(nullif(btrim(r->>'title'),''), v_doc_id), nullif(btrim(r->>'shortTitle'),''))
    on conflict (id) do update set thu_tu = excluded.thu_tu, ten = excluded.ten, ten_ngan = coalesce(excluded.ten_ngan, public.nq_documents.ten_ngan);
    v_docs := v_docs + 1;
    for i in select * from jsonb_array_elements(coalesce(r->'items', '[]')) loop
      v_unit := private.normalize_unit_name(nullif(btrim(i->>'unit'),''));
      insert into public.nq_items(id, document_id, thu_tu, noi_dung, don_vi_chu_tri)
      values (i->>'id', v_doc_id, v_items, btrim(i->>'content'), v_unit)
      on conflict (id) do update set document_id = excluded.document_id, noi_dung = excluded.noi_dung,
        don_vi_chu_tri = coalesce(public.nq_items.don_vi_chu_tri, excluded.don_vi_chu_tri);
      v_items := v_items + 1;
      delete from public.nq_reports where item_id = i->>'id' and ky = p_ky and nguon = 'google_sheets';
      select x into v_period from jsonb_array_elements(coalesce(i->'periods','[]')) x
       where nullif(btrim(x->>'result'),'') is not null order by x->>'key' desc limit 1;
      if v_period is not null then
        v_status := case
          when lower(v_period->>'status') like '%hoàn thành%' then 'hoan_thanh'
          when lower(v_period->>'status') like '%khó khăn%' or lower(v_period->>'status') like '%vướng mắc%' then 'kho_khan'
          when lower(v_period->>'status') like '%chưa thực hiện%' then 'chua_thuc_hien'
          else 'dang_thuc_hien' end;
        insert into public.nq_reports(item_id, ky, don_vi, vai_tro, trang_thai, ket_qua, van_ban, nguon, author_name)
        values (i->>'id', p_ky, v_unit, case when v_unit is not null then 'chu_tri' end, v_status,
                btrim(v_period->>'result'), nullif(btrim(v_period->>'evidence'),''), 'google_sheets', 'Google Sheets');
        v_reports := v_reports + 1;
      end if;
      v_period := null;
    end loop;
  end loop;
  return jsonb_build_object('nghi_quyet', v_docs, 'noi_dung', v_items, 'bao_cao', v_reports);
end;
$$;

create or replace function public.nq_nhap_google_sheets(p_ky text)
returns jsonb language sql security invoker set search_path = '' as $$
  select private.nq_nhap_google_sheets(p_ky);
$$;

revoke all on function private.nq_touch() from public, anon, authenticated;
revoke all on function private.nq_current_month() from public, anon;
grant execute on function private.nq_current_month() to authenticated;
do $$
declare f text;
begin
  foreach f in array array['nq_bao_cao(jsonb)','nq_danh_gia(uuid, text, text)','nq_bao_cao_ban_hanh(jsonb)','nhac_bao_cao_tong_hop(boolean)','nq_nhap_google_sheets(text)'] loop
    execute format('revoke all on function private.%s from public, anon', f);
    execute format('grant execute on function private.%s to authenticated', f);
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- Kho tệp minh chứng Nghị quyết: thư mục đầu tiên là mã nội dung.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('nq-evidence', 'nq-evidence', false, 10485760, array[
  'application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','image/jpeg','image/png'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists nq_evidence_read on storage.objects;
create policy nq_evidence_read on storage.objects for select to authenticated
using (bucket_id = 'nq-evidence' and case when (storage.foldername(name))[1] = 'ctr'
  then public.can_access_nq_ctr_evidence((storage.foldername(name))[2])
  else public.can_access_nq_evidence((storage.foldername(name))[1]) end);
drop policy if exists nq_evidence_insert on storage.objects;
create policy nq_evidence_insert on storage.objects for insert to authenticated
with check (bucket_id = 'nq-evidence' and owner_id = (select auth.uid()::text)
            and case when (storage.foldername(name))[1] = 'ctr'
              then public.can_access_nq_ctr_evidence((storage.foldername(name))[2])
              else public.can_access_nq_evidence((storage.foldername(name))[1]) end);
