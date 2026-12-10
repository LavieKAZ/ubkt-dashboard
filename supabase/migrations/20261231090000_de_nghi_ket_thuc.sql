begin;

-- Phiếu 31: VPĐU/UBKT duyệt hoặc trả lại đề nghị kết thúc qua một RPC duy nhất.
create or replace function private.review_task_completion(
  p_task_id text,
  p_decision text,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_task public.ubkt_tasks%rowtype;
  v_old_assessment text;
  v_old_status text;
  v_lead_unit text;
  v_doc text;
  v_month text := to_char(now() at time zone 'Asia/Ho_Chi_Minh','YYYY-MM');
  v_today text := to_char(now() at time zone 'Asia/Ho_Chi_Minh','YYYY-MM-DD');
  v_content text;
  v_role text := coalesce((select role from public.user_profiles where id=auth.uid()),'vpdu');
begin
  if not private.is_admin() then
    raise exception 'Chỉ VPĐU, UBKT hoặc Quản trị được thẩm định đề nghị kết thúc' using errcode='42501';
  end if;
  if p_decision not in ('approved','rejected') or p_decision is null then
    raise exception 'Quyết định không hợp lệ' using errcode='22023';
  end if;
  if p_decision='rejected' and nullif(btrim(p_note),'') is null then
    raise exception 'Đề nghị nhập lý do trả lại' using errcode='22023';
  end if;

  select * into v_task from public.ubkt_tasks where id=p_task_id for update;
  if not found then raise exception 'Không tìm thấy nhiệm vụ' using errcode='P0002'; end if;
  v_old_assessment:=coalesce(nullif(btrim(v_task.data->>'vpduAssessment'),''),'Chưa thẩm định');
  v_old_status:=coalesce(v_task.data->>'tinhTrangThucHien','');
  if v_old_status is distinct from 'de_nghi_ket_thuc'
     or v_old_assessment in ('Hoàn thành','Trễ hạn','Tạm dừng','Không hoàn thành') then
    raise exception 'Nhiệm vụ không còn đề nghị kết thúc để thẩm định' using errcode='55000';
  end if;
  v_lead_unit:=private.normalize_unit_name(v_task.data->>'unit');
  v_doc:=coalesce(v_task.data->>'doc',v_task.data->>'docFull',p_task_id);

  if p_decision='approved' then
    v_content:='Công nhận hoàn thành'||case when nullif(btrim(p_note),'') is null then '' else ': '||btrim(p_note) end;
    update public.ubkt_tasks
      set data=data||jsonb_build_object('vpduAssessment','Hoàn thành','updatedAt',v_today),updated_at=now()
      where id=p_task_id;
  else
    v_content:='Trả lại đề nghị kết thúc: '||btrim(p_note);
    update public.ubkt_tasks
      set data=data||jsonb_build_object('tinhTrangThucHien','dang_thuc_hien','updatedAt',v_today),updated_at=now()
      where id=p_task_id;
  end if;

  -- Công nhận: một mục thẩm định. Trả lại: một mục trả lại (trigger snapshot tự đếm soLanTraLai).
  insert into public.task_progress_logs(task_id,author_id,author_name,entry_type,content,reporting_period,ky_bao_cao)
    values(p_task_id,auth.uid(),'',case when p_decision='approved' then 'tham_dinh' else 'tra_lai' end,
      case when p_decision='approved' then v_content else btrim(p_note) end,v_month,v_month);

  if to_regclass('public.task_change_logs') is not null then
    insert into public.task_change_logs(task_id,changed_by,changed_role,field,old_value,new_value,reason)
    select p_task_id,auth.uid(),v_role,f.field,f.old_value,f.new_value,nullif(btrim(p_note),'')
    from (values
      ('vpduAssessment',to_jsonb(v_old_assessment),to_jsonb('Hoàn thành'::text),p_decision='approved'),
      ('tinhTrangThucHien',to_jsonb(v_old_status),to_jsonb('dang_thuc_hien'::text),p_decision='rejected')
    ) as f(field,old_value,new_value,applies)
    where f.applies;
  end if;
  insert into public.ubkt_audit_logs(id,data)
    values('review-completion-'||gen_random_uuid()::text,jsonb_build_object(
      'time',now(),'action',case when p_decision='approved' then 'Công nhận hoàn thành' else 'Trả lại đề nghị kết thúc' end,
      'doc',v_doc,'unit',v_task.data->>'unit','task',left(coalesce(v_task.data->>'task',v_task.data->>'conclusion',''),180),
      'details',v_content,'actor',auth.uid()));

  insert into public.system_notifications(recipient_id,category,title,body,action_page,dedupe_key)
    select p.id,'task-updates',
      case when p_decision='approved' then 'Nhiệm vụ được công nhận hoàn thành' else 'Đề nghị kết thúc bị trả lại' end,
      case when p_decision='approved' then v_doc else coalesce(nullif(btrim(p_note),''),'Đề nghị xem lại hồ sơ.') end,
      '#nhiem-vu/'||p_task_id,
      'review-task-completion-'||p_task_id||'-'||p_decision||'-'||extract(epoch from statement_timestamp())::text
    from public.user_profiles p
    where p.role='unit' and p.approval_status='approved' and p.is_active
      and private.normalize_unit_name(p.unit_name)=v_lead_unit
    on conflict do nothing;

  return jsonb_build_object('id',p_task_id,'decision',p_decision,'vpduAssessment',case when p_decision='approved' then 'Hoàn thành' else v_old_assessment end,
    'tinhTrangThucHien',case when p_decision='approved' then v_old_status else 'dang_thuc_hien' end);
end;
$$;

create or replace function public.review_task_completion(p_task_id text,p_decision text,p_note text default null)
returns jsonb language sql security invoker set search_path='' as $$
  select private.review_task_completion(p_task_id,p_decision,p_note);
$$;
revoke all on function private.review_task_completion(text,text,text), public.review_task_completion(text,text,text) from public, anon;
grant execute on function private.review_task_completion(text,text,text), public.review_task_completion(text,text,text) to authenticated;

-- Giữ nguyên các nhánh snapshot cũ và thêm thông báo khi đơn vị đề nghị kết thúc.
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
  elsif new.entry_type='de_nghi_ket_thuc' then
    insert into public.system_notifications(recipient_id,category,title,body,action_page,dedupe_key)
      select p.id,'task-updates','Đơn vị đề nghị kết thúc nhiệm vụ',
        concat_ws(' · ',coalesce(t.data->>'unit','Đơn vị'),coalesce(t.data->>'doc',t.data->>'docFull',new.task_id)),
        '#nhiem-vu/'||new.task_id,'de-nghi-ket-thuc-'||new.id
      from public.user_profiles p join public.ubkt_tasks t on t.id=new.task_id
      where p.role in ('admin','vpdu','ubkt') and p.approval_status='approved' and p.is_active
      on conflict do nothing;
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
