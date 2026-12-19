-- Khôi phục các nhiệm vụ đã lưu trữ về Tab Nhiệm vụ (giữ bản lưu trữ).
drop trigger if exists ubkt_tasks_bo_qua_luu_tru on public.ubkt_tasks;
insert into public.ubkt_tasks(id, data, created_at, updated_at)
select id, data, created_at, updated_at from luu_tru.ubkt_tasks on conflict (id) do nothing;
insert into public.task_progress_logs
select (l).* from (select (jsonb_populate_record(null::public.task_progress_logs, to_jsonb(a))) as l from luu_tru.task_progress_logs a) s
on conflict (id) do nothing;
insert into public.task_change_logs
select (c).* from (select (jsonb_populate_record(null::public.task_change_logs, to_jsonb(a))) as c from luu_tru.task_change_logs a) s
on conflict (id) do nothing;
insert into public.task_update_requests
select (r).* from (select (jsonb_populate_record(null::public.task_update_requests, to_jsonb(a))) as r from luu_tru.task_update_requests a) s
on conflict (id) do nothing;
drop function if exists private.bo_qua_nhiem_vu_da_luu_tru();
