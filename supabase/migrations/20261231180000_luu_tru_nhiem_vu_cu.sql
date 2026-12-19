-- Lưu trữ dữ liệu cũ của Tab Nhiệm vụ để Văn phòng Đảng ủy bắt đầu cập nhật dữ liệu mới.
-- Chuyển (không xóa hẳn) các nhiệm vụ nguồn "Thông báo kết luận" và "Ý kiến chỉ đạo của TTĐU"
-- cùng nhật ký tiến độ, lịch sử điều chỉnh, đề nghị cập nhật sang lược đồ luu_tru (không mở ra ngoài).
-- Giữ nguyên toàn bộ nhiệm vụ "Thực hiện Nghị quyết" và dữ liệu Nghị quyết.
-- Chặn máy cũ đang mở trang ghi ngược nhiệm vụ đã lưu trữ trở lại.

create schema if not exists luu_tru;
revoke all on schema luu_tru from public, anon, authenticated;

create table if not exists luu_tru.ubkt_tasks (like public.ubkt_tasks);
alter table luu_tru.ubkt_tasks add column if not exists luu_tru_luc timestamptz not null default now();
alter table luu_tru.ubkt_tasks add column if not exists dot_luu_tru text not null default 'Lưu trữ ngày 15/12/2026';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'luu_tru_ubkt_tasks_pkey') then
    alter table luu_tru.ubkt_tasks add constraint luu_tru_ubkt_tasks_pkey primary key (id);
  end if;
end $$;

create table if not exists luu_tru.task_progress_logs (like public.task_progress_logs);
alter table luu_tru.task_progress_logs add column if not exists luu_tru_luc timestamptz not null default now();
create table if not exists luu_tru.task_change_logs (like public.task_change_logs);
alter table luu_tru.task_change_logs add column if not exists luu_tru_luc timestamptz not null default now();
create table if not exists luu_tru.task_update_requests (like public.task_update_requests);
alter table luu_tru.task_update_requests add column if not exists luu_tru_luc timestamptz not null default now();
revoke all on all tables in schema luu_tru from public, anon, authenticated;

create temporary table _luu_tru_ids on commit drop as
  select t.id from public.ubkt_tasks t
  where coalesce(t.data->>'group', '') in ('Thông báo kết luận', 'Ý kiến chỉ đạo của TTĐU')
    and coalesce(t.data->>'ldVanBanId', '') = '';

insert into luu_tru.ubkt_tasks(id, data, created_at, updated_at)
select t.id, t.data, t.created_at, t.updated_at from public.ubkt_tasks t join _luu_tru_ids x on x.id = t.id
on conflict (id) do nothing;

insert into luu_tru.task_progress_logs
select l.*, now() from public.task_progress_logs l join _luu_tru_ids x on x.id = l.task_id
where not exists (select 1 from luu_tru.task_progress_logs a where a.id = l.id);

insert into luu_tru.task_change_logs
select c.*, now() from public.task_change_logs c join _luu_tru_ids x on x.id = c.task_id
where not exists (select 1 from luu_tru.task_change_logs a where a.id = c.id);

insert into luu_tru.task_update_requests
select r.*, now() from public.task_update_requests r join _luu_tru_ids x on x.id = r.task_id
where not exists (select 1 from luu_tru.task_update_requests a where a.id = r.id);

-- Chỉ gỡ khỏi bảng đang dùng những dòng đã chép đủ sang lưu trữ.
delete from public.task_change_logs c using luu_tru.task_change_logs a where a.id = c.id;
delete from public.task_update_requests r using luu_tru.task_update_requests a where a.id = r.id;
delete from public.task_progress_logs l using luu_tru.task_progress_logs a where a.id = l.id;
delete from public.ubkt_tasks t using luu_tru.ubkt_tasks a where a.id = t.id;

-- Máy đang mở trang cũ có thể ghi lại toàn bộ danh sách: bỏ qua các nhiệm vụ đã lưu trữ.
create or replace function private.bo_qua_nhiem_vu_da_luu_tru()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from luu_tru.ubkt_tasks a where a.id = new.id) then
    return null;
  end if;
  return new;
end;
$$;
revoke all on function private.bo_qua_nhiem_vu_da_luu_tru() from public, anon, authenticated;
drop trigger if exists ubkt_tasks_bo_qua_luu_tru on public.ubkt_tasks;
create trigger ubkt_tasks_bo_qua_luu_tru before insert on public.ubkt_tasks
  for each row execute function private.bo_qua_nhiem_vu_da_luu_tru();
