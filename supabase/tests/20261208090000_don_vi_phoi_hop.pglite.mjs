import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const { PGlite } = await import(process.env.PGLITE_MODULE ? pathToFileURL(process.env.PGLITE_MODULE).href : '@electric-sql/pglite');
const db = new PGlite();
const read = file => readFileSync(new URL('../migrations/' + file, import.meta.url), 'utf8').replaceAll('\r\n','\n');
const logs = read('20261002090000_task_grid_rbac_and_weekly_reminders.sql');
const canonical = read('20260731050231_canonical_units_and_unit_scope.sql');
const scope = read('20261005120000_vpdu_scope_and_update_review.sql');
const role = read('20261005090000_task_role_scope.sql');
const previous = read('20261207090000_tien_do_nhat_ky.sql');
const migration = read('20261208090000_don_vi_phoi_hop.sql');
function definition(sql, start, end = ';\n') {
  const a = sql.indexOf(start), b = sql.indexOf(end, a + start.length);
  assert(a >= 0 && b > a, start);
  return sql.slice(a, b + end.trimEnd().length);
}
const fn = (sql, name) => definition(sql, 'create or replace function private.' + name + '(', '$$;\n');
const policy = (sql, name) => definition(sql, 'create policy ' + name + '\n');
const [vpdu, lead, ubnd, mttq, hdnd, military, inactive, pending] =
  Array.from({ length: 8 }, (_, i) => '10000000-0000-0000-0000-00000000000' + (i + 1));

async function as(uid, sql, params = [], roleName = 'authenticated') {
  await db.query("select set_config('test.user', $1, false)", [uid]);
  await db.exec(roleName === 'anon' ? 'set role anon' : 'set role authenticated');
  try { return (await db.query(sql, params)).rows; }
  finally { await db.exec('reset role'); }
}
const assignment = 'Được giao phối hợp thực hiện nhiệm vụ';
const directive = 'Có ý kiến chỉ đạo';
const recipients = async (id, title) => (await db.query(
  'select recipient_id from public.system_notifications where action_page=$1 and title=$2 order by recipient_id',
  ['#nhiem-vu/' + id,title]
)).rows.map(row => row.recipient_id);

try {
  await db.exec(`
    create schema auth; create schema private; create schema storage;
    create role anon; create role authenticated;
    grant usage on schema auth,private,storage to authenticated;
    grant usage on schema private to anon;
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('test.user', true),'')::uuid $$;
    create function storage.foldername(name text) returns text[] language sql immutable as
      $$ select string_to_array(name, '/') $$;
    create table auth.users(id uuid primary key);
    create table public.user_profiles(id uuid primary key, full_name text, position_title text, role text, approval_status text, is_active boolean, unit_name text);
    create table public.ubkt_tasks(id text primary key, data jsonb not null, created_at timestamptz default now(), updated_at timestamptz default now());
    create table public.ubkt_audit_logs(id text primary key, data jsonb not null);
    create table public.task_update_requests(id uuid primary key default gen_random_uuid(), task_id text, requested_by uuid,
      unit_name text, status text, proposed_data jsonb, review_note text, reviewed_by uuid, reviewed_at timestamptz);
    create table storage.objects(bucket_id text, name text, owner_id text);
    alter table public.ubkt_tasks enable row level security;
    alter table public.task_update_requests enable row level security;
    alter table storage.objects enable row level security;
    grant select on public.ubkt_tasks to authenticated;
    grant insert on public.task_update_requests to authenticated;
    grant select,insert on storage.objects to authenticated;
  `);
  for (const [id, roleName, unit, approval = 'approved', active = true] of [
    [vpdu,'vpdu',null],[lead,'unit','Ban Xây dựng Đảng'],[ubnd,'unit','UBND Phường'],
    [mttq,'unit','MTTQ'],[hdnd,'unit','HĐND'],[military,'unit','BCHQS'],
    [inactive,'unit','BCHQS','approved',false],[pending,'unit','UBND Phường','pending']
  ]) {
    await db.query('insert into auth.users values($1)',[id]);
    await db.query("insert into public.user_profiles values($1,'Tài khoản mẫu','Chuyên viên',$2,$3,$4,$5)",
      [id,roleName,approval,active,unit]);
  }
  await db.exec([
    fn(logs,'is_admin'),fn(role,'is_full_admin'),fn(scope,'normalize_unit_name'),
    fn(canonical,'is_approved_unit'),fn(canonical,'current_unit'),
    policy(canonical,'ubkt_tasks_read_assigned_or_admin'),policy(canonical,'task_update_requests_submit_assigned'),
    logs.slice(logs.indexOf('create table if not exists public.task_progress_logs'),logs.indexOf('insert into storage.buckets')),
    logs.slice(logs.indexOf('create table if not exists public.system_notifications'),logs.indexOf('grant select, update(read_at) on public.system_notifications'))+'grant select, update(read_at) on public.system_notifications to authenticated;',
    policy(logs,'task_evidence_read_scope'),policy(logs,'task_evidence_insert_scope'),
    fn(read('20261003113000_task_grid_v3_performance.sql'),'sync_task_progress_snapshot'),
    'create trigger sync_task_progress_snapshot_after_insert after insert on public.task_progress_logs for each row execute function private.sync_task_progress_snapshot();'
  ].join('\n'));
  await db.exec(previous);
  const initial = [
    ['multi',{unit:'Ban Xây dựng Đảng',coUnits:['UBND phường','Ủy ban MTTQ phường'],doc:'901-TB/ĐU',
      conclusion:'K'.repeat(225),deadline:'2026-12-09',loaiNhiemVu:'co_thoi_han'}],
    ['placeholder',{unit:'Ban Xây dựng Đảng',coUnit:'Chưa xác định đơn vị'}],
    ['legacy',{unit:'Ban Xây dựng Đảng',coUnit:'UBND Phường'}],
    ['empty',{unit:'Ban Xây dựng Đảng',coUnits:[],coUnit:'UBND Phường'}]
  ];
  for (const [id,data] of initial) await db.query('insert into public.ubkt_tasks(id,data) values($1,$2)',[id,data]);
  const original = (await db.query('select id,data from public.ubkt_tasks order by id')).rows;
  await db.exec(migration);
  await db.exec(migration);
  assert.deepEqual((await db.query('select id,data from public.ubkt_tasks order by id')).rows,original);
  assert.deepEqual(await recipients('multi',assignment),[]);

  const normalize = async data => (await as(ubnd,'select private.task_co_units($1) units',[data]))[0].units;
  assert.deepEqual(await normalize({unit:'Ban Xây dựng Đảng',coUnit:' UBND; ubnd phường, MTTQ; Ban Xây dựng Đảng, Chưa xác định đơn vị'}),['MTTQ','UBND Phường']);
  assert.deepEqual(await normalize({coUnits:['UBND phường','Ủy ban MTTQ phường',null,7],coUnit:'HĐND'}),['MTTQ','UBND Phường']);
  assert.deepEqual(await normalize({coUnits:[],coUnit:'UBND'}),[]);
  assert.deepEqual(await normalize({coUnit:'Chưa xác định đơn vị'}),[]);
  assert.deepEqual(await normalize(null),[]);
  await assert.rejects(()=>as('',"select private.task_co_units('{}')",[],'anon'),/permission denied/);

  const visible = async (id, table) => (await as(id, 'select * from ' + table)).length;
  const report = (uid,id,type,extra = {}) => as(uid,'select e.* from public.report_task_progress($1) e',[
    {task_id:id,entry_type:type,content:'Nội dung mẫu',ky_bao_cao:'2026-12',...extra}
  ]);
  const request = (uid,unit,type) => as(uid,
    'insert into public.task_update_requests(task_id,requested_by,unit_name,status,proposed_data) values($1,$2,$3,$4,$5)',
    ['multi',uid,unit,'pending',{loai:type,han_moi:'2026-12-30',ly_do:'Mẫu'}]
  );
  assert.deepEqual((await as(ubnd,'select id from public.ubkt_tasks order by id')).map(row=>row.id),['legacy','multi']);
  assert.deepEqual((await as(mttq,'select id from public.ubkt_tasks order by id')).map(row=>row.id),['multi']);
  assert.equal(await visible(hdnd,'public.ubkt_tasks'),0);
  assert.equal(await visible(pending,'public.ubkt_tasks'),0);

  await report(lead,'multi','cap_nhat');
  await report(lead,'multi','de_nghi_ket_thuc',{van_ban_so:'901-TB',van_ban_ngay:'2026-12-10'});
  await report(ubnd,'multi','phoi_hop');
  await report(ubnd,'multi','phan_hoi');
  await report(mttq,'multi','phoi_hop');
  await report(ubnd,'legacy','phoi_hop');
  for (const partner of [ubnd,mttq]) {
    for (const type of ['cap_nhat','de_nghi_ket_thuc','gia_han']) {
      await assert.rejects(()=>report(partner,'multi',type,{van_ban_so:'901-TB',van_ban_ngay:'2026-12-10'}),/row-level security/);
    }
  }
  await assert.rejects(()=>request(ubnd,'UBND Phường','gia_han'),/row-level security/);
  await request(ubnd,'UBND Phường','cap_nhat');
  await request(lead,'Ban Xây dựng Đảng','gia_han');
  await assert.rejects(()=>report(hdnd,'multi','phoi_hop'),/row-level security/);
  await assert.rejects(()=>report(ubnd,'placeholder','phoi_hop'),/row-level security/);
  await assert.rejects(()=>as(ubnd,"update public.task_progress_logs set content='Sửa'"),/permission denied/);
  await assert.rejects(()=>as(ubnd,'delete from public.task_progress_logs'),/permission denied/);
  assert.equal(await visible(ubnd,'public.task_progress_logs'),6);
  assert.equal(await visible(mttq,'public.task_progress_logs'),5);
  assert.equal(await visible(hdnd,'public.task_progress_logs'),0);

  const evidence = (actor,owner=actor,bucket='task-evidence') => as(actor,
    'insert into storage.objects(bucket_id,name,owner_id) values($1,$2,$3)',[bucket,'multi/' + actor + '/mau.pdf',owner]);
  await evidence(lead);
  await evidence(ubnd);
  await evidence(mttq);
  await assert.rejects(()=>evidence(ubnd,lead),/row-level security/);
  await assert.rejects(()=>evidence(ubnd,ubnd,'khac'),/row-level security/);
  await assert.rejects(()=>evidence(hdnd),/row-level security/);
  assert.equal(await visible(ubnd,'storage.objects'),3);
  assert.equal(await visible(hdnd,'storage.objects'),0);

  await report(vpdu,'multi','chi_dao');
  assert.deepEqual(await recipients('multi',directive),[lead,ubnd,mttq]);
  const update = data => db.query("update public.ubkt_tasks set data=data||$1::jsonb where id='multi'",[data]);
  const units = ['UBND Phường','MTTQ','BCHQS'];
  await update({coUnits:units});
  assert.deepEqual(await recipients('multi',assignment),[military]);
  await update({coUnits:units.slice().reverse()});
  await update({coUnits:units.slice(0,2)});
  await update({coUnits:units});
  assert.deepEqual(await recipients('multi',assignment),[military]);
  await db.query('insert into public.ubkt_tasks(id,data) values($1,$2)',['new',{...initial[0][1],coUnits:units}]);
  assert.deepEqual(await recipients('new',assignment),[ubnd,mttq,military]);
  const [notification] = (await db.query("select body,dedupe_key from public.system_notifications where action_page='#nhiem-vu/new' and recipient_id=$1",[ubnd])).rows;
  assert.equal(notification.body,'901-TB/ĐU · '+'K'.repeat(200));
  assert.equal(notification.dedupe_key,'phoi-hop-new-UBND Phường');

  await db.exec(migration);
  await update({coUnits:units});
  assert.deepEqual(await recipients('multi',assignment),[military]);
  console.log('Đạt Phiếu 26: chuẩn hóa, 6 chính sách RLS, giới hạn gia hạn, tệp, thông báo, tương thích cũ và chạy lặp.');
} finally {
  await db.close();
}
