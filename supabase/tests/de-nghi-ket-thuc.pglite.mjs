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
const target = read('20261231090000_de_nghi_ket_thuc.sql');
const rollback = readFileSync(new URL('../rollbacks/20261231090000_de_nghi_ket_thuc.rollback.sql', import.meta.url), 'utf8').replaceAll('\r\n','\n');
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
  await db.exec('grant update on public.ubkt_tasks to authenticated');
  await db.exec(definition(role,'create or replace function public.vpdu_set_task_assessment(','$$;\n'));
  await db.exec('grant execute on function public.vpdu_set_task_assessment(text,text) to authenticated');
  await db.exec(read('20261228090000_vpdu_sua_va_luu_vet.sql'));
  const ubkt='10000000-0000-0000-0000-000000000009';
  await db.query('insert into auth.users values($1)',[ubkt]);
  await db.query("insert into public.user_profiles(id,role,approval_status,is_active) values($1,'ubkt','approved',true)",[ubkt]);
  await db.query('insert into public.ubkt_tasks(id,data) values($1,$2)',['finish',{unit:'Ban Xây dựng Đảng',coUnits:['UBND phường'],
    doc:'905-TB/ĐU',conclusion:'Hoàn thiện hồ sơ',deadline:'2026-12-31',loaiNhiemVu:'co_thoi_han',vpduAssessment:'Chưa thẩm định'}]);
  const before=(await db.query("select data from public.ubkt_tasks where id='finish'")).rows[0].data;
  await db.exec(target);
  assert.deepEqual((await db.query("select data from public.ubkt_tasks where id='finish'")).rows[0].data,before);

  const title='Đơn vị đề nghị kết thúc nhiệm vụ';
  const data=async()=> (await db.query("select data from public.ubkt_tasks where id='finish'")).rows[0].data;
  const propose=()=>as(lead,'select public.report_task_progress($1,$2)',[{task_id:'finish',entry_type:'de_nghi_ket_thuc',
    content:'Đã hoàn thành',van_ban_so:'12-BC/BXD',van_ban_ngay:'2026-12-09'},'de_nghi_ket_thuc']);
  const review=(actor,decision,note=null)=>as(actor,'select public.review_task_completion($1,$2,$3) r',['finish',decision,note]);

  await propose();
  assert.equal((await data()).tinhTrangThucHien,'de_nghi_ket_thuc');
  assert.deepEqual(await recipients('finish',title),[vpdu,ubkt].sort());

  await assert.rejects(()=>review(lead,'approved'),/Chỉ VPĐU/);
  await assert.rejects(()=>review(ubnd,'rejected','Không'),/Chỉ VPĐU/);
  await assert.rejects(()=>review(vpdu,'rejected','  '),/lý do trả lại/);
  await assert.rejects(()=>review(vpdu,'khac'),/không hợp lệ/);

  await review(vpdu,'rejected','Bổ sung biên bản nghiệm thu');
  let row=await data();
  assert.equal(row.tinhTrangThucHien,'dang_thuc_hien');
  assert.equal(row.vpduAssessment,'Chưa thẩm định');
  assert.equal(Number(row.soLanTraLai),1);
  const kinds=async()=> (await db.query("select entry_type,content from public.task_progress_logs where task_id='finish' order by created_at,entry_type")).rows;
  assert.deepEqual((await kinds()).filter(r=>r.entry_type==='tra_lai'),[{entry_type:'tra_lai',content:'Bổ sung biên bản nghiệm thu'}]);
  assert.deepEqual(await recipients('finish','Đề nghị kết thúc bị trả lại'),[lead]);
  await assert.rejects(()=>review(vpdu,'approved'),/không còn đề nghị kết thúc/);

  await propose();
  await review(ubkt,'approved','Đạt yêu cầu');
  row=await data();
  assert.equal(row.vpduAssessment,'Hoàn thành');
  assert.equal(row.tinhTrangThucHien,'de_nghi_ket_thuc');
  assert.deepEqual(await recipients('finish','Nhiệm vụ được công nhận hoàn thành'),[lead]);
  assert(( await kinds()).some(r=>r.entry_type==='tham_dinh'&&r.content==='Công nhận hoàn thành: Đạt yêu cầu'));
  const changes=(await db.query("select field,changed_role from public.task_change_logs where task_id='finish' and field in ('vpduAssessment','tinhTrangThucHien') order by changed_at,field")).rows;
  assert.deepEqual(changes,[{field:'tinhTrangThucHien',changed_role:'vpdu'},{field:'vpduAssessment',changed_role:'ubkt'}]);
  await assert.rejects(()=>review(vpdu,'approved'),/không còn đề nghị kết thúc/);

  await as(lead,'select public.report_task_progress($1)',[{task_id:'finish',entry_type:'cap_nhat',content:'Cập nhật thường'}]);
  assert.equal((await data()).latestProgressSummary,'Cập nhật thường');

  await db.exec(rollback);
  assert.equal((await db.query("select count(*)::int n from pg_proc where proname='review_task_completion'")).rows[0].n,0);
  const n=(await recipients('finish',title)).length;
  await propose().catch(()=>{});
  assert.equal((await recipients('finish',title)).length,n);
  console.log('Đạt đề nghị kết thúc: thông báo VPĐU/UBKT, chặn đơn vị, bắt buộc lý do, trả lại, công nhận, lưu vết và rollback.');
} finally {
  await db.close();
}
