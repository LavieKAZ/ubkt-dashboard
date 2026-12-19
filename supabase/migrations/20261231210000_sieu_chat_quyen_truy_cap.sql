-- Siết quyền truy cập theo kết quả rà soát bảo mật 19/12/2026. Chạy lặp không lỗi.
-- Mục tiêu: tài khoản tự đăng ký chưa được phê duyệt và khách (chưa đăng nhập) không đọc, ghi được các bảng nghiệp vụ cũ.

create or replace function private.is_approved_account()
returns boolean language sql stable security definer set search_path = '' as $$
  select (select private.is_admin()) or (select private.is_approved_unit());
$$;
revoke all on function private.is_approved_account() from public, anon;
grant execute on function private.is_approved_account() to authenticated;

-- 1. Bảng cũ cho mọi tài khoản đăng nhập toàn quyền: chỉ tài khoản đã phê duyệt
do $$
declare t text; p record;
begin
  foreach t in array array['theo_doi_co_so_khu_pho','theo_doi_co_so_truong_giam_sat','ubkt_1374_categories','ubkt_document_links',
    'ubkt_documents','ubkt_indicator_units','ubkt_kp_report_entries','ubkt_kp_report_paper_logs','ubkt_kp_report_periods'] loop
    if to_regclass('public.' || t) is null then continue; end if;
    for p in select policyname from pg_policies where schemaname = 'public' and tablename = t loop
      execute format('drop policy %I on public.%I', p.policyname, t);
    end loop;
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('create policy %I on public.%I for select to authenticated using ((select private.is_approved_account()))', t || '_doc_da_duyet', t);
    execute format('create policy %I on public.%I for insert to authenticated with check ((select private.is_approved_account()))', t || '_them_da_duyet', t);
    execute format('create policy %I on public.%I for update to authenticated using ((select private.is_approved_account())) with check ((select private.is_approved_account()))', t || '_sua_da_duyet', t);
    execute format('create policy %I on public.%I for delete to authenticated using ((select private.is_admin()))', t || '_xoa_quan_tri', t);
  end loop;
end $$;

-- 2. Bảng khách đọc được hoặc mọi tài khoản sửa được
do $$
declare t text; p record;
begin
  foreach t in array array['canh_bao_du_luan','khu_pho_tanmy','so_lieu_ktgs_khupho','contacts','events'] loop
    if to_regclass('public.' || t) is null then continue; end if;
    for p in select policyname from pg_policies where schemaname = 'public' and tablename = t loop
      execute format('drop policy %I on public.%I', p.policyname, t);
    end loop;
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('create policy %I on public.%I for select to authenticated using ((select private.is_approved_account()))', t || '_doc_da_duyet', t);
    execute format('create policy %I on public.%I for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))', t || '_ghi_quan_tri', t);
  end loop;
end $$;

-- 3. Hàm cũ: get_my_role chỉ trả vai trò của tài khoản đã duyệt, đang hoạt động; không cho khách gọi
create or replace function public.get_my_role()
returns text language sql stable security definer set search_path = '' as $$
  select p.role from public.user_profiles p
  where p.id = (select auth.uid()) and p.approval_status = 'approved' and p.is_active is true
  limit 1;
$$;
revoke all on function public.get_my_role() from public, anon;
grant execute on function public.get_my_role() to authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;

-- 4. Hàm cập nhật thời gian: cố định search_path
alter function public.set_updated_at() set search_path = '';
alter function public.set_ubkt_updated_at() set search_path = '';
alter function public.ubkt_set_updated_at() set search_path = '';

-- 5. Bảng profiles cũ: người dùng không tự đổi vai trò
do $$ begin
  if to_regclass('public.profiles') is not null then
    execute 'revoke insert, update, delete on public.profiles from anon, authenticated';
  end if;
end $$;
