import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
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
  assert.deepEqual((await db.query('select id,data from public.ubkt_tasks order by id')).rows,original);
  assert.deepEqual(await recipients('multi',assignment),[]);


  await db.exec('grant update on public.ubkt_tasks to authenticated');
  await db.exec(definition(role,'create or replace function public.vpdu_set_task_assessment(','$$;\n'));
  await db.exec('grant execute on function public.vpdu_set_task_assessment(text,text) to authenticated');
  await db.exec(read('20261228090000_vpdu_sua_va_luu_vet.sql'));

  const update=(actor,id,delta)=>as(actor,
    'update public.ubkt_tasks set data=data||$2::jsonb where id=$1 returning data',[id,delta]);
  const count=async(id,field)=>(await db.query(
    'select count(*)::int n from public.task_change_logs where task_id=$1 and field=$2',[id,field])).rows[0].n;
  await update(vpdu,'multi',{conclusion:'Kết luận đã điều chỉnh'});
  assert.equal(await count('multi','conclusion'),1);
  await assert.rejects(()=>update(vpdu,'multi',{status:'hoàn thành'}),/chỉ được điều chỉnh/);
  await assert.rejects(()=>update(vpdu,'multi',{mergedInto:'legacy'}),/chỉ được điều chỉnh/);
  await as(vpdu,"select public.vpdu_set_task_assessment('empty','Hoàn thành')");
  await db.query("insert into public.ubkt_tasks(id,data) values($1,$2)",['recurring-done',{unit:'Ban Xây dựng Đảng',loaiNhiemVu:'thuong_xuyen',vpduAssessment:'Hoàn thành'}]);
  await update(vpdu,'recurring-done',{conclusion:'Nội dung thường xuyên đã điều chỉnh'});
  assert.equal(await count('recurring-done','conclusion'),1);
  await assert.rejects(()=>update(vpdu,'empty',{conclusion:'Không cho sửa'}),/đã thẩm định hoàn thành/);
  await as(lead,'select public.report_task_progress($1)',[{task_id:'multi',entry_type:'cap_nhat',content:'Đơn vị đã cập nhật'}]);
  await assert.rejects(()=>update(vpdu,'multi',{deadline:'2026-12-31'}),/nhập lý do/);
  await assert.rejects(()=>update(vpdu,'multi',{coUnits:['MTTQ']}),/nhập lý do/);
  const [saved]=await update(vpdu,'multi',{deadline:'2026-12-31',_changeReason:'Điều chỉnh lịch triển khai'});
  assert.equal(saved.data._changeReason,undefined);
  assert.equal(await count('multi','deadline'),1);
  const readLog=actor=>as(actor,"select changed_role,reason from public.task_change_logs where task_id='multi' and field='deadline'");
  for(const actor of [vpdu,lead,ubnd,mttq]){
    assert.deepEqual(await readLog(actor),[{changed_role:'vpdu',reason:'Điều chỉnh lịch triển khai'}]);
  }
  assert.deepEqual(await readLog(hdnd),[]);
  assert.deepEqual(await recipients('multi','Điều chỉnh thông tin nhiệm vụ'),[lead,ubnd,mttq]);
  await assert.rejects(()=>as(vpdu,"delete from public.task_change_logs"),/permission denied/);
  assert.deepEqual(await update(lead,'placeholder',{deadline:'2026-12-31'}),[]);
  await as(lead,"select public.unit_set_task_deadline('placeholder','2026-12-31')");
  assert.equal(await count('placeholder','deadline'),1);
  await update(vpdu,'multi',{coUnits:['MTTQ','UBND Phường','HĐND']});
  assert.deepEqual(await recipients('multi',assignment),[hdnd]);
  const admin='10000000-0000-0000-0000-000000000009';
  await db.query("insert into public.user_profiles(id,role,approval_status,is_active) values($1,'ubkt','approved',true)",[admin]);
  for(const [id,unit,doc] of [['merge-lead','Ban Xây dựng Đảng','M1'],['merge-extra','HĐND','M1'],
      ['parallel-lead','Ban Xây dựng Đảng','M2'],['parallel-extra','HĐND','M2']]){
    await db.query('insert into public.ubkt_tasks(id,data) values($1,$2)',[id,{unit,doc,conclusion:'Triển khai kế hoạch'}]);
  }
  const resolve=(actor,ids,lead)=>as(actor,'select id,data from public.resolve_task_lead_duplicates($1,$2)',[ids,lead]);
  await assert.rejects(()=>resolve(vpdu,['merge-lead','merge-extra'],'merge-lead'),/Chỉ Quản trị/);
  const merged=await resolve(admin,['merge-lead','merge-extra'],'merge-lead');
  assert.deepEqual(merged.find(row=>row.id==='merge-lead').data.coUnits,['HĐND']);
  assert.equal(merged.find(row=>row.id==='merge-extra').data.mergedInto,'merge-lead');
  assert.equal(await count('merge-extra','mergedInto'),1);
  await db.query("update public.ubkt_tasks set data=data||'{\"result\":\"Đã cập nhật\"}'::jsonb where id='parallel-extra'");
  await assert.rejects(()=>resolve(admin,['parallel-lead','parallel-extra'],'parallel-lead'),/đã có cập nhật/);
  const parallel=await resolve(admin,['parallel-lead','parallel-extra'],null);
  assert(parallel[0].data.giaoSongSong);
  assert.equal(parallel[0].data.giaoSongSong,parallel[1].data.giaoSongSong);
  assert.equal(await count('parallel-lead','giaoSongSong'),1);

  // ===== Phiếu 28: nguồn Ý kiến chỉ đạo của TTĐU =====
  await db.query('insert into public.ubkt_tasks(id,data) values($1,$2),($3,$4)',[
    'legacy-cv1',{group:'Công văn chỉ đạo',doc:'CV-01',unit:'Ban Xây dựng Đảng',conclusion:'Việc 1'},
    'legacy-cv2',{group:'Công văn chỉ đạo',doc:'CV-02',unit:'HĐND',conclusion:'Việc 2'}]);
  const before=(await db.query("select id,data from public.ubkt_tasks where data->>'group' is distinct from 'Công văn chỉ đạo' order by id")).rows;
  const p28=read('20261230090000_nguon_chi_dao_ttdu.sql');
  await db.exec(p28);
  assert.deepEqual((await db.query("select id,data from public.ubkt_tasks where id not like 'legacy-cv%' order by id")).rows,before,'không đổi dòng khác');
  const moved=(await db.query("select id,data from public.ubkt_tasks where id like 'legacy-cv%' order by id")).rows;
  assert.deepEqual(moved.map(r=>r.data.group),['Ý kiến chỉ đạo của TTĐU','Ý kiến chỉ đạo của TTĐU']);
  assert(moved.every(r=>r.data._changeReason===undefined));
  assert.deepEqual((await db.query("select reason from public.task_change_logs where task_id='legacy-cv1' and field='group'")).rows,
    [{reason:'Chuyển nhóm Công văn chỉ đạo sang Ý kiến chỉ đạo của TTĐU'}]);
  await assert.rejects(()=>db.exec(p28),/đúng 2 dòng/,'chạy lại thì dừng, không đổi thêm');
  await db.exec('rollback').catch(()=>{});
  await db.query('insert into public.ubkt_tasks(id,data) values($1,$2)',['cd-1',{group:'Ý kiến chỉ đạo của TTĐU',doc:'125/UBND-VP',
    coQuanBanHanh:'UBND phường',trichYeu:'Về rà soát hồ sơ',nguoiChiDao:'pho_bi_thu_tt',ngayButPhe:'2026-12-08',
    conclusion:'Giao Ban Xây dựng Đảng tham mưu',unit:'Ban Xây dựng Đảng',coUnits:[]}]);
  await update(vpdu,'cd-1',{trichYeu:'Về rà soát hồ sơ đảng viên',nguoiChiDao:'bi_thu',ngayButPhe:'2026-12-09',soDen:'88'});
  for(const field of ['trichYeu','nguoiChiDao','ngayButPhe','soDen'])assert.equal(await count('cd-1',field),1,field);
  await assert.rejects(()=>update(vpdu,'cd-1',{vpduAssessment:'Hoàn thành'}),/chỉ được điều chỉnh/);
  await update(vpdu,'cd-1',{coUnits:['UBND Phường']});
  const [note]=(await db.query("select body from public.system_notifications where action_page='#nhiem-vu/cd-1' and title=$1",[assignment])).rows;
  assert.match(note.body,/^Văn phòng Đảng ủy giao nhiệm vụ theo ý kiến chỉ đạo của Bí thư Đảng ủy tại văn bản 125\/UBND-VP\. · Giao Ban/);
  assert.deepEqual(await as(ubnd,"select id from public.ubkt_tasks where id='cd-1'"),[{id:'cd-1'}],'đơn vị phối hợp đọc được');
  await update(vpdu,'legacy',{coUnits:['HĐND']});
  const [plain]=(await db.query("select body from public.system_notifications where action_page='#nhiem-vu/legacy' and title=$1 and recipient_id=$2",[assignment,hdnd])).rows;
  assert.ok(!/ý kiến chỉ đạo/.test(plain.body),'thông báo nhiệm vụ kết luận giữ như cũ');
  const sources=createRequire(import.meta.url)('../../assets/task-sources.20271229a.js');
  for(const key of ['bi_thu','pho_bi_thu_tt','pho_bi_thu_ct']){
    assert.equal((await db.query('select private.director_label($1) l',[key])).rows[0].l,sources.directorLabel(key),'đồng bộ nhãn '+key);
  }
  for(const [raw,key] of [['bt','bi_thu'],['Bí thư','bi_thu'],['tt','pho_bi_thu_tt'],['Chủ tịch UBND','pho_bi_thu_ct'],['ct','pho_bi_thu_ct']])
    assert.equal(sources.normalizeDirector(raw),key,raw);
  await db.exec(read('../rollbacks/20261230090000_nguon_chi_dao_ttdu.rollback.sql'));
  assert.deepEqual((await db.query("select data->>'group' g from public.ubkt_tasks where id like 'legacy-cv%' order by id")).rows.map(r=>r.g),['Công văn chỉ đạo','Công văn chỉ đạo']);
  await assert.rejects(()=>update(vpdu,'cd-1',{trichYeu:'Sau rollback'}),/chỉ được điều chỉnh/);
  await db.exec(read('20261230100000_thong_bao_xoa.sql'));
  const [mine]=(await db.query("select id from public.system_notifications where recipient_id=$1 limit 1",[ubnd])).rows;
  assert.equal((await as(ubnd,'update public.system_notifications set dismissed_at=now() where id=$1 returning id',[mine.id])).length,1,'người nhận ẩn được');
  assert.equal((await as(hdnd,'update public.system_notifications set dismissed_at=now() where id=$1 returning id',[mine.id])).length,0,'người khác không ẩn được');
  await assert.rejects(()=>as(ubnd,"update public.system_notifications set title='x' where id=$1",[mine.id]),/permission denied/);
  await assert.rejects(()=>as(ubnd,'delete from public.system_notifications where id=$1',[mine.id]),/permission denied/);
  await db.exec(read('../rollbacks/20261230100000_thong_bao_xoa.rollback.sql'));
  await db.exec(read('20261230100000_thong_bao_xoa.sql'));
  console.log('Đạt Phiếu 28: chuyển đúng 2 dòng có lý do, VPĐU sửa và ghi vết trường bút phê, thông báo theo nguồn, đồng bộ nhãn, rollback.');
  console.log('Đạt rà soát: gộp giữ dòng gốc, chặn gộp dòng đã cập nhật, đánh dấu song song và lưu vết.');
  console.log('Đạt quyền VPĐU, khóa hoàn thành, lý do, thông báo, lưu vết, phạm vi đọc và hai RPC cũ.');
} finally {
  await db.close();
}
