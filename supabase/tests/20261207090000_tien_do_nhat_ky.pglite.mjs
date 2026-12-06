import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const { PGlite } = await import(process.env.PGLITE_MODULE ? pathToFileURL(process.env.PGLITE_MODULE).href : '@electric-sql/pglite');
const db = new PGlite();
const read = name => readFileSync(new URL('../migrations/' + name, import.meta.url), 'utf8');
const logs = read('20261002090000_task_grid_rbac_and_weekly_reminders.sql');
const canonical = read('20260731050231_canonical_units_and_unit_scope.sql');
const scope = read('20261005120000_vpdu_scope_and_update_review.sql');
const role = read('20261005090000_task_role_scope.sql');
const getFunction = (sql, name) => {
  const start = sql.indexOf('create or replace function ' + name + '(');
  assert(start >= 0, name);
  return sql.slice(start, sql.indexOf('$$;', sql.indexOf('as $$', start) + 5) + 3);
};
const getBlock = (sql, start, end) => sql.slice(sql.indexOf(start), sql.indexOf(end, sql.indexOf(start)));
const ids = ['admin','vpdu','owner','partner'].map((_,i) => '10000000-0000-0000-0000-00000000000' + (i + 1));
const [admin,vpdu,owner,partner] = ids;
const extension = '20000000-0000-0000-0000-000000000001';
await db.exec(`
  create schema auth; create schema private;
  create role anon; create role authenticated;
  grant usage on schema auth,private to authenticated;
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.user',true),'')::uuid $$;
  create table auth.users(id uuid primary key);
  create table public.user_profiles(id uuid primary key, full_name text, position_title text, role text, approval_status text, is_active boolean, unit_name text);
  create table public.ubkt_tasks(id text primary key, data jsonb not null, created_at timestamptz default now(), updated_at timestamptz default now());
  create table public.ubkt_audit_logs(id text primary key, data jsonb not null);
  create table public.task_update_requests(id uuid primary key, task_id text, status text, proposed_data jsonb, review_note text, reviewed_by uuid, reviewed_at timestamptz);
  grant select on public.ubkt_tasks to authenticated;
`);
for (const [i,uid] of ids.entries()) {
  await db.query('insert into auth.users values($1)',[uid]);
  await db.query("insert into public.user_profiles values($1,'Tên mẫu','Chức vụ mẫu',$2,'approved',true,$3)",[uid,['admin','vpdu','unit','unit'][i],[null,null,'MTTQ','HĐND'][i]]);
}
await db.exec([
 getFunction(logs,'private.is_admin'), getFunction(role,'private.is_full_admin'),
 getFunction(scope,'private.normalize_unit_name'), getFunction(canonical,'private.is_approved_unit'),getFunction(canonical,'private.current_unit'),
 getBlock(logs,'create table if not exists public.task_progress_logs','grant select, insert on public.task_progress_logs')+'grant select, insert on public.task_progress_logs to authenticated;',
 getBlock(logs,'create table if not exists public.system_notifications','grant select, update(read_at) on public.system_notifications')+'grant select, update(read_at) on public.system_notifications to authenticated;',
 getFunction(read('20261003113000_task_grid_v3_performance.sql'),'private.sync_task_progress_snapshot'),
 'create trigger sync_task_progress_snapshot_after_insert after insert on public.task_progress_logs for each row execute function private.sync_task_progress_snapshot();'
].join('\n'));
await db.exec("insert into ubkt_tasks(id,data) values ('T1','{\"unit\":\"MTTQ\",\"coUnit\":\"HĐND\",\"deadline\":\"2026-12-09\",\"status\":\"đang thực hiện\",\"vpduAssessment\":\"Đang xử lý\"}'), ('T2','{\"unit\":\"MTTQ\",\"status\":\"hoàn thành\"}');");
await db.query("insert into task_update_requests(id,task_id,status,proposed_data) values($1,'T1','pending',$2)",[extension,{loai:'gia_han',han_moi:'2026-12-20',ly_do:'Lý do mẫu'}]);
const migration=read('20261207090000_tien_do_nhat_ky.sql');
await db.exec(migration);
await db.exec(migration);

async function as(uid, sql, params=[]) {
  await db.query("select set_config('test.user',$1,false)",[uid]);
  await db.exec('set role authenticated');
  try { return (await db.query(sql,params)).rows; }
  finally { await db.exec('reset role'); }
}
// Use a subquery for a composite result, to guarantee one execution of write RPC.
const insert = (uid,entry,status=null) => as(uid,'select result.* from public.report_task_progress($1,$2) result',[{task_id:'T1',content:'Mẫu',...entry},status]);
await assert.rejects(()=>insert(owner,{entry_type:'chi_dao'}),/row-level security/);
await assert.rejects(()=>insert(partner,{entry_type:'cap_nhat'}),/row-level security/);
await assert.rejects(()=>insert(partner,{entry_type:'dinh_chinh'}),/row-level security|đính chính/);
assert.equal((await insert(partner,{entry_type:'phoi_hop'}))[0].author_position,'Chức vụ mẫu');
assert.equal((await insert(partner,{entry_type:'phan_hoi'}))[0].author_role,'unit');
await assert.rejects(()=>as(owner,'update public.task_progress_logs set content=$1',['Mới']),/permission denied/);
await assert.rejects(()=>as(owner,'delete from public.task_progress_logs'),/permission denied/);
await assert.rejects(()=>insert(owner,{entry_type:'de_nghi_ket_thuc',van_ban_so:'01'}),/check constraint/);
const entry=(await insert(owner,{entry_type:'cap_nhat',ky_bao_cao:'2026-12'},'dang_thuc_hien'))[0];
assert.equal((await insert(owner,{entry_type:'dinh_chinh',corrects_log_id:entry.id}))[0].corrects_log_id,entry.id);
await assert.rejects(()=>insert(partner,{entry_type:'phan_hoi',corrects_log_id:entry.id}),/đính chính/);
await assert.rejects(()=>as(owner,"select public.unit_set_task_deadline('T1','2026-12-16')"),/đã có thời hạn/);
await assert.rejects(()=>as(vpdu,"select public.review_task_extension($1,'approved')",[extension]),/Chỉ Quản trị/);
await as(admin,"select public.review_task_extension($1,'approved')",[extension]);
const [task]=(await db.query("select data from ubkt_tasks where id='T1'")).rows;
assert.equal(task.data.hanBanDau,'2026-12-09');
assert.equal(task.data.deadline,'2026-12-20');
assert.equal(task.data.lichSuGiaHan[0].lyDo,'Lý do mẫu');
assert.equal((await db.query("select count(*)::int n from task_progress_logs where entry_type='gia_han'")).rows[0].n,1);
await as(vpdu,"select public.assess_task_period('T2','2026-12','Đạt')");
const [snapshot]=await as(vpdu,"select result.* from public.close_task_period('2026-12') result");
assert.equal(snapshot.data.totals.total,1);
assert.equal(snapshot.data.totals.recurring,1);
assert.equal(snapshot.data.totals.extended,1);
assert.equal(typeof snapshot.data.totals.stale,"number");
await assert.rejects(()=>as(admin,"select public.close_task_period('2026-12')"),/unique constraint/);
await assert.rejects(()=>as(owner,"select public.close_task_period('2026-11')"),/Không có quyền/);
await insert(vpdu,{entry_type:'chi_dao'});
assert.equal((await db.query("select count(*)::int n from system_notifications where action_page='#nhiem-vu/T1'")).rows[0].n,2);
await db.exec(migration);
assert.equal((await db.query("select data->>'deadline' deadline from ubkt_tasks where id='T1'")).rows[0].deadline,'2026-12-20');
await db.close();
console.log('Đạt: cách ly vai trò, nhật ký bất biến, văn bản bắt buộc, gia hạn, đính chính, chốt kỳ, thông báo và chạy lại.');
