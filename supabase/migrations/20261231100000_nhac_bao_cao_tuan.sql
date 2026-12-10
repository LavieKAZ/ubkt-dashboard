begin;

-- Phiếu 32: VPĐU/UBKT nhắc các đơn vị còn nhiệm vụ chủ trì chưa báo cáo tiến độ trong tuần.
-- Máy chủ tự xác định đơn vị và số nhiệm vụ còn thiếu, không nhận danh sách từ trình duyệt.
-- Mỗi đơn vị nhận tối đa một lời nhắc mỗi ngày.
create or replace function private.remind_weekly_reports()
returns table(unit_name text, missing integer, recipients integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_local timestamp := now() at time zone 'Asia/Ho_Chi_Minh';
  v_week_start timestamptz := date_trunc('week', v_local) at time zone 'Asia/Ho_Chi_Minh';
  v_week_label text := to_char(date_trunc('week', v_local),'DD/MM')||'–'||to_char(date_trunc('week', v_local)+interval '6 days','DD/MM');
  v_day text := to_char(v_local,'YYYY-MM-DD');
begin
  if not private.is_admin() then
    raise exception 'Chỉ VPĐU, UBKT hoặc Quản trị được nhắc đơn vị báo cáo' using errcode='42501';
  end if;

  return query
  with missing_tasks as (
    select private.normalize_unit_name(t.data->>'unit') as unit_key, min(t.data->>'unit') as unit_label, count(*)::integer as n
    from public.ubkt_tasks t
    where coalesce(nullif(t.data->>'mergedInto',''),'') = ''
      and lower(coalesce(t.data->>'is_deleted','false')) <> 'true'
      and nullif(btrim(t.data->>'unit'),'') is not null
      and coalesce(t.data->>'vpduAssessment','') not in ('Hoàn thành','Tạm dừng','Không hoàn thành')
      and coalesce(t.data->>'tinhTrangThucHien','') <> 'de_nghi_ket_thuc'
      and not exists (
        select 1 from public.task_progress_logs l
        where l.task_id = t.id and l.author_role = 'unit'
          and l.entry_type in ('cap_nhat','de_nghi_ket_thuc')
          and l.created_at >= v_week_start
      )
    group by 1
  ),
  sent as (
    insert into public.system_notifications(recipient_id,category,title,body,action_page,dedupe_key)
    select p.id,'task-updates','Nhắc báo cáo tiến độ tuần',
      'Đơn vị còn '||m.n||' nhiệm vụ chủ trì chưa báo cáo tiến độ tuần này ('||v_week_label||').',
      'nhac-bao-cao-tuan','nhac-bao-cao-tuan-'||m.unit_key||'-'||v_day
    from missing_tasks m
    join public.user_profiles p
      on p.role = 'unit' and p.approval_status = 'approved' and p.is_active
     and private.normalize_unit_name(p.unit_name) = m.unit_key
    on conflict do nothing
    returning recipient_id
  )
  select m.unit_label, m.n,
    (select count(*)::integer from public.user_profiles p
      where p.role = 'unit' and p.approval_status = 'approved' and p.is_active
        and private.normalize_unit_name(p.unit_name) = m.unit_key)
  from missing_tasks m
  order by m.unit_label;

  insert into public.ubkt_audit_logs(id,data)
  values('nhac-bao-cao-'||gen_random_uuid()::text,jsonb_build_object(
    'time',now(),'action','Nhắc đơn vị báo cáo tiến độ tuần','details','Tuần '||v_week_label,'actor',auth.uid()));
end;
$$;

create or replace function public.remind_weekly_reports()
returns table(unit_name text, missing integer, recipients integer)
language sql security invoker set search_path = '' as $$
  select * from private.remind_weekly_reports();
$$;

revoke all on function private.remind_weekly_reports(), public.remind_weekly_reports() from public, anon;
grant execute on function private.remind_weekly_reports(), public.remind_weekly_reports() to authenticated;

commit;
