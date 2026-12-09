begin;
-- Giữ cột dismissed_at để không mất dữ liệu; chỉ thu hồi quyền và chỉ mục.
revoke update(dismissed_at) on public.system_notifications from authenticated;
drop index if exists public.system_notifications_recipient_active_idx;
commit;
