-- Ủy ban nhân dân phường phân công phần việc cho 09 đơn vị trực thuộc trên cùng nhiệm vụ do Văn phòng Đảng ủy giao;
-- đơn vị được giao báo cáo trên nhật ký của nhiệm vụ đó (như đơn vị phối hợp); UBND thẩm định cấp một phần việc
-- trước khi đề nghị kết thúc nhiệm vụ lên Văn phòng Đảng ủy (thẩm định cấp hai).
-- Chạy lặp không lỗi.

-- 1. Danh mục đơn vị: thêm 07 đơn vị trực thuộc UBND (Công an phường, Ban Chỉ huy Quân sự dùng tài khoản đơn vị đã có).
create or replace function private.normalize_unit_name(p_value text)
returns text language sql immutable strict set search_path = '' as $$
  select case regexp_replace(regexp_replace(lower(btrim(p_value)), '\s*[–—-]\s*', ' - ', 'g'), '\s+', ' ', 'g')
    when 'ban xây dựng đảng' then 'Ban Xây dựng Đảng'
    when 'ban xdd' then 'Ban Xây dựng Đảng'
    when 'ban xd đảng' then 'Ban Xây dựng Đảng'

    when 'bchqs' then 'BCHQS'
    when 'ban chỉ huy quân sự' then 'BCHQS'
    when 'bchqs - ban chỉ huy quân sự' then 'BCHQS'
    when 'ban chỉ huy quân sự phường' then 'BCHQS'
    when 'quân sự' then 'BCHQS'

    when 'đảng uỷ - bch công an phường' then 'Đảng uỷ - BCH Công an phường'
    when 'đảng ủy - bch công an phường' then 'Đảng uỷ - BCH Công an phường'
    when 'bch công an phường' then 'Đảng uỷ - BCH Công an phường'
    when 'bch công an' then 'Đảng uỷ - BCH Công an phường'
    when 'công an phường' then 'Đảng uỷ - BCH Công an phường'
    when 'công an' then 'Đảng uỷ - BCH Công an phường'

    when 'hđnd' then 'HĐND'
    when 'hội đồng nhân dân' then 'HĐND'

    when 'mttq' then 'MTTQ'
    when 'ủy ban mttq' then 'MTTQ'
    when 'ủy ban mttq việt nam' then 'MTTQ'
    when 'ủy ban mttq việt nam phường' then 'MTTQ'
    when 'ủy ban mặt trận tổ quốc việt nam phường' then 'MTTQ'

    when 'ttct' then 'TTCT'
    when 'trung tâm chính trị' then 'TTCT'
    when 'ttct - trung tâm chính trị' then 'TTCT'

    when 'ubkt' then 'UBKT'
    when 'ủy ban kiểm tra' then 'UBKT'
    when 'ủy ban kiểm tra đảng ủy' then 'UBKT'
    when 'ủy ban kiểm tra đảng uỷ' then 'UBKT'

    when 'ubnd' then 'UBND Phường'
    when 'ubnd phường' then 'UBND Phường'
    when 'ủy ban nhân dân' then 'UBND Phường'
    when 'ủy ban nhân dân phường' then 'UBND Phường'

    when 'vpđu' then 'VPĐU'
    when 'văn phòng đảng ủy' then 'VPĐU'
    when 'văn phòng đảng uỷ' then 'VPĐU'
    when 'văn phòng đảng ủy phường' then 'VPĐU'
    when 'văn phòng đảng uỷ phường' then 'VPĐU'

    when 'văn phòng ubnd và hđnd' then 'Văn phòng UBND và HĐND'
    when 'văn phòng hđnd và ubnd' then 'Văn phòng UBND và HĐND'
    when 'văn phòng ubnd - hđnd' then 'Văn phòng UBND và HĐND'
    when 'văn phòng hđnd - ubnd' then 'Văn phòng UBND và HĐND'
    when 'phòng nội vụ' then 'Phòng Nội vụ'
    when 'phòng kinh tế - hạ tầng' then 'Phòng Kinh tế - Hạ tầng'
    when 'phòng kinh tế hạ tầng' then 'Phòng Kinh tế - Hạ tầng'
    when 'phòng văn hóa - khoa học' then 'Phòng Văn hóa - Khoa học'
    when 'phòng văn hoá - khoa học' then 'Phòng Văn hóa - Khoa học'
    when 'phòng văn hóa khoa học' then 'Phòng Văn hóa - Khoa học'
    when 'trung tâm phục vụ hành chính công' then 'Trung tâm Phục vụ hành chính công'
    when 'trung tâm cung ứng dịch vụ công' then 'Trung tâm Cung ứng dịch vụ công'
    when 'trạm y tế' then 'Trạm Y tế'
    when 'trạm y tế phường' then 'Trạm Y tế'
    else null
  end;
$$;

create or replace function private.ubnd_don_vi_truc_thuoc()
returns text[] language sql immutable set search_path = '' as $$
  select array['Văn phòng UBND và HĐND','Phòng Nội vụ','Phòng Kinh tế - Hạ tầng','Phòng Văn hóa - Khoa học',
    'Trung tâm Phục vụ hành chính công','Trung tâm Cung ứng dịch vụ công','Trạm Y tế',
    'Đảng uỷ - BCH Công an phường','BCHQS']::text[];
$$;

-- 2. Bảng phân công
create table if not exists public.ubnd_phan_cong (
  id uuid primary key default gen_random_uuid(),
  task_id text not null references public.ubkt_tasks(id) on delete cascade,
  don_vi text not null,
  noi_dung text not null check (length(btrim(noi_dung)) between 1 and 4000),
  thoi_han date,
  trang_thai text not null default 'dang_thuc_hien'
    check (trang_thai in ('dang_thuc_hien','de_nghi_hoan_thanh','hoan_thanh','tra_lai')),
  ket_qua text,
  van_ban_so text,
  van_ban_ngay date,
  nhan_xet text,
  giao_boi uuid,
  giao_luc timestamptz not null default now(),
  de_nghi_luc timestamptz,
  tham_dinh_boi uuid,
  tham_dinh_luc timestamptz,
  updated_at timestamptz not null default now(),
  unique (task_id, don_vi)
);
create index if not exists ubnd_phan_cong_don_vi_idx on public.ubnd_phan_cong (don_vi, task_id);
alter table public.ubnd_phan_cong enable row level security;
revoke all on public.ubnd_phan_cong from anon, authenticated;
grant select on public.ubnd_phan_cong to authenticated;

create or replace function private.is_ubnd_account()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select private.current_unit()) = 'UBND Phường', false);
$$;

drop policy if exists ubnd_phan_cong_doc on public.ubnd_phan_cong;
create policy ubnd_phan_cong_doc on public.ubnd_phan_cong for select to authenticated using (
  (select private.is_admin())
  or don_vi = (select private.current_unit())
  or (select private.is_ubnd_account())
);

-- 3. Đơn vị được giao được xem nhiệm vụ, nhật ký và gửi báo cáo như đơn vị phối hợp
create or replace function private.is_task_partner(d jsonb)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select private.current_unit()) = any(private.task_co_units(d)), false)
    or exists (
      select 1 from public.ubnd_phan_cong pc
      where pc.task_id = d->>'id' and pc.don_vi = (select private.current_unit())
    );
$$;

-- 4. Loại mục nhật ký mới
alter table public.task_progress_logs drop constraint if exists task_progress_logs_v21_check;
alter table public.task_progress_logs add constraint task_progress_logs_v21_check check (
  (entry_type = any (array['giao','cap_nhat','de_nghi_ket_thuc','tra_lai','tham_dinh','gia_han','tam_dung','chi_dao',
    'phan_hoi','phoi_hop','dinh_chinh','phan_cong','de_nghi_xong_phan_viec','tham_dinh_cap_mot']))
  and (ky_bao_cao is null or ky_bao_cao ~ '^[0-9]{4}-(0[1-9]|1[0-2]|Q[1-4])$')
  and (entry_type <> 'de_nghi_ket_thuc' or (nullif(btrim(van_ban_so), '') is not null and van_ban_ngay is not null))
  and (entry_type <> 'dinh_chinh' or corrects_log_id is not null)
);

-- 5. Chưa đủ phần việc được công nhận thì UBND chưa đề nghị kết thúc
create or replace function private.chan_ket_thuc_con_phan_viec()
returns trigger language plpgsql security definer set search_path = '' as $$
declare con text;
begin
  if new.entry_type = 'de_nghi_ket_thuc' then
    select string_agg(pc.don_vi, ', ' order by pc.don_vi) into con
    from public.ubnd_phan_cong pc where pc.task_id = new.task_id and pc.trang_thai <> 'hoan_thanh';
    if con is not null then
      raise exception 'Còn phần việc chưa được Ủy ban nhân dân phường công nhận hoàn thành: %', con using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists chan_ket_thuc_con_phan_viec on public.task_progress_logs;
create trigger chan_ket_thuc_con_phan_viec before insert on public.task_progress_logs
  for each row execute function private.chan_ket_thuc_con_phan_viec();

-- 6. Thao tác (chỉ qua hàm)
create or replace function private.ubnd_nhiem_vu(p_task_id text)
returns public.ubkt_tasks language plpgsql stable security definer set search_path = '' as $$
declare t public.ubkt_tasks;
begin
  select * into t from public.ubkt_tasks where id = p_task_id;
  if not found then raise exception 'Không tìm thấy nhiệm vụ' using errcode = 'P0002'; end if;
  if not (select private.is_ubnd_account()) or private.normalize_unit_name(t.data->>'unit') is distinct from 'UBND Phường' then
    raise exception 'Chỉ Ủy ban nhân dân phường phân công nhiệm vụ do mình chủ trì' using errcode = '42501';
  end if;
  if coalesce(t.data->>'vpduAssessment','') in ('Hoàn thành','Không hoàn thành','Tạm dừng') then
    raise exception 'Nhiệm vụ đã kết thúc hoặc tạm dừng' using errcode = 'P0001';
  end if;
  return t;
end;
$$;

create or replace function private.ghi_nhat_ky_phan_cong(p_task_id text, p_loai text, p_noi_dung text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into public.task_progress_logs(task_id, author_id, author_name, entry_type, content, ky_bao_cao)
  values (p_task_id, auth.uid(), '', p_loai, left(p_noi_dung, 10000), to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM'));
end;
$$;

create or replace function private.bao_tin_don_vi(p_task_id text, p_don_vi text, p_tieu_de text, p_noi_dung text, p_khoa text)
returns void language sql security definer set search_path = '' as $$
  insert into public.system_notifications(recipient_id, category, title, body, action_page, dedupe_key)
  select p.id, 'task-updates', p_tieu_de, left(p_noi_dung, 250), '#nhiem-vu/' || p_task_id, p_khoa || '-' || p.id
  from public.user_profiles p
  where p.role = 'unit' and p.approval_status = 'approved' and p.is_active
    and private.normalize_unit_name(p.unit_name) = p_don_vi
  on conflict do nothing;
$$;

create or replace function private.ubnd_giao_don_vi(p_task_id text, p_don_vi text[], p_noi_dung text, p_thoi_han date)
returns setof public.ubnd_phan_cong language plpgsql security definer set search_path = '' as $$
declare t public.ubkt_tasks; dv text; danh_sach text[] := '{}';
begin
  t := private.ubnd_nhiem_vu(p_task_id);
  if nullif(btrim(coalesce(p_noi_dung,'')), '') is null then raise exception 'Đề nghị nhập nội dung giao' using errcode = '22023'; end if;
  if coalesce(array_length(p_don_vi, 1), 0) = 0 then raise exception 'Đề nghị chọn đơn vị được giao' using errcode = '22023'; end if;
  if p_thoi_han is not null and p_thoi_han < (now() at time zone 'Asia/Ho_Chi_Minh')::date then
    raise exception 'Thời hạn không được trước ngày hiện tại' using errcode = '22023';
  end if;
  foreach dv in array p_don_vi loop
    dv := private.normalize_unit_name(dv);
    if dv is null or not dv = any(private.ubnd_don_vi_truc_thuoc()) then
      raise exception 'Đơn vị không thuộc Ủy ban nhân dân phường' using errcode = '22023';
    end if;
    insert into public.ubnd_phan_cong(task_id, don_vi, noi_dung, thoi_han, giao_boi)
    values (p_task_id, dv, btrim(p_noi_dung), p_thoi_han, auth.uid())
    on conflict (task_id, don_vi) do update set noi_dung = excluded.noi_dung, thoi_han = excluded.thoi_han,
      trang_thai = case when public.ubnd_phan_cong.trang_thai = 'hoan_thanh' then 'dang_thuc_hien' else public.ubnd_phan_cong.trang_thai end,
      giao_boi = excluded.giao_boi, giao_luc = now(), updated_at = now();
    perform private.bao_tin_don_vi(p_task_id, dv, 'Ủy ban nhân dân phường giao phần việc',
      concat_ws(' · ', coalesce(t.data->>'doc', p_task_id), btrim(p_noi_dung)), 'ubnd-giao-' || p_task_id || '-' || extract(epoch from now())::bigint);
    danh_sach := danh_sach || dv;
  end loop;
  perform private.ghi_nhat_ky_phan_cong(p_task_id, 'phan_cong',
    'Giao ' || array_to_string(danh_sach, ', ') || ': ' || btrim(p_noi_dung)
    || case when p_thoi_han is null then '' else ' (thời hạn ' || to_char(p_thoi_han, 'DD/MM/YYYY') || ')' end);
  return query select * from public.ubnd_phan_cong where task_id = p_task_id order by don_vi;
end;
$$;

create or replace function private.ubnd_thu_hoi_don_vi(p_task_id text, p_don_vi text)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.ubnd_phan_cong;
begin
  perform private.ubnd_nhiem_vu(p_task_id);
  delete from public.ubnd_phan_cong where task_id = p_task_id and don_vi = p_don_vi and trang_thai <> 'hoan_thanh' returning * into r;
  if r.id is null then raise exception 'Không thu hồi được phần việc đã hoàn thành hoặc không tồn tại' using errcode = 'P0001'; end if;
  perform private.ghi_nhat_ky_phan_cong(p_task_id, 'phan_cong', 'Thu hồi phần việc đã giao ' || p_don_vi);
end;
$$;

create or replace function private.don_vi_de_nghi_xong(p_task_id text, p_ket_qua text, p_van_ban_so text, p_van_ban_ngay date)
returns public.ubnd_phan_cong language plpgsql security definer set search_path = '' as $$
declare r public.ubnd_phan_cong; dv text := (select private.current_unit());
begin
  if nullif(btrim(coalesce(p_ket_qua,'')), '') is null then raise exception 'Đề nghị nhập kết quả thực hiện' using errcode = '22023'; end if;
  update public.ubnd_phan_cong set trang_thai = 'de_nghi_hoan_thanh', ket_qua = btrim(p_ket_qua),
    van_ban_so = nullif(btrim(coalesce(p_van_ban_so,'')), ''), van_ban_ngay = p_van_ban_ngay, de_nghi_luc = now(), updated_at = now()
  where task_id = p_task_id and don_vi = dv and trang_thai in ('dang_thuc_hien','tra_lai')
  returning * into r;
  if r.id is null then raise exception 'Không có phần việc đang thực hiện để đề nghị hoàn thành' using errcode = '42501'; end if;
  perform private.ghi_nhat_ky_phan_cong(p_task_id, 'de_nghi_xong_phan_viec',
    dv || ' đề nghị công nhận hoàn thành phần việc: ' || btrim(p_ket_qua)
    || case when r.van_ban_so is null then '' else ' (văn bản số ' || r.van_ban_so
      || case when r.van_ban_ngay is null then '' else ' ngày ' || to_char(r.van_ban_ngay, 'DD/MM/YYYY') end || ')' end);
  perform private.bao_tin_don_vi(p_task_id, 'UBND Phường', 'Đơn vị đề nghị công nhận phần việc',
    concat_ws(' · ', dv, btrim(p_ket_qua)), 'ubnd-de-nghi-' || r.id || '-' || extract(epoch from now())::bigint);
  return r;
end;
$$;

create or replace function private.ubnd_tham_dinh_don_vi(p_task_id text, p_don_vi text, p_dat boolean, p_nhan_xet text)
returns public.ubnd_phan_cong language plpgsql security definer set search_path = '' as $$
declare r public.ubnd_phan_cong;
begin
  perform private.ubnd_nhiem_vu(p_task_id);
  if not p_dat and nullif(btrim(coalesce(p_nhan_xet,'')), '') is null then
    raise exception 'Đề nghị ghi rõ nội dung cần bổ sung' using errcode = '22023';
  end if;
  update public.ubnd_phan_cong set trang_thai = case when p_dat then 'hoan_thanh' else 'tra_lai' end,
    nhan_xet = nullif(btrim(coalesce(p_nhan_xet,'')), ''), tham_dinh_boi = auth.uid(), tham_dinh_luc = now(), updated_at = now()
  where task_id = p_task_id and don_vi = p_don_vi and trang_thai = 'de_nghi_hoan_thanh'
  returning * into r;
  if r.id is null then raise exception 'Phần việc chưa có đề nghị công nhận' using errcode = 'P0001'; end if;
  perform private.ghi_nhat_ky_phan_cong(p_task_id, 'tham_dinh_cap_mot',
    case when p_dat then 'Công nhận hoàn thành phần việc của ' || p_don_vi else 'Trả lại phần việc của ' || p_don_vi end
    || case when r.nhan_xet is null then '' else ': ' || r.nhan_xet end);
  perform private.bao_tin_don_vi(p_task_id, p_don_vi,
    case when p_dat then 'Phần việc được công nhận hoàn thành' else 'Phần việc bị trả lại' end,
    coalesce(r.nhan_xet, r.noi_dung), 'ubnd-tham-dinh-' || r.id || '-' || extract(epoch from now())::bigint);
  return r;
end;
$$;

create or replace function public.ubnd_giao_don_vi(p_task_id text, p_don_vi text[], p_noi_dung text, p_thoi_han date default null)
returns setof public.ubnd_phan_cong language sql security invoker set search_path = '' as $$
  select * from private.ubnd_giao_don_vi(p_task_id, p_don_vi, p_noi_dung, p_thoi_han);
$$;
create or replace function public.ubnd_thu_hoi_don_vi(p_task_id text, p_don_vi text)
returns void language sql security invoker set search_path = '' as $$
  select private.ubnd_thu_hoi_don_vi(p_task_id, p_don_vi);
$$;
create or replace function public.don_vi_de_nghi_xong(p_task_id text, p_ket_qua text, p_van_ban_so text default null, p_van_ban_ngay date default null)
returns public.ubnd_phan_cong language sql security invoker set search_path = '' as $$
  select * from private.don_vi_de_nghi_xong(p_task_id, p_ket_qua, p_van_ban_so, p_van_ban_ngay);
$$;
create or replace function public.ubnd_tham_dinh_don_vi(p_task_id text, p_don_vi text, p_dat boolean, p_nhan_xet text default null)
returns public.ubnd_phan_cong language sql security invoker set search_path = '' as $$
  select * from private.ubnd_tham_dinh_don_vi(p_task_id, p_don_vi, p_dat, p_nhan_xet);
$$;

revoke all on function private.ubnd_don_vi_truc_thuoc(), private.is_ubnd_account(), private.ubnd_nhiem_vu(text),
  private.ghi_nhat_ky_phan_cong(text,text,text), private.bao_tin_don_vi(text,text,text,text,text),
  private.ubnd_giao_don_vi(text,text[],text,date), private.ubnd_thu_hoi_don_vi(text,text),
  private.don_vi_de_nghi_xong(text,text,text,date), private.ubnd_tham_dinh_don_vi(text,text,boolean,text),
  private.chan_ket_thuc_con_phan_viec(),
  public.ubnd_giao_don_vi(text,text[],text,date), public.ubnd_thu_hoi_don_vi(text,text),
  public.don_vi_de_nghi_xong(text,text,text,date), public.ubnd_tham_dinh_don_vi(text,text,boolean,text)
  from public, anon;
grant execute on function private.ubnd_don_vi_truc_thuoc(), private.is_ubnd_account(),
  private.ubnd_giao_don_vi(text,text[],text,date), private.ubnd_thu_hoi_don_vi(text,text),
  private.don_vi_de_nghi_xong(text,text,text,date), private.ubnd_tham_dinh_don_vi(text,text,boolean,text),
  public.ubnd_giao_don_vi(text,text[],text,date), public.ubnd_thu_hoi_don_vi(text,text),
  public.don_vi_de_nghi_xong(text,text,text,date), public.ubnd_tham_dinh_don_vi(text,text,boolean,text)
  to authenticated;
