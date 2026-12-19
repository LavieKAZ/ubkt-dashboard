import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const { PGlite } = await import(process.env.PGLITE_MODULE ? pathToFileURL(process.env.PGLITE_MODULE).href : '@electric-sql/pglite');
const db = new PGlite();
const target = readFileSync(new URL('../migrations/20261231210000_sieu_chat_quyen_truy_cap.sql', import.meta.url), 'utf8');
const rollback = readFileSync(new URL('../rollbacks/20261231210000_sieu_chat_quyen_truy_cap.rollback.sql', import.meta.url), 'utf8');
const [admin, unit, pending] = ['40000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000000003'];
async function as(uid, sql) {
  await db.query("select set_config('test.user', $1, false)", [uid || '']);
  await db.exec(uid ? 'set role authenticated' : 'set role anon');
  try { return (await db.query(sql)).rows; } finally { await db.exec('reset role'); }
}
const ok = async (uid, sql) => as(uid, sql);
const fails = (uid, sql) => assert.rejects(() => as(uid, sql));
try {
  await db.exec(`
    create schema auth; create schema private; create role anon; create role authenticated;
    grant usage on schema auth, private, public to anon, authenticated;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.user', true),'')::uuid $$;
    create function auth.role() returns text language sql stable as $$ select case when current_setting('test.user', true) <> '' then 'authenticated' else 'anon' end $$;
    create table public.user_profiles(id uuid primary key, email text, role text, approval_status text, is_active boolean, unit_name text);
    insert into public.user_profiles values ('${admin}','a','vpdu','approved',true,null),('${unit}','u','unit','approved',true,'MTTQ'),('${pending}','p','unit','pending',true,'MTTQ');
    create function private.is_admin() returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.user_profiles where id=auth.uid() and role in ('admin','vpdu','ubkt') and approval_status='approved' and is_active) $$;
    create function private.is_approved_unit() returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.user_profiles where id=auth.uid() and role='unit' and approval_status='approved' and is_active) $$;
    grant execute on all functions in schema private to authenticated;
    create table public.ubkt_documents(id serial primary key, ten text); insert into public.ubkt_documents(ten) values ('VB1');
    create table public.canh_bao_du_luan(id serial primary key, mo_ta text); insert into public.canh_bao_du_luan(mo_ta) values ('x');
    create table public.khu_pho_tanmy(id serial primary key, ten_khu_pho text); insert into public.khu_pho_tanmy(ten_khu_pho) values ('KP1');
    create table public.contacts(id serial primary key, name text, email text); insert into public.contacts(name,email) values ('A','a@x');
    create table public.profiles(id uuid primary key, role text);
    alter table public.ubkt_documents enable row level security; alter table public.canh_bao_du_luan enable row level security;
    alter table public.khu_pho_tanmy enable row level security; alter table public.contacts enable row level security; alter table public.profiles enable row level security;
    grant all on all tables in schema public to anon, authenticated; grant usage on all sequences in schema public to anon, authenticated;
    create function public.get_my_role() returns text language sql security definer set search_path to 'public' as $$ select role from public.user_profiles where id=auth.uid() limit 1 $$;
    create function public.handle_new_user() returns trigger language plpgsql security definer as $$ begin return new; end $$;
    create function public.set_updated_at() returns trigger language plpgsql as $$ begin new.updated_at=now(); return new; end $$;
    create function public.set_ubkt_updated_at() returns trigger language plpgsql as $$ begin return new; end $$;
    create function public.ubkt_set_updated_at() returns trigger language plpgsql as $$ begin return new; end $$;
  `);
  await db.exec(rollback); // trạng thái cũ (mở rộng)
  assert.equal((await ok(null, 'select count(*)::int n from public.canh_bao_du_luan'))[0].n, 1, 'trước khi siết: khách đọc được');
  assert.equal((await ok(pending, 'select count(*)::int n from public.ubkt_documents'))[0].n, 1, 'trước khi siết: tài khoản chưa duyệt đọc được');
  await db.exec(target); await db.exec(target);
  // Khách
  await fails(null, 'select * from public.canh_bao_du_luan');
  await fails(null, 'select * from public.khu_pho_tanmy');
  await fails(null, 'select public.get_my_role()');
  // Tài khoản chưa duyệt
  for (const sql of ['select count(*)::int n from public.ubkt_documents', 'select count(*)::int n from public.canh_bao_du_luan', 'select count(*)::int n from public.contacts']) {
    assert.equal((await ok(pending, sql))[0].n, 0);
  }
  await fails(pending, `insert into public.ubkt_documents(ten) values ('chen')`);
  assert.equal((await ok(pending, `update public.khu_pho_tanmy set ten_khu_pho='sửa' returning id`)).length, 0);
  assert.equal((await ok(pending, 'select public.get_my_role() r'))[0].r, null);
  await fails(pending, `insert into public.profiles values ('${pending}','executive')`);
  // Đơn vị đã duyệt: đọc, ghi bảng cũ; không xóa; không sửa bảng chỉ quản trị ghi
  assert.equal((await ok(unit, 'select count(*)::int n from public.ubkt_documents'))[0].n, 1);
  await ok(unit, `insert into public.ubkt_documents(ten) values ('VB2')`);
  assert.equal((await ok(unit, `delete from public.ubkt_documents returning id`)).length, 0);
  assert.equal((await ok(unit, `update public.khu_pho_tanmy set ten_khu_pho='sửa' returning id`)).length, 0);
  assert.equal((await ok(unit, 'select count(*)::int n from public.contacts'))[0].n, 1);
  // Quản trị
  assert.equal((await ok(admin, `update public.khu_pho_tanmy set ten_khu_pho='KP01' returning id`)).length, 1);
  assert.equal((await ok(admin, 'select public.get_my_role() r'))[0].r, 'vpdu');
  await db.exec(rollback); await db.exec(target);
  console.log('sieu-chat-quyen-truy-cap: đạt');
} finally { await db.close(); }
