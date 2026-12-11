-- Nhiệm vụ thực hiện Nghị quyết theo dõi như nhiệm vụ thông thường ở Tab Nhiệm vụ (nguồn "Thực hiện Nghị quyết"):
-- đơn vị cập nhật tiến độ, nhật ký, báo cáo tuần, đề nghị kết thúc theo đúng cách nhập hiện có.
-- Tab Theo dõi Nghị quyết giữ hệ thống văn bản phân tầng (ld_van_ban) và thẩm định theo kỳ quý, năm, nhiệm kỳ.
-- ld_nhiem_vu, ld_bao_cao được chuyển sang ubkt_tasks; hai bảng giữ lại (không xóa dữ liệu) nhưng không còn dùng.

-- ---------- 1. Kỳ thẩm định: quý, năm, nhiệm kỳ ----------
alter table public.ld_ky_danh_gia add column if not exists loai_ky text not null default 'quy';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'ld_ky_danh_gia_loai_ky_check') then
    alter table public.ld_ky_danh_gia add constraint ld_ky_danh_gia_loai_ky_check check (loai_ky in ('quy','nam','nhiem_ky'));
  end if;
end $$;
alter table public.ld_ky_danh_gia alter column han_bao_cao drop not null;
drop index if exists public.ld_ky_mot_ky_mo;
create unique index if not exists ld_ky_mot_ky_mo_moi_loai on public.ld_ky_danh_gia(loai_ky) where trang_thai = 'mo';

-- ---------- 2. Hệ thống văn bản: tách văn bản Thành ủy ra khỏi trích yếu Nghị quyết ----------
do $$
declare
  r record; m text[]; d text[]; v_child uuid; v_loai text; v_coquan text;
begin
  for r in select * from public.ld_van_ban
           where cap = 'trung_uong' and trich_yeu like '%(Nội dung báo cáo gắn với việc thực hiện %'
  loop
    d := regexp_match(r.trich_yeu, '^[^(]*?ngày (\d{1,2})/(\d{1,2})/(\d{4})');
    v_coquan := (regexp_match(r.trich_yeu, '^[^(]* của (Bộ Chính trị|Ban Chấp hành Trung ương Đảng(?: khóa [IVXLC]+)?|Ban Bí thư) về '))[1];
    m := regexp_match(r.trich_yeu,
      '\(Nội dung báo cáo gắn với việc thực hiện ((Kế hoạch hành động|Chương trình hành động) số ([^,]+), ngày (\d{1,2})/(\d{1,2})/(\d{4}) của (Ban Thường vụ Thành ủy|Thành ủy)[^)]*)\)');
    update public.ld_van_ban set
      trich_yeu = btrim(split_part(r.trich_yeu, ' (Nội dung báo cáo', 1)),
      ngay = coalesce(ngay, case when d is null then null else make_date(d[3]::int, d[2]::int, d[1]::int) end),
      nam = coalesce(nam, case when d is null then null else d[3]::int end),
      co_quan = coalesce(co_quan, v_coquan)
    where id = r.id;
    if m is not null and not exists (select 1 from public.ld_van_ban c where c.parent_id = r.id and c.cap = 'thanh_uy') then
      v_loai := case when m[2] = 'Kế hoạch hành động' then 'ke_hoach' else 'chuong_trinh_hanh_dong' end;
      insert into public.ld_van_ban(parent_id, cap, loai, so_hieu, ngay, co_quan, trich_yeu, nhom, nam, thu_tu)
      values (r.id, 'thanh_uy', v_loai, btrim(m[3]), make_date(m[6]::int, m[5]::int, m[4]::int), m[7],
              btrim(regexp_replace(m[1], ', ngày', ' ngày')), r.nhom, m[6]::int, 1)
      on conflict do nothing
      returning id into v_child;
    end if;
  end loop;
end $$;

-- ---------- 3. Chuyển nhiệm vụ sang Tab Nhiệm vụ ----------
create or replace function private.ld_doc_label(p_vb public.ld_van_ban)
returns text language sql immutable set search_path = '' as $$
  select concat_ws(' ',
    case p_vb.loai when 'nghi_quyet' then 'Nghị quyết' when 'ket_luan' then 'Kết luận' when 'chi_thi' then 'Chỉ thị'
      when 'quy_dinh' then 'Quy định' when 'quyet_dinh' then 'Quyết định' when 'chuong_trinh_hanh_dong' then 'Chương trình hành động'
      when 'ke_hoach' then 'Kế hoạch' when 'nghi_quyet_nam' then 'Nghị quyết' when 'nghi_quyet_chuyen_de' then 'Nghị quyết'
      when 'chuong_trinh_cong_tac' then 'Chương trình công tác' when 'huong_dan' then 'Hướng dẫn' else 'Văn bản' end,
    'số', p_vb.so_hieu,
    case when p_vb.ngay is null then null else 'ngày ' || to_char(p_vb.ngay, 'DD/MM/YYYY') end,
    case when p_vb.co_quan is null then null else 'của ' || p_vb.co_quan end);
$$;
revoke all on function private.ld_doc_label(public.ld_van_ban) from public, anon;
grant execute on function private.ld_doc_label(public.ld_van_ban) to authenticated;

do $$
begin
  if to_regclass('public.ld_nhiem_vu') is null then return; end if;
  insert into public.ubkt_tasks(id, data)
  select n.id, jsonb_strip_nulls(jsonb_build_object(
      'id', n.id,
      'group', 'Thực hiện Nghị quyết',
      'type', 'nghị quyết',
      'doc', private.ld_doc_label(v),
      'trichYeu', coalesce(v.ten_ngan, v.trich_yeu),
      'conclusion', n.noi_dung,
      'unit', coalesce(n.don_vi_chu_tri, ''),
      'coUnits', to_jsonb(n.don_vi_phoi_hop),
      'coUnit', array_to_string(n.don_vi_phoi_hop, '; '),
      'deadline', coalesce(to_char(n.han, 'YYYY-MM-DD'), ''),
      'loaiNhiemVu', case when n.han is null then 'thuong_xuyen' else 'co_thoi_han' end,
      'canRaSoatLoai', false,
      'ldVanBanId', v.id::text,
      'chiTieu', case when n.loai = 'chi_tieu' then jsonb_build_object('mucTieu', n.muc_tieu, 'donViTinh', n.don_vi_tinh) end,
      'order', n.thu_tu,
      'result', coalesce(b.ket_qua, ''),
      'vanBanKetQua', b.van_ban,
      'status', case when b.id is null then 'chưa thực hiện' else 'đang thực hiện' end,
      'selfAssessment', case b.tu_danh_gia when 'hoan_thanh' then 'Hoàn thành' when 'cham' then 'Chậm tiến độ'
                          when 'dung_tien_do' then 'Đang thực hiện' else null end,
      'tinhTrangThucHien', case when b.id is null then 'chua_trien_khai' else 'dang_thuc_hien' end,
      'is_deleted', case when n.dang_theo_doi then null else true end))
  from public.ld_nhiem_vu n
  join public.ld_van_ban v on v.id = n.van_ban_id
  left join lateral (select * from public.ld_bao_cao x where x.nhiem_vu_id = n.id and x.don_vi is not distinct from n.don_vi_chu_tri
                     order by x.created_at desc limit 1) b on true
  on conflict (id) do nothing;
end $$;

create index if not exists ubkt_tasks_ld_van_ban_idx on public.ubkt_tasks((data->>'ldVanBanId')) where data ? 'ldVanBanId';

-- ---------- 4. Thẩm định gắn với nhiệm vụ của Tab Nhiệm vụ ----------
alter table public.ld_tham_dinh drop constraint if exists ld_tham_dinh_nhiem_vu_id_fkey;
alter table public.ld_tham_dinh add constraint ld_tham_dinh_nhiem_vu_id_fkey
  foreign key (nhiem_vu_id) references public.ubkt_tasks(id) on update cascade on delete cascade;

create or replace function private.ld_task_role(p_task_id text)
returns text language sql stable security definer set search_path = '' as $$
  select case
    when not (select private.is_approved_unit()) then null
    when private.normalize_unit_name(t.data->>'unit') = (select private.current_unit()) then 'chu_tri'
    when (select private.current_unit()) = any(private.task_co_units(t.data)) then 'phoi_hop'
  end
  from public.ubkt_tasks t where t.id = p_task_id and t.data ? 'ldVanBanId';
$$;
revoke all on function private.ld_task_role(text) from public, anon;
grant execute on function private.ld_task_role(text) to authenticated;

drop policy if exists ld_tham_dinh_read on public.ld_tham_dinh;
create policy ld_tham_dinh_read on public.ld_tham_dinh for select to authenticated
using ((select private.is_admin())
       or (private.ld_task_role(nhiem_vu_id) is not null
           and exists (select 1 from public.ld_ky_danh_gia k where k.id = ky_id and k.trang_thai = 'da_chot')));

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
    select private.normalize_unit_name(data->>'unit') into v_unit from public.ubkt_tasks
     where id = v_item->>'nhiem_vu_id' and data ? 'ldVanBanId';
    if not found then raise exception 'Không tìm thấy nhiệm vụ %.', v_item->>'nhiem_vu_id'; end if;
    insert into public.ld_tham_dinh(ky_id, nhiem_vu_id, muc, nhan_xet, don_vi, tham_dinh_boi, tham_dinh_luc)
    values (p_ky_id, v_item->>'nhiem_vu_id', v_item->>'muc', nullif(btrim(v_item->>'nhan_xet'),''), nullif(v_unit,''), (select auth.uid()), now())
    on conflict (ky_id, nhiem_vu_id) do update set muc = excluded.muc, nhan_xet = excluded.nhan_xet, don_vi = excluded.don_vi,
      tham_dinh_boi = excluded.tham_dinh_boi, tham_dinh_luc = excluded.tham_dinh_luc;
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

-- ---------- 5. VPĐU, UBKT thêm, sửa nhiệm vụ của một văn bản ----------
create or replace function private.ld_luu_nhiem_vu(p jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_vb public.ld_van_ban; v_id text := nullif(btrim(p->>'id'),''); v_old jsonb; v_data jsonb;
  v_unit text := nullif(private.normalize_unit_name(nullif(btrim(p->>'unit'),'')),'');
  v_co text[]; v_han date := nullif(p->>'deadline','')::date; v_loai text := coalesce(p->>'loai','nhiem_vu');
  v_n integer;
begin
  if not coalesce(private.is_admin(), false) then raise exception 'Chỉ VPĐU, UBKT được giao nhiệm vụ.'; end if;
  if nullif(btrim(p->>'conclusion'),'') is null then raise exception 'Chưa nhập nội dung nhiệm vụ.'; end if;
  if v_loai not in ('nhiem_vu','chi_tieu') then raise exception 'Loại nhiệm vụ không hợp lệ.'; end if;
  if v_loai = 'chi_tieu' and nullif(p->>'mucTieu','') is null then raise exception 'Chỉ tiêu phải có mục tiêu bằng số.'; end if;
  select coalesce(array_agg(distinct u order by u), '{}') into v_co
  from jsonb_array_elements_text(coalesce(p->'coUnits','[]')) raw, lateral (select private.normalize_unit_name(raw) u) x
  where u is not null and u <> '' and u is distinct from v_unit;

  if v_id is not null then
    select data into v_old from public.ubkt_tasks where id = v_id and data ? 'ldVanBanId';
  end if;
  select * into v_vb from public.ld_van_ban where id = coalesce((p->>'van_ban_id')::uuid, (v_old->>'ldVanBanId')::uuid);
  if not found then raise exception 'Không tìm thấy văn bản.'; end if;

  if v_old is null then
    if v_id is null then
      select count(*) + 1 into v_n from public.ubkt_tasks where data->>'ldVanBanId' = v_vb.id::text;
      v_id := 'NQ-' || upper(left(replace(v_vb.id::text,'-',''), 6)) || '-' || v_n;
      while exists (select 1 from public.ubkt_tasks where id = v_id) loop v_n := v_n + 1;
        v_id := 'NQ-' || upper(left(replace(v_vb.id::text,'-',''), 6)) || '-' || v_n; end loop;
    elsif exists (select 1 from public.ubkt_tasks where id = v_id) then
      raise exception 'Mã nhiệm vụ đã có.';
    elsif v_id !~ '^[A-Za-z0-9._-]{1,40}$' then
      raise exception 'Mã chỉ gồm chữ không dấu, số, dấu chấm, gạch.';
    end if;
    v_old := jsonb_build_object('id', v_id, 'group', 'Thực hiện Nghị quyết', 'type', 'nghị quyết', 'status', 'chưa thực hiện',
      'tinhTrangThucHien', 'chua_trien_khai', 'canRaSoatLoai', false, 'result', '',
      'order', (select count(*) + 1 from public.ubkt_tasks where data->>'ldVanBanId' = v_vb.id::text));
  end if;

  v_data := v_old || jsonb_build_object(
    'ldVanBanId', v_vb.id::text,
    'doc', private.ld_doc_label(v_vb),
    'trichYeu', coalesce(v_vb.ten_ngan, v_vb.trich_yeu),
    'conclusion', btrim(p->>'conclusion'),
    'unit', coalesce(v_unit, ''),
    'coUnits', to_jsonb(v_co),
    'coUnit', array_to_string(v_co, '; '),
    'deadline', coalesce(to_char(v_han, 'YYYY-MM-DD'), ''),
    'loaiNhiemVu', case when v_han is null then 'thuong_xuyen' else 'co_thoi_han' end,
    'chiTieu', case when v_loai = 'chi_tieu' then jsonb_build_object('mucTieu', (p->>'mucTieu')::numeric, 'donViTinh', nullif(btrim(p->>'donViTinh'),'')) else 'null'::jsonb end,
    'updatedAt', now());
  v_data := jsonb_strip_nulls(v_data);

  insert into public.ubkt_tasks(id, data) values (v_id, v_data)
  on conflict (id) do update set data = excluded.data;
  return v_data;
end;
$$;
create or replace function public.ld_luu_nhiem_vu(p jsonb)
returns jsonb language sql security invoker set search_path = '' as $$ select private.ld_luu_nhiem_vu(p); $$;
revoke all on function private.ld_luu_nhiem_vu(jsonb) from public, anon;
grant execute on function private.ld_luu_nhiem_vu(jsonb) to authenticated;
revoke all on function public.ld_luu_nhiem_vu(jsonb) from public, anon;
grant execute on function public.ld_luu_nhiem_vu(jsonb) to authenticated;

-- Khi sửa số hiệu, ngày, trích yếu văn bản: cập nhật cột Văn bản của các nhiệm vụ thuộc văn bản đó.
create or replace function private.ld_dong_bo_van_ban()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (new.so_hieu, new.ngay, new.co_quan, new.loai, new.ten_ngan, new.trich_yeu) is distinct from
     (old.so_hieu, old.ngay, old.co_quan, old.loai, old.ten_ngan, old.trich_yeu) then
    update public.ubkt_tasks set data = data || jsonb_build_object('doc', private.ld_doc_label(new), 'trichYeu', coalesce(new.ten_ngan, new.trich_yeu))
    where data->>'ldVanBanId' = new.id::text;
  end if;
  return new;
end;
$$;
revoke all on function private.ld_dong_bo_van_ban() from public, anon, authenticated;
drop trigger if exists ld_van_ban_dong_bo on public.ld_van_ban;
create trigger ld_van_ban_dong_bo after update on public.ld_van_ban for each row execute function private.ld_dong_bo_van_ban();

-- ---------- 6. Kho tệp: chỉ còn văn bản (vb-<mã>), kết quả nhiệm vụ dùng minh chứng của Tab Nhiệm vụ ----------
create or replace function public.can_access_ld_evidence(p_folder text)
returns boolean language sql stable security invoker set search_path = '' as $$
  select coalesce((select private.is_admin()), false)
    or (p_folder like 'vb-%' and exists (
          select 1 from public.ld_van_ban v
          where 'vb-' || v.id::text = p_folder and (select private.is_approved_unit())
            and (v.don_vi_xay_dung = (select private.current_unit())
                 or exists (select 1 from public.ld_van_ban p where p.id = v.parent_id and p.don_vi_xay_dung = (select private.current_unit())))));
$$;

-- ---------- 7. Nhắc báo cáo tổng hợp ----------
-- (1) nhiệm vụ theo thông báo kết luận, ý kiến chỉ đạo chưa báo cáo tiến độ tuần;
-- (2) nhiệm vụ thực hiện Nghị quyết chưa báo cáo tiến độ tuần;
-- (3) văn bản triển khai được giao xây dựng nhưng chưa ban hành.
create or replace function private.nhac_bao_cao_tong_hop(p_gui boolean default true)
returns table(don_vi text, nhiem_vu integer, nghi_quyet integer, chuong_trinh integer, nguoi_nhan integer)
language plpgsql security definer set search_path = '' as $$
declare
  v_local timestamp := now() at time zone 'Asia/Ho_Chi_Minh';
  v_week_start timestamptz := date_trunc('week', v_local) at time zone 'Asia/Ho_Chi_Minh';
  v_week_label text := to_char(date_trunc('week', v_local),'DD/MM')||'–'||to_char(date_trunc('week', v_local)+interval '6 days','DD/MM');
  v_day text := to_char(v_local,'YYYY-MM-DD');
begin
  if not coalesce(private.is_admin(), false) then
    raise exception 'Chỉ VPĐU, UBKT hoặc Quản trị được nhắc đơn vị báo cáo' using errcode='42501';
  end if;
  create temporary table if not exists pg_temp.nhac_tong_hop(dv text primary key, nv integer, nq integer, ct integer) on commit drop;
  truncate pg_temp.nhac_tong_hop;
  insert into pg_temp.nhac_tong_hop
  with cho as (
    select private.normalize_unit_name(t.data->>'unit') as dv, (t.data ? 'ldVanBanId') as la_nq
    from public.ubkt_tasks t
    where coalesce(nullif(t.data->>'mergedInto',''),'') = ''
      and lower(coalesce(t.data->>'is_deleted','false')) <> 'true'
      and nullif(btrim(t.data->>'unit'),'') is not null
      and coalesce(t.data->>'vpduAssessment','') not in ('Hoàn thành','Tạm dừng','Không hoàn thành')
      and coalesce(t.data->>'tinhTrangThucHien','') <> 'de_nghi_ket_thuc'
      and not exists (select 1 from public.task_progress_logs l where l.task_id = t.id and l.author_role = 'unit'
                        and l.entry_type in ('cap_nhat','de_nghi_ket_thuc') and l.created_at >= v_week_start)
  ), nv as (
    select dv, count(*) filter (where not la_nq)::integer as n, count(*) filter (where la_nq)::integer as q from cho group by dv
  ), ct as (
    select v.don_vi_xay_dung as dv, count(*)::integer as n
    from public.ld_van_ban v
    where v.dang_theo_doi and v.don_vi_xay_dung is not null
      and not exists (select 1 from public.ld_van_ban c where c.parent_id = v.id and c.cap = 'dang_uy_phuong')
    group by 1
  )
  select u.dv, coalesce(nv.n,0), coalesce(nv.q,0), coalesce(ct.n,0)
  from (select dv from nv union select dv from ct) u
  left join nv on nv.dv = u.dv left join ct on ct.dv = u.dv
  where u.dv is not null;

  if p_gui then
    insert into public.system_notifications(recipient_id,category,title,body,action_page,dedupe_key)
    select p.id, 'task-updates', 'Nhắc báo cáo tình hình thực hiện',
      'Đề nghị đơn vị báo cáo: ' || array_to_string(array_remove(array[
        case when h.nv > 0 then h.nv || ' nhiệm vụ chủ trì theo thông báo kết luận, ý kiến chỉ đạo chưa báo cáo tiến độ tuần ' || v_week_label end,
        case when h.nq > 0 then h.nq || ' nhiệm vụ thực hiện Nghị quyết chưa báo cáo tiến độ tuần ' || v_week_label end,
        case when h.ct > 0 then h.ct || ' văn bản triển khai được giao xây dựng chưa ban hành' end
      ], null), '; ') || '.',
      case when h.nv > 0 or h.nq > 0 then 'nhac-bao-cao-tuan' else 'resolutions' end,
      'nhac-bao-cao-tong-hop-' || h.dv || '-' || v_day
    from pg_temp.nhac_tong_hop h
    join public.user_profiles p on p.role = 'unit' and p.approval_status = 'approved' and p.is_active
     and private.normalize_unit_name(p.unit_name) = h.dv
    on conflict do nothing;
    insert into public.ubkt_audit_logs(id,data)
    values('nhac-bao-cao-'||gen_random_uuid()::text, jsonb_build_object('time',now(),'action','Nhắc đơn vị báo cáo tình hình thực hiện',
      'details','Tuần '||v_week_label,'actor',auth.uid()));
  end if;
  return query
  select h.dv, h.nv, h.nq, h.ct,
    (select count(*)::integer from public.user_profiles p
      where p.role = 'unit' and p.approval_status = 'approved' and p.is_active and private.normalize_unit_name(p.unit_name) = h.dv)
  from pg_temp.nhac_tong_hop h order by h.dv;
end;
$$;

-- ---------- 8. Ngừng dùng luồng cũ (giữ bảng, không xóa dữ liệu) ----------
revoke all on public.ld_nhiem_vu, public.ld_bao_cao from authenticated;
do $$
declare f text;
begin
  foreach f in array array['public.ld_cap_nhat(jsonb)','private.ld_cap_nhat(jsonb)','public.ld_danh_gia_bao_cao(uuid, text, text)',
    'private.ld_danh_gia_bao_cao(uuid, text, text)','public.ld_nhap_google_sheets()','private.ld_nhap_google_sheets()'] loop
    if to_regprocedure(f) is not null then execute format('revoke all on function %s from public, anon, authenticated', f); end if;
  end loop;
end $$;
