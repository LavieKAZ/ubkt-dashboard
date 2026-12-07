begin;
drop function if exists public.resolve_task_lead_duplicates(text[],text);
drop trigger if exists log_task_core_changes on public.ubkt_tasks;
drop trigger if exists guard_task_core_update on public.ubkt_tasks;
drop policy if exists ubkt_tasks_vpdu_core_update on public.ubkt_tasks;
drop function if exists private.log_task_core_changes();
drop function if exists private.guard_task_core_update();
drop table if exists public.task_change_logs;
commit;
