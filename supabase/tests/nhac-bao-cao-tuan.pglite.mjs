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
const target = read('20261231100000_nhac_bao_cao_tuan.sql');
const rollback = readFileSync(new URL('../rollbacks/20261231100000_nhac_bao_cao_tuan.rollback.sql', import.meta.url), 'utf8').replaceAll('\r\n','\n');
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
  await db.exec(migration);
  await db.exec(read('20261231090000_de_nghi_ket_thuc.sql'));
  const ubkt='10000000-0000-0000-0000-000000000009';
  await db.query('insert into auth.users values($1)',[ubkt]);
  await db.query("insert into public.user_profiles(id,role,approval_status,is_active) values($1,'ubkt','approved',true)",[ubkt]);
  const rows=[
    ['a-late',{unit:'Ban Xây dựng Đảng',doc:'A1',conclusion:'Chưa báo cáo'}],
    ['a-done',{unit:'Ban Xây dựng Đảng',doc:'A2',conclusion:'Đã xong',vpduAssessment:'Hoàn thành'}],
    ['a-reported',{unit:'Ban Xây dựng Đảng',doc:'A3',conclusion:'Đã báo cáo tuần này'}],
    ['a-finish',{unit:'Ban Xây dựng Đảng',doc:'A4',conclusion:'Chờ thẩm định kết thúc',tinhTrangThucHien:'de_nghi_ket_thuc'}],
    ['u-1',{unit:'UBND phường',doc:'U1',conclusion:'Chưa báo cáo'}],
    ['u-2',{unit:'UBND Phường',doc:'U2',conclusion:'Chưa báo cáo'}],
    ['u-merged',{unit:'UBND Phường',doc:'U3',mergedInto:'u-1'}],
    ['u-deleted',{unit:'UBND Phường',doc:'U4',is_deleted:true}],
    ['m-1',{unit:'MTTQ',doc:'M1',conclusion:'Đã báo cáo',coUnits:['UBND phường']}],
    ['x-1',{unit:'Đơn vị chưa có tài khoản',doc:'X1',conclusion:'Chưa báo cáo'}]
  ];
  for(const [id,data] of rows) await db.query('insert into public.ubkt_tasks(id,data) values($1,$2)',[id,data]);
  await as(lead,'select public.report_task_progress($1)',[{task_id:'a-reported',entry_type:'cap_nhat',content:'Đã cập nhật'}]);
  await as(mttq,'select public.report_task_progress($1)',[{task_id:'m-1',entry_type:'cap_nhat',content:'Đã cập nhật'}]);
  // Ý kiến phối hợp của UBND không được tính là báo cáo của chủ trì; báo cáo cũ (trước thứ Hai) cũng không.
  await as(ubnd,'select public.report_task_progress($1)',[{task_id:'m-1',entry_type:'phoi_hop',content:'Ý kiến phối hợp'}]);
  await as(lead,'select public.report_task_progress($1)',[{task_id:'a-late',entry_type:'cap_nhat',content:'Báo cáo tuần trước'}]);
  await db.query("update public.task_progress_logs set created_at=now()-interval '8 days' where task_id='a-late'");

  const before=(await db.query('select id,data from public.ubkt_tasks order by id')).rows;
  await db.exec(target);
  assert.deepEqual((await db.query('select id,data from public.ubkt_tasks order by id')).rows,before);

  const remind=actor=>as(actor,'select * from public.remind_weekly_reports()');
  await assert.rejects(()=>remind(lead),/Chỉ VPĐU/);
  await assert.rejects(()=>as(lead,'select * from private.remind_weekly_reports()'),/Chỉ VPĐU/);
  await assert.rejects(()=>as(null,'select * from public.remind_weekly_reports()',[],'anon'),/permission denied/);
  const result=await remind(vpdu);
  assert.deepEqual(result.map(r=>[r.unit_name,r.missing,r.recipients]).sort(),[
    ['Ban Xây dựng Đảng',1,1],['Đơn vị chưa có tài khoản',1,0],['UBND Phường',2,1]
  ].sort());
  const title='Nhắc báo cáo tiến độ tuần';
  const notices=async()=> (await db.query('select recipient_id,body,action_page from public.system_notifications where title=$1 order by recipient_id',[title])).rows;
  let sent=await notices();
  assert.deepEqual(sent.map(r=>r.recipient_id),[lead,ubnd].sort());
  assert.match(sent.find(r=>r.recipient_id===ubnd).body,/^Đơn vị còn 2 nhiệm vụ chủ trì chưa báo cáo tiến độ tuần này \(\d\d\/\d\d–\d\d\/\d\d\)\.$/);
  assert.equal(sent[0].action_page,'nhac-bao-cao-tuan');
  await remind(ubkt);
  assert.equal((await notices()).length,2,'mỗi đơn vị chỉ nhận một lời nhắc mỗi ngày');
  assert.equal((await as(lead,'select count(*)::int n from public.system_notifications where title=$1',[title]))[0].n,1);
  await db.exec(rollback);
  assert.equal((await db.query("select count(*)::int n from pg_proc where proname='remind_weekly_reports'")).rows[0].n,0);
  console.log('Đạt nhắc báo cáo tuần: chặn đơn vị, tính đúng nhiệm vụ còn thiếu, bỏ nhiệm vụ đã đóng/đã gộp/đã xóa/chờ kết thúc, một lời nhắc mỗi ngày, rollback.');
} finally {
  await db.close();
}
