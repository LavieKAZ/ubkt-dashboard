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
      case when lower(regexp_replace(btrim(value), '\s+', ' ', 'g')) = 'ủy ban mttq phường'
        then 'MTTQ' else value end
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

commit;
