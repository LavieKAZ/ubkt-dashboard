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
const target = read('20261231110000_luu_tru_cloudflare.sql');
const rollback = readFileSync(new URL('../rollbacks/20261231110000_luu_tru_cloudflare.rollback.sql', import.meta.url), 'utf8').replaceAll('\r\n','\n');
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
    create role anon; create role authenticated; create role service_role bypassrls;
    grant usage on schema auth,private,storage to authenticated;
    grant usage on schema private to anon;
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('test.user', true),'')::uuid $$;
    create function storage.foldername(name text) returns text[] language sql immutable as
      $$ select string_to_array(name, '/') $$;
    create table auth.users(id uuid primary key);
    create table public.user_profiles(id uuid primary key, full_name text, position_title text, role text, approval_status text, is_active boolean, unit_name text);
    create table public.ubkt_tasks(id text primary key, data jsonb not null, created_at timestamptz default now(), updated_at timestamptz default now());
    create table public.ubkt_audit_logs(id text primary key, data jsonb not null, created_at timestamptz default now(), updated_at timestamptz default now());
    grant select,delete on public.ubkt_audit_logs to service_role; grant select on public.ubkt_tasks to service_role;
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

  for(const [id,data] of [['t-lead',{unit:'Ban Xây dựng Đảng'}],['t-co',{unit:'MTTQ',coUnits:['UBND phường']}],['t-x',{unit:'HĐND'}]])
    await db.query('insert into public.ubkt_tasks(id,data) values($1,$2)',[id,data]);
  const add=(id,at,note)=>db.query('insert into public.ubkt_audit_logs(id,data,created_at,updated_at) values($1,$2,$3,$3)',[id,{action:note,ghi:'Nhật ký "có ngoặc" và dấu tiếng Việt'},at]);
  await add('a1','2020-01-01 00:30+07','Đầu tháng 1 giờ VN');
  await add('a2','2020-01-31 23:59+07','Cuối tháng 1');
  await add('a3','2019-12-31 23:30+07','Tháng 12 năm trước');
  await add('b1','2020-02-01 00:00+07','Tháng 2');
  await db.query("insert into public.ubkt_audit_logs(id,data) values('now1','{}')");
  await db.exec(target);
  await db.exec('grant usage on schema private to service_role;');
  const svc=async(sql,p=[])=>{await db.exec('set role service_role');try{return (await db.query(sql,p)).rows;}finally{await db.exec('reset role');}};

  // Quyền minh chứng: đúng như quy tắc kho task-evidence.
  const can=(uid,id)=>as(uid,'select public.can_access_task_evidence($1) ok',[id]).then(r=>r[0].ok);
  assert.equal(await can(vpdu,'t-x'),true);
  assert.equal(await can(lead,'t-lead'),true);
  assert.equal(await can(ubnd,'t-co'),true,'đơn vị phối hợp');
  assert.equal(await can(mttq,'t-co'),true);
  assert.equal(await can(ubnd,'t-lead'),false);
  assert.equal(await can(inactive,'t-lead'),false);
  assert.equal(await can(pending,'t-co'),false);
  assert.equal(await can(lead,'khong-co'),false);
  await assert.rejects(()=>as(null,'select public.can_access_task_evidence($1)',['t-lead'],'anon'),/permission denied/);
  assert.equal((await as(vpdu,'select public.ktgs_la_quan_tri() ok'))[0].ok,true);
  assert.equal((await as(lead,'select public.ktgs_la_quan_tri() ok'))[0].ok,false);

  // Hàm nhật ký: chỉ chương trình lưu trữ (service_role) được gọi.
  for(const sql of ["select * from public.nhat_ky_cac_thang_can_luu(6)","select public.nhat_ky_xuat_thang('2020-01')",
    "select * from public.nhat_ky_thong_ke_thang('2020-01')","select public.nhat_ky_xoa_thang_da_luu('2020-01',2,'x','k')","select private.nhat_ky_thang_bytes('2020-01')"]){
    await assert.rejects(()=>as(vpdu,sql),/permission denied/,sql);
  }
  assert.deepEqual((await svc('select thang,so_dong::int n from public.nhat_ky_cac_thang_can_luu(6)')).map(r=>[r.thang,r.n]),[['2019-12',1],['2020-01',2],['2020-02',1]]);
  const bytes=(await svc("select public.nhat_ky_xuat_thang('2020-01') b"))[0].b;
  const text=new TextDecoder().decode(bytes);
  const lines=text.trimEnd().split('\n').map(JSON.parse);
  assert.deepEqual(lines.map(l=>l.id),['a1','a2'],'ranh giới tháng theo giờ Việt Nam');
  assert.equal(lines[0].data.ghi,'Nhật ký "có ngoặc" và dấu tiếng Việt');
  const st=(await svc("select * from public.nhat_ky_thong_ke_thang('2020-01')"))[0];
  const {createHash}=await import('node:crypto');
  assert.equal(st.so_dong,2); assert.equal(Number(st.so_byte),bytes.length);
  assert.equal(st.md5,createHash('md5').update(bytes).digest('hex'));
  await assert.rejects(()=>svc("select public.nhat_ky_xoa_thang_da_luu('2020-01',2,'sai','k')"),/không khớp/);
  await assert.rejects(()=>svc("select public.nhat_ky_xoa_thang_da_luu('2020-01',3,$1,'k')",[st.md5]),/không khớp/);
  // Có dòng mới chen vào sau khi xuất: md5 đổi nên không xóa.
  await add('a4','2020-01-15 10:00+07','Chen vào');
  await assert.rejects(()=>svc("select public.nhat_ky_xoa_thang_da_luu('2020-01',2,$1,'k')",[st.md5]),/không khớp/);
  await db.query("delete from public.ubkt_audit_logs where id='a4'");
  assert.equal((await svc("select public.nhat_ky_xoa_thang_da_luu('2020-01',2,$1,'nhat-ky/2020-01.ndjson') n",[st.md5]))[0].n,2);
  assert.deepEqual((await db.query("select id from public.ubkt_audit_logs order by id")).rows.map(r=>r.id),['a3','b1','now1']);
  const rec=(await db.query("select * from public.ktgs_luu_tru_nhat_ky")).rows;
  assert.equal(rec.length,1); assert.equal(rec[0].so_dong,2); assert.equal(rec[0].r2_key,'nhat-ky/2020-01.ndjson');
  assert.equal((await as(vpdu,'select count(*)::int n from public.ktgs_luu_tru_nhat_ky'))[0].n,1);
  assert.equal((await as(lead,'select count(*)::int n from public.ktgs_luu_tru_nhat_ky'))[0].n,0);
  const thisMonth=(await db.query("select to_char(now() at time zone 'Asia/Ho_Chi_Minh','YYYY-MM') m")).rows[0].m;
  await assert.rejects(()=>svc("select public.nhat_ky_xoa_thang_da_luu($1,1,'x','k')",[thisMonth]),/3 tháng gần nhất/);
  assert.equal((await db.query("select count(*)::int n from public.ubkt_audit_logs where id='now1'")).rows[0].n,1);
  await assert.rejects(()=>svc("select public.nhat_ky_xuat_thang('2020-1; drop')"),/không hợp lệ/);
  await db.exec(rollback);
  assert.equal((await db.query("select count(*)::int n from pg_proc where proname like 'nhat_ky_%' or proname='can_access_task_evidence'")).rows[0].n,0);
  assert.equal((await db.query("select count(*)::int n from public.ktgs_luu_tru_nhat_ky")).rows[0].n,1,'giữ sổ ghi khi hoàn tác');
  console.log('Đạt lưu trữ Cloudflare: quyền minh chứng, chặn tài khoản thường, xuất đúng tháng giờ VN, chỉ xóa khi khớp md5 và số dòng, giữ 3 tháng gần nhất, rollback.');
} finally {
  await db.close();
}
