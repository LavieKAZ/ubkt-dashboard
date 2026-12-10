begin;
drop function if exists public.review_task_completion(text,text,text);
drop function if exists private.review_task_completion(text,text,text);

-- Khôi phục snapshot của 20261208090000_don_vi_phoi_hop.sql.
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
commit;
