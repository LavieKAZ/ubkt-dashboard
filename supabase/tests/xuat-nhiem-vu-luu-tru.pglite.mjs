import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const { PGlite } = await import(process.env.PGLITE_MODULE ? pathToFileURL(process.env.PGLITE_MODULE).href : '@electric-sql/pglite');
const db = new PGlite();
const mig = readFileSync(new URL('../migrations/20261231190000_xuat_nhiem_vu_luu_tru.sql', import.meta.url), 'utf8');
const ids = { vpdu: '30000000-0000-0000-0000-000000000001', unit: '30000000-0000-0000-0000-000000000002' };
async function as(uid, sql) {
  await db.query("select set_config('test.user', $1, false)", [uid || '']);
  await db.exec(uid ? 'set role authenticated' : 'set role anon');
  try { return (await db.query(sql)).rows; } finally { await db.exec('reset role'); }
}
try {
  await db.exec(`
    create schema auth; create schema private; create schema luu_tru; create role anon; create role authenticated;
    grant usage on schema auth to authenticated, anon;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.user', true),'')::uuid $$;
    create table public.user_profiles(id uuid primary key, role text, approval_status text, is_active boolean);
    insert into public.user_profiles values ('${ids.vpdu}','vpdu','approved',true), ('${ids.unit}','unit','approved',true);
    create table luu_tru.ubkt_tasks(id text primary key, data jsonb, created_at timestamptz default now(), updated_at timestamptz, luu_tru_luc timestamptz default now(), dot_luu_tru text default 'Lưu trữ ngày 15/12/2026');
    insert into luu_tru.ubkt_tasks(id, data) values ('a','{"group":"Thông báo kết luận","doc":"TB 1","task":"ND 1","unit":"UBND","order":2,"deadline":"2026-10-30","status":"hoàn thành"}'),
      ('b','{"group":"Ý kiến chỉ đạo của TTĐU","doc":"CV 1","task":"ND 2","order":"x"}');
  `);
  await db.exec(mig);
  const rows = await as(ids.vpdu, 'select * from public.xuat_nhiem_vu_luu_tru()');
  assert.equal(rows.length, 2);
  assert.equal(rows[0].nguon, 'Ý kiến chỉ đạo của TTĐU');
  assert.equal(rows[1].thoi_han, '2026-10-30');
  await assert.rejects(() => as(ids.unit, 'select * from public.xuat_nhiem_vu_luu_tru()'));
  await assert.rejects(() => as(null, 'select * from public.xuat_nhiem_vu_luu_tru()'));
  await assert.rejects(() => as(ids.vpdu, 'select * from luu_tru.ubkt_tasks'));
  console.log('Đạt: tải nhiệm vụ lưu trữ chỉ cho Quản trị, VPĐU, UBKT; đơn vị, khách bị chặn; không đọc thẳng được bảng lưu trữ.');
} finally { await db.close(); }
