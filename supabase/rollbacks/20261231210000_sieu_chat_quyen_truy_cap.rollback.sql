-- Hoàn tác 20261231210000_sieu_chat_quyen_truy_cap: khôi phục chính sách cũ (mở rộng) như trước ngày 19/12/2026.
do $$
declare t text; p record;
begin
  foreach t in array array['theo_doi_co_so_khu_pho','theo_doi_co_so_truong_giam_sat','ubkt_1374_categories','ubkt_document_links',
    'ubkt_documents','ubkt_indicator_units','ubkt_kp_report_entries','ubkt_kp_report_paper_logs','ubkt_kp_report_periods',
    'canh_bao_du_luan','khu_pho_tanmy','so_lieu_ktgs_khupho','contacts','events'] loop
    if to_regclass('public.' || t) is null then continue; end if;
    for p in select policyname from pg_policies where schemaname = 'public' and tablename = t loop
      execute format('drop policy %I on public.%I', p.policyname, t);
    end loop;
    execute format('grant select, insert, update, delete on public.%I to anon, authenticated', t);
  end loop;
  foreach t in array array['theo_doi_co_so_khu_pho','theo_doi_co_so_truong_giam_sat','ubkt_1374_categories','ubkt_indicator_units',
    'ubkt_kp_report_entries','ubkt_kp_report_paper_logs','ubkt_kp_report_periods'] loop
    if to_regclass('public.' || t) is null then continue; end if;
    execute format('create policy %I on public.%I for select to authenticated using (true)', t || '_authenticated_select', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (true)', t || '_authenticated_insert', t);
    execute format('create policy %I on public.%I for update to authenticated using (true) with check (true)', t || '_authenticated_update', t);
    execute format('create policy %I on public.%I for delete to authenticated using (true)', t || '_authenticated_delete', t);
  end loop;
  foreach t in array array['ubkt_documents','ubkt_document_links'] loop
    if to_regclass('public.' || t) is null then continue; end if;
    execute format('create policy %I on public.%I for select to authenticated using (true)', t || '_select_authenticated', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (true)', t || '_insert_authenticated', t);
    execute format('create policy %I on public.%I for update to authenticated using (true) with check (true)', t || '_update_authenticated', t);
    execute format('create policy %I on public.%I for delete to authenticated using (true)', t || '_delete_authenticated', t);
  end loop;
  if to_regclass('public.canh_bao_du_luan') is not null then
    create policy read_canh_bao on public.canh_bao_du_luan for select using (true);
    create policy insert_canh_bao on public.canh_bao_du_luan for insert with check (auth.role() = 'authenticated');
  end if;
  if to_regclass('public.khu_pho_tanmy') is not null then
    create policy read_khu_pho on public.khu_pho_tanmy for select using (true);
    create policy update_khu_pho on public.khu_pho_tanmy for update using (auth.role() = 'authenticated');
  end if;
  if to_regclass('public.so_lieu_ktgs_khupho') is not null then
    create policy read_ktgs on public.so_lieu_ktgs_khupho for select using (true);
  end if;
  if to_regclass('public.contacts') is not null then
    create policy "Authenticated users can read contacts" on public.contacts for select to authenticated using (true);
  end if;
  if to_regclass('public.events') is not null then
    create policy "Authenticated users can read events" on public.events for select to authenticated using (true);
  end if;
end $$;
create or replace function public.get_my_role()
returns text language sql security definer set search_path to 'public' as $$
  select role from public.user_profiles where id = auth.uid() limit 1;
$$;
grant execute on function public.get_my_role() to anon, authenticated;
grant execute on function public.handle_new_user() to anon, authenticated;
alter function public.set_updated_at() reset search_path;
alter function public.set_ubkt_updated_at() reset search_path;
alter function public.ubkt_set_updated_at() reset search_path;
do $$ begin
  if to_regclass('public.profiles') is not null then execute 'grant insert, update, delete on public.profiles to anon, authenticated'; end if;
end $$;
drop function if exists private.is_approved_account();
