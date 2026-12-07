begin;

create or replace function private.task_co_units(d jsonb)
returns text[] language sql stable security definer set search_path = '' as $$
  with names(value) as (
    select jsonb_array_elements_text(
      case when jsonb_typeof(d->'coUnits') = 'array' then d->'coUnits' else '[]'::jsonb end
    )
    union all
    select regexp_split_to_table(d->>'coUnit', '[;,]')
    where jsonb_typeof(d->'coUnits') is distinct from 'array'
  ), units as (
    select private.normalize_unit_name(
      case lower(regexp_replace(btrim(value), '\s+', ' ', 'g'))
        when 'ủy ban mttq phường' then 'MTTQ'
        when 'hđnd phường' then 'HĐND'
        when 'hội đồng nhân dân phường' then 'HĐND'
        when 'đảng ủy công an phường' then 'Đảng uỷ - BCH Công an phường'
        when 'đảng uỷ công an phường' then 'Đảng uỷ - BCH Công an phường'
        else value end
    ) as unit
    from names
  )
  select coalesce(array_agg(distinct unit order by unit), '{}'::text[])
  from units
  where nullif(btrim(unit), '') is not null
    and lower(unit) <> 'chưa xác định đơn vị'
    and unit is distinct from private.normalize_unit_name(d->>'unit');
$$;

create or replace function private.is_task_partner(d jsonb)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select private.current_unit()) = any(private.task_co_units(d)), false);
$$;

revoke all on function private.task_co_units(jsonb), private.is_task_partner(jsonb) from public, anon;
grant execute on function private.task_co_units(jsonb), private.is_task_partner(jsonb) to authenticated;

drop policy if exists ubkt_tasks_read_assigned_or_admin on public.ubkt_tasks;
create policy ubkt_tasks_read_assigned_or_admin
on public.ubkt_tasks
for select
to authenticated
using (
  (select private.is_admin())
  or (
    (select private.is_approved_unit())
    and (
      private.normalize_unit_name(data ->> 'unit') =
        (select private.current_unit())
      or private.is_task_partner(data)
    )
  )
);

drop policy if exists task_update_requests_submit_assigned on public.task_update_requests;
create policy task_update_requests_submit_assigned
on public.task_update_requests
for insert
to authenticated
with check (
  requested_by = (select auth.uid())
  and status = 'pending'
  and (select private.is_approved_unit())
  and private.normalize_unit_name(unit_name) =
    (select private.current_unit())
  and exists (
    select 1
    from public.ubkt_tasks t
    where t.id = task_id
      and (
        private.normalize_unit_name(t.data ->> 'unit') =
          (select private.current_unit())
        or private.is_task_partner(t.data)
      )
  )
);

drop policy if exists task_progress_logs_read_scope on public.task_progress_logs;
create policy task_progress_logs_read_scope
on public.task_progress_logs
for select
to authenticated
using (
  (select private.is_admin())
  or exists (
    select 1
    from public.ubkt_tasks task
    where task.id = task_progress_logs.task_id
      and (select private.is_approved_unit())
      and (
        private.normalize_unit_name(task.data ->> 'unit') = (select private.current_unit())
        or private.is_task_partner(task.data)
      )
  )
);

drop policy if exists task_progress_logs_append_scope on public.task_progress_logs;
create policy task_progress_logs_append_scope on public.task_progress_logs for insert to authenticated
with check (
  author_id=(select auth.uid()) and (
    ((select private.is_admin()) and entry_type in ('giao','cap_nhat','de_nghi_ket_thuc','tra_lai','tham_dinh','gia_han','tam_dung','chi_dao','phan_hoi','dinh_chinh'))
    or ((select private.is_approved_unit()) and exists (
      select 1 from public.ubkt_tasks t where t.id=task_id
      and (
        (entry_type in ('cap_nhat','de_nghi_ket_thuc','phan_hoi','dinh_chinh') and private.normalize_unit_name(t.data->>'unit')=(select private.current_unit()))
        or (entry_type in ('phoi_hop','phan_hoi') and private.is_task_partner(t.data))
      )
    ))
  )
);

drop policy if exists task_evidence_read_scope on storage.objects;
create policy task_evidence_read_scope
on storage.objects
for select
to authenticated
using (
  bucket_id = 'task-evidence'
  and (
    (select private.is_admin())
    or exists (
      select 1
      from public.ubkt_tasks task
      where task.id = (storage.foldername(name))[1]
        and (select private.is_approved_unit())
        and (
          private.normalize_unit_name(task.data ->> 'unit') = (select private.current_unit())
          or private.is_task_partner(task.data)
        )
    )
  )
);

drop policy if exists task_evidence_insert_scope on storage.objects;
create policy task_evidence_insert_scope
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'task-evidence'
  and owner_id = (select auth.uid()::text)
  and (
    (select private.is_admin())
    or exists (
      select 1
      from public.ubkt_tasks task
      where task.id = (storage.foldername(name))[1]
        and (select private.is_approved_unit())
        and (
          private.normalize_unit_name(task.data ->> 'unit') = (select private.current_unit())
          or private.is_task_partner(task.data)
        )
    )
  )
);

-- Keep the shared request policy intact. An extension changes only the lead unit's deadline.
drop policy if exists task_update_requests_extension_lead on public.task_update_requests;
create policy task_update_requests_extension_lead
on public.task_update_requests
as restrictive
for insert
to authenticated
with check (
  (proposed_data->>'loai') is distinct from 'gia_han'
  or exists (
    select 1 from public.ubkt_tasks t
    where t.id = task_id
      and private.normalize_unit_name(t.data->>'unit') = (select private.current_unit())
  )
);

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
    and (private.normalize_unit_name(p.unit_name) = private.normalize_unit_name(t.data->>'unit')
      or private.normalize_unit_name(p.unit_name) = any(private.task_co_units(t.data)))
    on conflict do nothing;
  end if;
  return new;
end;
$$;
revoke all on function private.sync_task_progress_snapshot() from public, anon, authenticated;

create or replace function private.notify_task_partner_assignment()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  previous_units text[] := '{}'::text[];
begin
  if TG_OP = 'UPDATE' then
    previous_units := private.task_co_units(old.data);
  end if;

  insert into public.system_notifications(recipient_id,category,title,body,action_page,dedupe_key)
  select p.id,'task-updates','Được giao phối hợp thực hiện nhiệm vụ',
    concat_ws(' · ', nullif(btrim(coalesce(new.data->>'doc',new.data->>'docFull')), ''),
      nullif(left(coalesce(new.data->>'conclusion',new.data->>'task'),200), '')),
    '#nhiem-vu/'||new.id,'phoi-hop-'||new.id||'-'||added.unit
  from unnest(private.task_co_units(new.data)) as added(unit)
  join public.user_profiles p on private.normalize_unit_name(p.unit_name) = added.unit
  where not (added.unit = any(previous_units))
    and p.role = 'unit' and p.approval_status = 'approved' and p.is_active
  on conflict do nothing;

  return new;
end;
$$;
revoke all on function private.notify_task_partner_assignment() from public, anon, authenticated;

drop trigger if exists notify_task_partner_assignment on public.ubkt_tasks;
create trigger notify_task_partner_assignment
after insert or update of data on public.ubkt_tasks
for each row execute function private.notify_task_partner_assignment();

commit;
