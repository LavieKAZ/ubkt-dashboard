begin;

create table public.task_change_logs (
  id bigint generated always as identity primary key,
  task_id text not null,
  changed_by uuid default auth.uid(),
  changed_role text,
  changed_at timestamptz not null default now(),
  field text not null,
  old_value jsonb,
  new_value jsonb,
  reason text
);
create index task_change_logs_task_date_idx on public.task_change_logs(task_id, changed_at desc);
alter table public.task_change_logs enable row level security;
revoke all on public.task_change_logs from public, anon, authenticated;
grant select on public.task_change_logs to authenticated;

create policy task_change_logs_read_scope on public.task_change_logs
for select to authenticated using (
  (select private.is_admin()) or (
    (select private.is_approved_unit()) and exists (
      select 1 from public.ubkt_tasks task
      where task.id=task_change_logs.task_id and (
        private.normalize_unit_name(task.data->>'unit')=(select private.current_unit())
        or private.is_task_partner(task.data)
      )
    )
  )
);

create policy ubkt_tasks_vpdu_core_update on public.ubkt_tasks
for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

-- Invoker semantics are intentional. Existing SECURITY DEFINER RPCs update as their
-- owner, so their assessment, extension and progress updates bypass the direct-client guard.
create function private.guard_task_core_update()
returns trigger language plpgsql set search_path = '' as $$
declare
  allowed constant text[] := array['doc','conclusion','summary','task','unit','coUnits','coUnit','loaiNhiemVu','deadline','date','group','giaoSongSong','updatedAt','_changeReason'];
  reason text := nullif(btrim(new.data->>'_changeReason'),'');
begin
  if current_user='authenticated' and private.is_admin() and not private.is_full_admin() then
    if new.id is distinct from old.id or (new.data - allowed) is distinct from (old.data - allowed) then
      raise exception 'VPĐU chỉ được điều chỉnh thông tin giao nhiệm vụ.';
    end if;
    if old.data->>'vpduAssessment'='Hoàn thành' and old.data->>'loaiNhiemVu' is distinct from 'thuong_xuyen' and (new.data-'_changeReason'-'updatedAt') is distinct from (old.data-'_changeReason'-'updatedAt') then
      raise exception 'Nhiệm vụ đã thẩm định hoàn thành, liên hệ UBKT để điều chỉnh';
    end if;
    if reason is null and (
      exists(select 1 from unnest(array['conclusion','unit','deadline','loaiNhiemVu']) as f(key)
        where new.data->f.key is distinct from old.data->f.key)
      or not private.task_co_units(old.data) <@ private.task_co_units(new.data)
    ) and exists(select 1 from public.task_progress_logs p where p.task_id=old.id and p.author_role='unit') then
      raise exception 'Cần nhập lý do điều chỉnh nhiệm vụ đã có cập nhật của đơn vị.';
    end if;
  end if;
  perform set_config('app.task_change_'||md5(new.id),coalesce(reason,''),true);
  new.data := new.data - '_changeReason';
  return new;
end;
$$;

create function private.log_task_core_changes()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  fields constant text[] := array['doc','conclusion','summary','task','unit','coUnits','coUnit','loaiNhiemVu','deadline','date','group','giaoSongSong','mergedInto'];
  reason text := nullif(current_setting('app.task_change_'||md5(new.id),true),'');
  actor_role text := (select role from public.user_profiles where id=auth.uid());
  actor_label text;
  units text[];
begin
  perform set_config('app.task_change_'||md5(new.id),'',true);
  insert into public.task_change_logs(task_id,changed_by,changed_role,field,old_value,new_value,reason)
  select new.id,auth.uid(),actor_role,f.key,old.data->f.key,new.data->f.key,reason
  from unnest(fields) f(key)
  where old.data->f.key is distinct from new.data->f.key;

  if (old.data->'unit' is distinct from new.data->'unit'
    or old.data->'deadline' is distinct from new.data->'deadline'
    or old.data->'loaiNhiemVu' is distinct from new.data->'loaiNhiemVu')
    and exists(select 1 from public.task_progress_logs p where p.task_id=new.id) then
    actor_label := case actor_role when 'vpdu' then 'Văn phòng Đảng ủy' when 'ubkt' then 'Ủy ban Kiểm tra'
      when 'unit' then 'Đơn vị' when 'admin' then 'Quản trị' else 'Hệ thống' end;
    units := array[private.normalize_unit_name(old.data->>'unit'),private.normalize_unit_name(new.data->>'unit')]
      ||private.task_co_units(old.data)||private.task_co_units(new.data);
    insert into public.system_notifications(recipient_id,category,title,body,action_page,dedupe_key)
    select p.id,'task-updates','Điều chỉnh thông tin nhiệm vụ',
      concat_ws(' ',actor_label,'điều chỉnh nhiệm vụ',coalesce(new.data->>'doc',new.data->>'docFull'),
        case when old.data->'deadline' is distinct from new.data->'deadline' then
          concat('từ thời hạn ',coalesce(nullif(old.data->>'deadline',''),'—'),' thành ',coalesce(nullif(new.data->>'deadline',''),'—'),'.')
        else 'về phân công hoặc loại nhiệm vụ.' end),
      '#nhiem-vu/'||new.id,'dieu-chinh-'||new.id||'-'||extract(epoch from statement_timestamp())::text
    from public.user_profiles p
    where p.role='unit' and p.approval_status='approved' and p.is_active
      and private.normalize_unit_name(p.unit_name)=any(units)
    on conflict do nothing;
  end if;
  -- The existing notify_task_partner_assignment trigger also sees this UPDATE and
  -- sends assignment notices for added partners using its per-unit dedupe key.
  return new;
end;
$$;

revoke all on function private.guard_task_core_update() from public, anon, authenticated;
revoke all on function private.log_task_core_changes() from public, anon, authenticated;

create trigger guard_task_core_update before update on public.ubkt_tasks
for each row execute function private.guard_task_core_update();
create trigger log_task_core_changes after update on public.ubkt_tasks
for each row execute function private.log_task_core_changes();

create function public.resolve_task_lead_duplicates(p_ids text[], p_lead text default null)
returns setof public.ubkt_tasks
language plpgsql security definer set search_path = '' as $$
declare
  selected_count integer;
  document_count integer;
  unit_count integer;
  group_id text;
  lead_unit text;
  partners text[];
begin
  if not private.is_full_admin() then raise exception 'Chỉ Quản trị và UBKT được rà soát trùng chủ trì.'; end if;
  if coalesce(cardinality(p_ids),0)<2 then raise exception 'Cần chọn ít nhất hai dòng.'; end if;
  perform 1 from public.ubkt_tasks where id=any(p_ids) order by id for update;
  select count(*),count(distinct regexp_replace(lower(coalesce(data->>'doc',data->>'docFull','')),'[^[:alnum:]]','','g')),
    count(distinct private.normalize_unit_name(data->>'unit'))
  into selected_count,document_count,unit_count
  from public.ubkt_tasks where id=any(p_ids) and nullif(data->>'mergedInto','') is null
    and nullif(data->>'giaoSongSong','') is null and coalesce(data->>'is_deleted','false')<>'true';
  if selected_count<>cardinality(p_ids) or document_count<>1 or unit_count<2 then
    raise exception 'Nhóm đã thay đổi, vui lòng làm mới danh sách.';
  end if;
  if p_lead is null then
    group_id := gen_random_uuid()::text;
    return query update public.ubkt_tasks set data=data||jsonb_build_object('giaoSongSong',group_id),updated_at=now()
      where id=any(p_ids) returning *;
    return;
  end if;
  if not p_lead=any(p_ids) then raise exception 'Dòng chủ trì phải thuộc nhóm.'; end if;
  if exists(
    select 1 from public.ubkt_tasks t where t.id=any(p_ids) and t.id<>p_lead and
      (nullif(btrim(coalesce(t.data->>'result','')),'') is not null
        or nullif(btrim(coalesce(t.data->>'latestProgressSummary','')),'') is not null
        or coalesce(t.data->>'vpduAssessment','Chưa thẩm định')<>'Chưa thẩm định'
        or exists(select 1 from public.task_progress_logs p where p.task_id=t.id))
  ) then
    raise exception 'Dòng đã có cập nhật, chỉ giữ dạng giao song song.';
  end if;
  select private.normalize_unit_name(data->>'unit') into lead_unit from public.ubkt_tasks where id=p_lead;
  select coalesce(array_agg(distinct selected.unit order by selected.unit),'{}') into partners
  from public.ubkt_tasks t cross join lateral unnest(array[private.normalize_unit_name(t.data->>'unit')]||private.task_co_units(t.data)) as selected(unit)
  where t.id=any(p_ids) and selected.unit<>lead_unit;
  return query update public.ubkt_tasks set data=case when id=p_lead then
      data||jsonb_build_object('coUnits',partners,'coUnit',array_to_string(partners,'; '))
      else data||jsonb_build_object('mergedInto',p_lead) end,updated_at=now()
    where id=any(p_ids) returning *;
end;
$$;
revoke all on function public.resolve_task_lead_duplicates(text[],text) from public, anon, authenticated;
grant execute on function public.resolve_task_lead_duplicates(text[],text) to authenticated;

commit;
