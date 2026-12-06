begin;

alter table public.task_progress_logs
  add column if not exists entry_type text not null default 'cap_nhat',
  add column if not exists han_che text,
  add column if not exists kien_nghi text,
  add column if not exists van_ban_so text,
  add column if not exists van_ban_ngay date,
  add column if not exists van_ban_trich_yeu text,
  add column if not exists author_role text,
  add column if not exists author_position text,
  add column if not exists corrects_log_id uuid references public.task_progress_logs(id),
  add column if not exists ky_bao_cao text;

do $$
begin
  if not exists (select 1 from pg_constraint where conrelid='public.task_progress_logs'::regclass and conname='task_progress_logs_v21_check') then
    alter table public.task_progress_logs add constraint task_progress_logs_v21_check check (
      entry_type in ('giao','cap_nhat','de_nghi_ket_thuc','tra_lai','tham_dinh','gia_han','tam_dung','chi_dao','phan_hoi','phoi_hop','dinh_chinh')
      and (ky_bao_cao is null or ky_bao_cao ~ '^[0-9]{4}-(0[1-9]|1[0-2]|Q[1-4])$')
      and (entry_type <> 'de_nghi_ket_thuc' or (nullif(btrim(van_ban_so),'') is not null and van_ban_ngay is not null))
      and (entry_type <> 'dinh_chinh' or corrects_log_id is not null)
    );
  end if;
end;
$$;

create or replace function private.stamp_task_progress_author()
returns trigger language plpgsql security definer set search_path='' as $$
declare
  actor public.user_profiles%rowtype;
begin
  select * into actor from public.user_profiles where id=auth.uid() and is_active and approval_status='approved';
  if not found or new.author_id is distinct from actor.id then
    raise exception 'Không có quyền ghi nhật ký' using errcode='42501';
  end if;
  new.author_role:=actor.role;
  new.author_position:=actor.position_title;
  new.author_name:=coalesce(nullif(actor.full_name,''),actor.unit_name,'Tài khoản');
  new.created_at:=now();
  if new.entry_type='tam_dung' and actor.role not in ('admin','vpdu') then
    raise exception 'Chỉ Quản trị hoặc VPĐU được tạm dừng nhiệm vụ' using errcode='42501';
  end if;
  if new.ky_bao_cao is null and new.entry_type in ('gia_han','tra_lai','tam_dung','giao') then
    new.ky_bao_cao:=to_char(now() at time zone 'Asia/Ho_Chi_Minh','YYYY-MM');
  end if;
  if new.corrects_log_id is not null and not exists (
    select 1 from public.task_progress_logs original
    where original.id=new.corrects_log_id and original.task_id=new.task_id and original.author_id=actor.id
  ) then raise exception 'Chỉ đính chính mục đã ghi của cùng nhiệm vụ' using errcode='42501'; end if;
  return new;
end;
$$;
revoke all on function private.stamp_task_progress_author() from public, anon, authenticated;
drop trigger if exists stamp_task_progress_author on public.task_progress_logs;
create trigger stamp_task_progress_author before insert on public.task_progress_logs
for each row execute function private.stamp_task_progress_author();

drop policy if exists task_progress_logs_append_scope on public.task_progress_logs;
create policy task_progress_logs_append_scope on public.task_progress_logs for insert to authenticated
with check (
  author_id=(select auth.uid()) and (
    ((select private.is_admin()) and entry_type in ('giao','cap_nhat','de_nghi_ket_thuc','tra_lai','tham_dinh','gia_han','tam_dung','chi_dao','phan_hoi','dinh_chinh'))
    or ((select private.is_approved_unit()) and exists (
      select 1 from public.ubkt_tasks t where t.id=task_id
      and (
        (entry_type in ('cap_nhat','de_nghi_ket_thuc','phan_hoi','dinh_chinh') and private.normalize_unit_name(t.data->>'unit')=(select private.current_unit()))
        or (entry_type in ('phoi_hop','phan_hoi') and private.normalize_unit_name(t.data->>'coUnit')=(select private.current_unit()))
      )
    ))
  )
);
revoke update, delete on public.task_progress_logs from authenticated, anon;

create or replace function private.sync_task_progress_snapshot()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.entry_type='cap_nhat' then
    update public.ubkt_tasks t set data=t.data || jsonb_build_object(
      'latestProgressSummary',new.content,'latestProgressAt',new.created_at,'latestProgressAuthor',new.author_name,
      'latestProgressUnit',coalesce((select unit_name from public.user_profiles where id=new.author_id),t.data->>'unit'),
      'selfAssessment',coalesce(new.self_assessment,t.data->>'selfAssessment','Chưa tự đánh giá'),
      'lastReportedPeriod',coalesce(new.ky_bao_cao,t.data->>'lastReportedPeriod'),
      'kyDaBaoCao',coalesce(nullif(t.data->'kyDaBaoCao','null'::jsonb),'{}'::jsonb) ||
        case when new.ky_bao_cao is null then '{}'::jsonb else jsonb_build_object(new.ky_bao_cao,true) end
    ),updated_at=now() where t.id=new.task_id;
  elsif new.entry_type='tra_lai' then
    update public.ubkt_tasks set data=data||jsonb_build_object('soLanTraLai',
      (select count(*) from public.task_progress_logs where task_id=new.task_id and entry_type='tra_lai')),updated_at=now()
    where id=new.task_id;
  elsif new.entry_type='tam_dung' then
    update public.ubkt_tasks set data=data||jsonb_build_object('vpduAssessment','Tạm dừng','lyDoTamDung',new.content),updated_at=now()
    where id=new.task_id;
  elsif new.entry_type='chi_dao' then
    insert into public.system_notifications(recipient_id,category,title,body,action_page,dedupe_key)
    select p.id,'task-updates','Có ý kiến chỉ đạo',left(new.content,250),'#nhiem-vu/'||new.task_id,'chi-dao-'||new.id
    from public.user_profiles p join public.ubkt_tasks t on t.id=new.task_id
    where p.role='unit' and p.approval_status='approved' and p.is_active
    and private.normalize_unit_name(p.unit_name) in (private.normalize_unit_name(t.data->>'unit'),private.normalize_unit_name(t.data->>'coUnit'))
    on conflict do nothing;
  end if;
  return new;
end;
$$;
revoke all on function private.sync_task_progress_snapshot() from public, anon, authenticated;

-- Entry and task status update run in the same transaction. The entry must be the caller's own.
create or replace function private.set_report_status(p_log_id uuid,p_status text)
returns void language plpgsql security definer set search_path='' as $$
begin
  if p_status not in ('chua_trien_khai','dang_thuc_hien','de_nghi_ket_thuc') or p_status is null then
    raise exception 'Tình trạng thực hiện không hợp lệ';
  end if;
  update public.ubkt_tasks t set data=t.data||jsonb_build_object('tinhTrangThucHien',p_status),updated_at=now()
  from public.task_progress_logs l where l.id=p_log_id and l.author_id=auth.uid() and l.task_id=t.id
  and l.created_at=transaction_timestamp()
  and ((l.entry_type='de_nghi_ket_thuc' and p_status='de_nghi_ket_thuc') or (l.entry_type='cap_nhat' and p_status<>'de_nghi_ket_thuc'));
  if not found then raise exception 'Không có quyền chốt tình trạng từ mục này' using errcode='42501'; end if;
end;
$$;
create or replace function public.report_task_progress(p_entry jsonb,p_status text default null)
returns public.task_progress_logs language plpgsql security invoker set search_path='' as $$
declare e public.task_progress_logs;
begin
  insert into public.task_progress_logs(task_id,author_id,author_name,entry_type,content,reporting_period,ky_bao_cao,
    han_che,kien_nghi,van_ban_so,van_ban_ngay,van_ban_trich_yeu,evidence_path,evidence_name,evidence_url,corrects_log_id)
  values(p_entry->>'task_id',auth.uid(),'',coalesce(p_entry->>'entry_type','cap_nhat'),p_entry->>'content',
    coalesce(p_entry->>'ky_bao_cao',to_char(now() at time zone 'Asia/Ho_Chi_Minh','YYYY-MM')),p_entry->>'ky_bao_cao',
    p_entry->>'han_che',p_entry->>'kien_nghi',p_entry->>'van_ban_so',nullif(p_entry->>'van_ban_ngay','')::date,p_entry->>'van_ban_trich_yeu',
    p_entry->>'evidence_path',p_entry->>'evidence_name',p_entry->>'evidence_url',nullif(p_entry->>'corrects_log_id','')::uuid)
  returning * into e;
  if p_status is not null then perform private.set_report_status(e.id,p_status); end if;
  return e;
end;
$$;

create or replace function private.review_task_extension(p_request_id uuid,p_decision text,p_note text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  r public.task_update_requests%rowtype;
  t public.ubkt_tasks%rowtype;
  d jsonb;
  next_date date;
begin
  if not exists(select 1 from public.user_profiles where id=auth.uid() and role='admin' and approval_status='approved' and is_active)
    then raise exception 'Chỉ Quản trị được duyệt gia hạn' using errcode='42501'; end if;
  if p_decision not in ('approved','rejected') or p_decision is null then raise exception 'Quyết định không hợp lệ'; end if;
  if p_decision='rejected' and nullif(btrim(p_note),'') is null then raise exception 'Đề nghị nhập lý do trả lại'; end if;
  select * into r from public.task_update_requests where id=p_request_id for update;
  if not found or r.status <> 'pending' or r.proposed_data->>'loai' is distinct from 'gia_han'
    then raise exception 'Không có đề nghị gia hạn đang chờ duyệt'; end if;
  if p_decision='approved' then
    select * into t from public.ubkt_tasks where id=r.task_id for update;
    if not found then raise exception 'Không tìm thấy nhiệm vụ'; end if;
    if coalesce(r.proposed_data->>'han_moi','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
      or nullif(btrim(r.proposed_data->>'ly_do'),'') is null then raise exception 'Hạn mới hoặc lý do không hợp lệ'; end if;
    next_date:=(r.proposed_data->>'han_moi')::date;
    if nullif(t.data->>'deadline','') is null or next_date<= (t.data->>'deadline')::date then raise exception 'Hạn mới phải sau hạn hiện hành'; end if;
    d:=t.data;
    if nullif(d->>'hanBanDau','') is null then d:=d||jsonb_build_object('hanBanDau',d->>'deadline'); end if;
    d:=d||jsonb_build_object('deadline',next_date,'lichSuGiaHan',
      case when jsonb_typeof(d->'lichSuGiaHan')='array' then d->'lichSuGiaHan' else '[]'::jsonb end ||
      jsonb_build_array(jsonb_build_object('deNghiId',r.id,'tu',d->>'deadline','den',next_date,'lyDo',r.proposed_data->>'ly_do','nguoiDuyet',auth.uid(),'luc',now())));
    update public.ubkt_tasks set data=d,updated_at=now() where id=t.id;
    insert into public.task_progress_logs(task_id,author_id,author_name,entry_type,content,reporting_period)
    values(t.id,auth.uid(),'','gia_han','Gia hạn đến '||to_char(next_date,'DD/MM/YYYY')||'. '||(r.proposed_data->>'ly_do'),
      to_char(now() at time zone 'Asia/Ho_Chi_Minh','YYYY-MM'));
  end if;
  update public.task_update_requests set status=p_decision,review_note=p_note,reviewed_by=auth.uid(),reviewed_at=now()
  where id=r.id returning * into r;
  return to_jsonb(r);
end;
$$;
create or replace function public.review_task_extension(p_request_id uuid,p_decision text,p_note text default null)
returns jsonb language sql security invoker set search_path='' as $$
  select private.review_task_extension(p_request_id,p_decision,p_note);
$$;

-- Legacy review must not bypass the extension write or the stricter role.
create or replace function private.guard_extension_review()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  if old.proposed_data->>'loai'='gia_han' and new.status is distinct from old.status then
    if not exists(select 1 from public.user_profiles where id=auth.uid() and role='admin' and approval_status='approved' and is_active)
      then raise exception 'Chỉ Quản trị được duyệt gia hạn' using errcode='42501'; end if;
    if new.status='approved' and not exists (
      select 1 from public.ubkt_tasks t cross join lateral jsonb_array_elements(
        case when jsonb_typeof(t.data->'lichSuGiaHan')='array' then t.data->'lichSuGiaHan' else '[]'::jsonb end
      ) h where t.id=old.task_id and h->>'deNghiId'=old.id::text
    ) then raise exception 'Đề nghị sử dụng chức năng duyệt gia hạn'; end if;
  end if;
  if new.status='rejected' and old.status='pending' then
    insert into public.task_progress_logs(task_id,author_id,author_name,entry_type,content,reporting_period)
    values(new.task_id,auth.uid(),'','tra_lai',coalesce(nullif(btrim(new.review_note),''),'Trả lại đề nghị'),
      to_char(now() at time zone 'Asia/Ho_Chi_Minh','YYYY-MM'));
  end if;
  return new;
end;
$$;
revoke all on function private.guard_extension_review() from public,anon,authenticated;
drop trigger if exists guard_extension_review on public.task_update_requests;
create trigger guard_extension_review before update of status on public.task_update_requests
for each row execute function private.guard_extension_review();

create or replace function public.unit_set_task_deadline(p_task_id text,p_deadline text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare t public.ubkt_tasks%rowtype; v_unit text:=private.current_unit(); d date; today text:=to_char(now() at time zone 'Asia/Ho_Chi_Minh','YYYY-MM-DD');
begin
  if not private.is_approved_unit() or v_unit is null then raise exception 'Chỉ đơn vị được phép đặt thời hạn' using errcode='42501'; end if;
  select * into t from public.ubkt_tasks where id=p_task_id for update;
  if not found or private.normalize_unit_name(t.data->>'unit') is distinct from v_unit
    then raise exception 'Nhiệm vụ không thuộc đơn vị' using errcode='42501'; end if;
  if nullif(btrim(t.data->>'deadline'),'') is not null then raise exception 'Nhiệm vụ đã có thời hạn. Đề nghị gửi đề nghị gia hạn.'; end if;
  if t.data->>'loaiNhiemVu'='thuong_xuyen' then raise exception 'Nhiệm vụ thường xuyên không có hạn kết thúc'; end if;
  if coalesce(p_deadline,'') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then raise exception 'Đề nghị nhập thời hạn hợp lệ'; end if;
  d:=p_deadline::date;
  update public.ubkt_tasks set data=data||jsonb_build_object('deadline',d,'updatedAt',today),updated_at=now() where id=p_task_id;
  insert into public.ubkt_audit_logs(id,data) values('unit-deadline-'||gen_random_uuid(),
    jsonb_build_object('time',now(),'action','Đơn vị đặt thời hạn','doc',t.data->>'doc','unit',v_unit,'details',d,'actor',auth.uid()));
  return jsonb_build_object('id',p_task_id,'deadline',d,'updatedAt',today);
end;
$$;

create table if not exists public.ubkt_period_snapshots (
  id uuid primary key default gen_random_uuid(), ky text not null unique check (ky ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  created_by uuid not null default auth.uid(), created_at timestamptz not null default now(), data jsonb not null
);
alter table public.ubkt_period_snapshots enable row level security;
drop policy if exists period_snapshot_read on public.ubkt_period_snapshots;
create policy period_snapshot_read on public.ubkt_period_snapshots for select to authenticated using ((select private.is_admin()));
drop policy if exists period_snapshot_create on public.ubkt_period_snapshots;
create policy period_snapshot_create on public.ubkt_period_snapshots for insert to authenticated with check ((select private.is_admin()) and created_by=(select auth.uid()));
revoke all on public.ubkt_period_snapshots from public,anon,authenticated;
grant select on public.ubkt_period_snapshots to authenticated;
-- Insert goes through the RPC so clients cannot supply arbitrary totals.
create or replace function private.close_task_period(p_ky text)
returns public.ubkt_period_snapshots language plpgsql security definer set search_path='' as $$
declare row_out public.ubkt_period_snapshots;
begin
  if not private.is_admin() then raise exception 'Không có quyền chốt kỳ' using errcode='42501'; end if;
  if p_ky is null or p_ky !~ '^[0-9]{4}-(0[1-9]|1[0-2])$' then raise exception 'Kỳ báo cáo không hợp lệ'; end if;
  with src as (
    select coalesce(nullif(private.normalize_unit_name(data->>'unit'),''),'Chưa phân công') unit,data,
      to_char(now() at time zone 'Asia/Ho_Chi_Minh','YYYY-MM-DD') today,
      to_char((now() at time zone 'Asia/Ho_Chi_Minh')::date-30,'YYYY-MM-DD') stale_before,
      coalesce(nullif(left(data->>'latestProgressAt',10),''), nullif(left(data->>'createdAt',10),''),
        nullif(left(data->>'date',10),''), nullif(left(data->>'meet',10),''),
        to_char(created_at at time zone 'Asia/Ho_Chi_Minh','YYYY-MM-DD')) last_update
    from public.ubkt_tasks where coalesce(lower(data->>'is_deleted'),'false')<>'true'
  ), stats as (
    select unit,count(*) filter(where data->>'loaiNhiemVu' is distinct from 'thuong_xuyen') total,
      count(*) filter(where data->>'loaiNhiemVu' is distinct from 'thuong_xuyen' and data->>'vpduAssessment'='Hoàn thành') done,
      count(*) filter(where data->>'loaiNhiemVu' is distinct from 'thuong_xuyen' and data->>'vpduAssessment' in ('Trễ hạn','Không hoàn thành')) late,
      count(*) filter(where data->>'loaiNhiemVu' is distinct from 'thuong_xuyen' and data->>'vpduAssessment'='Tạm dừng') paused,
      count(*) filter(where data->>'loaiNhiemVu' is distinct from 'thuong_xuyen' and coalesce(nullif(data->>'vpduAssessment',''),'Chưa thẩm định')='Chưa thẩm định') unappraised,
      count(*) filter(where data->>'loaiNhiemVu' is distinct from 'thuong_xuyen' and nullif(btrim(data->>'deadline'),'') is null) "noDeadline",
      count(*) filter(where data->>'loaiNhiemVu' is distinct from 'thuong_xuyen'
        and data->>'deadline' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' and data->>'deadline'<today
        and coalesce(data->>'vpduAssessment','') not in ('Hoàn thành','Tạm dừng')) overdue,
      count(*) filter(where (data->>'loaiNhiemVu'='thuong_xuyen'
        or (data->>'tinhTrangThucHien'='dang_thuc_hien' and coalesce(data->>'vpduAssessment','') not in ('Hoàn thành','Tạm dừng','Không hoàn thành')))
        and last_update ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' and last_update<stale_before) stale,
      count(*) filter(where data->>'loaiNhiemVu'='thuong_xuyen') recurring,
      count(*) filter(where data->>'loaiNhiemVu'='thuong_xuyen' and (data->'kyDaBaoCao' ? p_ky or data->>'lastReportedPeriod'=p_ky)) reported,
      count(*) filter(where jsonb_typeof(data->'lichSuGiaHan')='array' and data->'lichSuGiaHan'<>'[]'::jsonb) extended,
      coalesce(sum(case when data->>'soLanTraLai' ~ '^[0-9]{1,9}$' then (data->>'soLanTraLai')::bigint else 0 end),0) returned
    from src group by grouping sets ((unit),())
  ), payload as (
    select jsonb_build_object('units',coalesce(jsonb_agg(to_jsonb(stats) order by unit) filter(where unit is not null),'[]'::jsonb),
      'totals',coalesce((jsonb_agg(to_jsonb(stats)) filter(where unit is null))->0,'{}'::jsonb)) data from stats
  )
  insert into public.ubkt_period_snapshots(ky,created_by,data) select p_ky,auth.uid(),data from payload returning * into row_out;
  return row_out;
end;
$$;
create or replace function public.close_task_period(p_ky text)
returns public.ubkt_period_snapshots language sql security invoker set search_path='' as $$
  select private.close_task_period(p_ky);
$$;

create or replace function private.assess_task_period(p_task_id text,p_ky text,p_value text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare d jsonb;
begin
  if not private.is_admin() then raise exception 'Không có quyền thẩm định' using errcode='42501'; end if;
  if p_ky is null or p_ky !~ '^[0-9]{4}-(0[1-9]|1[0-2])$' or p_value is null or p_value not in ('Đạt','Chưa đạt')
    then raise exception 'Kỳ hoặc kết quả thẩm định không hợp lệ'; end if;
  update public.ubkt_tasks set data=data||jsonb_build_object('danhGiaKy',
    coalesce(nullif(data->'danhGiaKy','null'::jsonb),'{}'::jsonb)||jsonb_build_object(p_ky,p_value)),updated_at=now()
  where id=p_task_id and data->>'loaiNhiemVu'='thuong_xuyen' returning data into d;
  if not found then raise exception 'Không tìm thấy nhiệm vụ thường xuyên'; end if;
  insert into public.task_progress_logs(task_id,author_id,author_name,entry_type,content,reporting_period,ky_bao_cao)
  values(p_task_id,auth.uid(),'','tham_dinh',p_value,p_ky,p_ky);
  return d;
end;
$$;
create or replace function public.assess_task_period(p_task_id text,p_ky text,p_value text)
returns jsonb language sql security invoker set search_path='' as $$
  select private.assess_task_period(p_task_id,p_ky,p_value);
$$;

create or replace function private.review_task_types(p_ids text[])
returns integer language plpgsql security definer set search_path='' as $$
declare n integer;
begin
  if not private.is_admin() then raise exception 'Không có quyền rà soát' using errcode='42501'; end if;
  update public.ubkt_tasks set data=data||jsonb_build_object('canRaSoatLoai',false),updated_at=now()
  where id=any(p_ids) and data->>'canRaSoatLoai'='true';
  get diagnostics n=row_count;
  return n;
end;
$$;
create or replace function public.review_task_types(p_ids text[])
returns integer language sql security invoker set search_path='' as $$
  select private.review_task_types(p_ids);
$$;

grant usage on schema private to authenticated;
revoke all on function private.set_report_status(uuid,text),public.report_task_progress(jsonb,text),
 private.review_task_extension(uuid,text,text),public.review_task_extension(uuid,text,text),
 private.close_task_period(text),public.close_task_period(text),
 private.assess_task_period(text,text,text),public.assess_task_period(text,text,text),
 private.review_task_types(text[]),public.review_task_types(text[]),public.unit_set_task_deadline(text,text) from public,anon;
grant execute on function private.set_report_status(uuid,text),public.report_task_progress(jsonb,text),
 private.review_task_extension(uuid,text,text),public.review_task_extension(uuid,text,text),
 private.close_task_period(text),public.close_task_period(text),
 private.assess_task_period(text,text,text),public.assess_task_period(text,text,text),
 private.review_task_types(text[]),public.review_task_types(text[]),public.unit_set_task_deadline(text,text) to authenticated;

-- Nhiệm vụ đã được VPĐU thẩm định Hoàn thành giữ là "có thời hạn" để không làm thay đổi số liệu đã báo cáo.
-- Chỉ nhiệm vụ chưa hoàn thành, không có hạn hoặc dài hạn/nhiệm kỳ mới tạm xếp "thường xuyên" và chờ rà soát.
update public.ubkt_tasks set data=data||jsonb_build_object(
  'loaiNhiemVu',case when coalesce(data->>'vpduAssessment','')<>'Hoàn thành'
      and (nullif(btrim(data->>'deadline'),'') is null or data->>'horizon'='dài hạn/nhiệm kỳ') then 'thuong_xuyen' else 'co_thoi_han' end,
  'canRaSoatLoai',coalesce(data->>'vpduAssessment','')<>'Hoàn thành'
      and (nullif(btrim(data->>'deadline'),'') is null or coalesce(data->>'horizon','')='dài hạn/nhiệm kỳ'),
  'tinhTrangThucHien',case data->>'status' when 'hoàn thành' then 'de_nghi_ket_thuc' when 'chưa thực hiện' then 'chua_trien_khai' else 'dang_thuc_hien' end
) where data->>'loaiNhiemVu' is null;

commit;
