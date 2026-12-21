-- Nhật ký ghi đơn vị của người cập nhật; đăng ký tài khoản bắt buộc chức danh.
alter table public.task_progress_logs add column if not exists author_unit text;

update public.task_progress_logs l
set author_unit = coalesce(p.unit_name, p.requested_unit)
from public.user_profiles p
where p.id = l.author_id and l.author_unit is null;

create or replace function private.stamp_task_progress_author()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  actor public.user_profiles%rowtype;
begin
  select * into actor from public.user_profiles where id=auth.uid() and is_active and approval_status='approved';
  if not found or new.author_id is distinct from actor.id then
    raise exception 'Không có quyền ghi nhật ký' using errcode='42501';
  end if;
  new.author_role:=actor.role;
  new.author_position:=actor.position_title;
  new.author_unit:=coalesce(actor.unit_name, actor.requested_unit);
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
$function$;

create or replace function public.submit_unit_registration(p_full_name text, p_requested_unit text, p_position_title text default null, p_phone text default null)
returns table(id uuid, email text, full_name text, requested_unit text, position_title text, role text, approval_status text, is_active boolean)
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_uid uuid := (select auth.uid());
  v_name text := left(nullif(btrim(coalesce(p_full_name, '')), ''), 120);
  v_unit text := private.normalize_unit_name(p_requested_unit);
  v_position text := left(nullif(btrim(coalesce(p_position_title, '')), ''), 120);
  v_phone text := left(nullif(btrim(coalesce(p_phone, '')), ''), 30);
  v_profile public.user_profiles;
begin
  if v_uid is null then
    raise exception 'Phiên đăng nhập không hợp lệ.' using errcode = '42501';
  end if;
  if v_name is null or char_length(v_name) < 2 then
    raise exception 'Vui lòng nhập họ và tên.' using errcode = '22023';
  end if;
  if v_unit is null then
    raise exception 'Vui lòng chọn đơn vị trong danh mục.' using errcode = '22023';
  end if;
  if v_position is null or char_length(v_position) < 2 then
    raise exception 'Vui lòng nhập chức danh.' using errcode = '22023';
  end if;

  select * into v_profile from public.user_profiles p where p.id = v_uid for update;
  if v_profile.id is null then
    raise exception 'Không tìm thấy hồ sơ tài khoản.' using errcode = 'P0002';
  end if;
  if v_profile.approval_status <> 'pending'
     or v_profile.reviewed_at is not null
     or v_profile.role not in ('unit', 'viewer') then
    raise exception 'Tài khoản này không thể gửi lại yêu cầu đăng ký. Vui lòng liên hệ quản trị viên.'
      using errcode = '42501';
  end if;

  update public.user_profiles p
  set full_name = v_name,
      requested_unit = v_unit,
      position_title = v_position,
      phone = coalesce(v_phone, p.phone),
      role = 'unit',
      is_active = false,
      approval_status = 'pending',
      updated_at = now()
  where p.id = v_uid
  returning * into v_profile;

  return query select v_profile.id, v_profile.email, v_profile.full_name, v_profile.requested_unit,
    v_profile.position_title, v_profile.role, v_profile.approval_status, v_profile.is_active;
end;
$function$;
