begin;
-- Cho phép người nhận xóa (ẩn) thông báo của mình. Ẩn mềm để không bị tạo lại theo dedupe_key.
alter table public.system_notifications add column if not exists dismissed_at timestamptz;
grant update(dismissed_at) on public.system_notifications to authenticated;
create index if not exists system_notifications_recipient_active_idx
  on public.system_notifications(recipient_id, created_at desc) where dismissed_at is null;
commit;
