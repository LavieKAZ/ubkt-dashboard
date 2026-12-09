begin;
-- Rollback phiếu 28: trả hàm về bản phiếu 26/27 và trả 2 nhiệm vụ về nhóm cũ.
create or replace function private.guard_task_core_update()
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

create or replace function private.log_task_core_changes()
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

update public.ubkt_tasks
  set data = data || jsonb_build_object('group','Công văn chỉ đạo')
  where id in (select distinct task_id from public.task_change_logs
    where field='group' and old_value=to_jsonb('Công văn chỉ đạo'::text)
      and new_value=to_jsonb('Ý kiến chỉ đạo của TTĐU'::text));

drop function if exists private.director_label(text);
commit;
