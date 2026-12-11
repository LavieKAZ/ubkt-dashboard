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
const target = read('20261231120000_theo_doi_nghi_quyet.sql');
const rollback = readFileSync(new URL('../rollbacks/20261231120000_theo_doi_nghi_quyet.rollback.sql', import.meta.url), 'utf8').replaceAll('\r\n','\n');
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
    create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table public.resolution_sync_snapshots(id text primary key, payload jsonb);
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


  await db.exec(target);
  const call=(uid,sql,p=[])=>as(uid,sql,p);
  const tq=(uid,sql,p=[])=>as(uid,sql,p);
  // Nhập từ bản đồng bộ Google Sheets.
  await db.query("insert into public.resolution_sync_snapshots values('current',$1)",[{version:1,resolutions:[
    {id:'r1',order:1,number:'57-NQ/TW',title:'Nghị quyết số 57-NQ/TW về khoa học công nghệ',shortTitle:'Khoa học, công nghệ',items:[
      {id:'NQ01-1',unit:'',content:'1. Nâng cao nhận thức',periods:[{key:'KY-01',result:'Đã ban hành kế hoạch',status:'Đang thực hiện',evidence:'KH 1688'}]},
      {id:'NQ01-2',unit:'ubnd phường',content:'2. Hoàn thiện thể chế',periods:[{key:'KY-01',result:'Xong',status:'Hoàn thành',evidence:''}]},
      {id:'NQ01-3',unit:'',content:'3. Hạ tầng',periods:[{key:'KY-01',result:'',status:'Chưa cập nhật'}]}]},
    {id:'r2',order:2,number:'05-NQ/TW',title:'Nghị quyết số 05-NQ/TW về kiểm tra, giám sát',items:[
      {id:'NQ10-1',unit:'UBKT',content:'1. Kiểm tra, giám sát',periods:[]}]}]}]);
  await assert.rejects(()=>call(lead,"select public.nq_nhap_google_sheets('2026-11')"),/Chỉ VPĐU/);
  const imp=(await call(vpdu,"select public.nq_nhap_google_sheets('2026-11') r"))[0].r;
  assert.deepEqual(imp,{nghi_quyet:2,noi_dung:4,bao_cao:2});
  assert.deepEqual((await call(vpdu,"select public.nq_nhap_google_sheets('2026-11') r"))[0].r,imp,'chạy lại không nhân đôi');
  assert.equal((await db.query("select count(*)::int n from public.nq_reports")).rows[0].n,2);
  const it=(await db.query("select id,don_vi_chu_tri from public.nq_items order by id")).rows;
  assert.deepEqual(it.map(r=>[r.id,r.don_vi_chu_tri]),[['NQ01-1',null],['NQ01-2','UBND Phường'],['NQ01-3',null],['NQ10-1','UBKT']]);
  const rep=(await db.query("select item_id,trang_thai,van_ban,nguon from public.nq_reports order by item_id")).rows;
  assert.deepEqual(rep.map(r=>[r.item_id,r.trang_thai,r.van_ban,r.nguon]),[['NQ01-1','dang_thuc_hien','KH 1688','google_sheets'],['NQ01-2','hoan_thanh',null,'google_sheets']]);

  // Giao đơn vị: chỉ VPĐU/UBKT; tên đơn vị được chuẩn hóa, phối hợp không trùng chủ trì.
  await assert.rejects(()=>call(lead,"update public.nq_items set don_vi_chu_tri='Ban Xây dựng Đảng' where id='NQ01-1' returning id").then(r=>{if(!r.length)throw Error('chặn');}),/chặn|permission|policy/);
  await call(vpdu,"update public.nq_items set don_vi_chu_tri='ban xdd', don_vi_phoi_hop=array['UBND phường','Ban Xây dựng Đảng','Không có'] where id='NQ01-1'");
  assert.deepEqual((await db.query("select don_vi_chu_tri c,don_vi_phoi_hop p,updated_by from public.nq_items where id='NQ01-1'")).rows[0],{c:'Ban Xây dựng Đảng',p:['UBND Phường'],updated_by:vpdu});
  await assert.rejects(()=>call(lead,"insert into public.nq_documents(id,so_hieu,ten) values('x','x','x')"),/policy|permission/);

  // Đơn vị chỉ thấy nội dung được giao.
  const seen=async uid=>(await call(uid,"select id from public.nq_items order by id")).map(r=>r.id);
  assert.deepEqual(await seen(lead),['NQ01-1']);
  assert.deepEqual(await seen(ubnd),['NQ01-1','NQ01-2']);
  assert.deepEqual(await seen(mttq),[]);
  assert.deepEqual(await seen(inactive),[]);
  assert.equal((await seen(vpdu)).length,4);
  assert.equal((await call(mttq,"select count(*)::int n from public.nq_documents"))[0].n,2);
  assert.deepEqual((await call(lead,"select item_id from public.nq_reports")).map(r=>r.item_id),['NQ01-1']);

  // Báo cáo tháng.
  const ky=(await db.query("select private.nq_current_month() k")).rows[0].k;
  const bc=(uid,p)=>call(uid,"select * from public.nq_bao_cao($1)",[p]);
  const r1=(await bc(lead,{item_id:'NQ01-1',trang_thai:'dang_thuc_hien',ket_qua:' Đã triển khai ',van_ban:'KH 12-KH/ĐU',minh_chung_path:'NQ01-1/u/1-a.pdf',minh_chung_ten:'a.pdf'}))[0];
  assert.equal(r1.ky,ky); assert.equal(r1.vai_tro,'chu_tri'); assert.equal(r1.don_vi,'Ban Xây dựng Đảng'); assert.equal(r1.ket_qua,'Đã triển khai');
  const r2=(await bc(ubnd,{item_id:'NQ01-1',trang_thai:'dang_thuc_hien',ket_qua:'Ý kiến phối hợp'}))[0];
  assert.equal(r2.vai_tro,'phoi_hop');
  await assert.rejects(()=>bc(mttq,{item_id:'NQ01-1',trang_thai:'dang_thuc_hien',ket_qua:'x'}),/không được giao/);
  await assert.rejects(()=>bc(lead,{item_id:'NQ01-1',trang_thai:'dang_thuc_hien',ket_qua:'  '}),/Chưa nhập kết quả/);
  await assert.rejects(()=>bc(lead,{item_id:'NQ01-1',trang_thai:'xong',ket_qua:'x'}),/Chưa chọn tình trạng/);
  await assert.rejects(()=>bc(lead,{item_id:'NQ01-1',ky:'2020-01',trang_thai:'hoan_thanh',ket_qua:'x'}),/đã khóa/);
  await assert.rejects(()=>bc(lead,{item_id:'NQ01-1',trang_thai:'hoan_thanh',ket_qua:'x',minh_chung_path:'NQ01-2/u/a.pdf'}),/không thuộc/);
  assert.equal((await bc(lead,{item_id:'NQ01-1',trang_thai:'hoan_thanh',ket_qua:'x',minh_chung_path:'r2:nghi-quyet/NQ01-1/u/a.pdf'}))[0].minh_chung_path,'r2:nghi-quyet/NQ01-1/u/a.pdf');
  await assert.rejects(()=>call(lead,"insert into public.nq_reports(item_id,ky,trang_thai,ket_qua) values('NQ01-1',$1,'hoan_thanh','x')",[ky]),/permission/);
  // VPĐU nhập thay đơn vị chủ trì, kỳ cũ.
  const r3=(await bc(vpdu,{item_id:'NQ01-2',ky:'2026-10',trang_thai:'hoan_thanh',ket_qua:'Nhập thay'}))[0];
  assert.deepEqual([r3.don_vi,r3.vai_tro,r3.ky],['UBND Phường','chu_tri','2026-10']);
  await assert.rejects(()=>bc(vpdu,{item_id:'NQ01-3',trang_thai:'hoan_thanh',ket_qua:'x'}),/chưa giao/);

  // Minh chứng: cùng quy tắc với nội dung.
  const ev=(uid,id)=>call(uid,'select public.can_access_nq_evidence($1) ok',[id]).then(r=>r[0].ok);
  assert.equal(await ev(lead,'NQ01-1'),true); assert.equal(await ev(lead,'NQ01-2'),false); assert.equal(await ev(vpdu,'NQ10-1'),true);
  await call(lead,"insert into storage.objects values('nq-evidence','NQ01-1/x/a.pdf',$1)",[lead]);
  await assert.rejects(()=>call(lead,"insert into storage.objects values('nq-evidence','NQ01-2/x/a.pdf',$1)",[lead]),/policy/);

  // Trả lại có lý do, gửi thông báo cho tài khoản của đơn vị.
  await assert.rejects(()=>call(lead,"select * from public.nq_danh_gia($1,'da_xem')",[r1.id]),/Chỉ VPĐU/);
  await assert.rejects(()=>call(vpdu,"select * from public.nq_danh_gia($1,'tra_lai','  ')",[r1.id]),/lý do/);
  const back=(await call(vpdu,"select * from public.nq_danh_gia($1,'tra_lai','Bổ sung số liệu')",[r1.id]))[0];
  assert.equal(back.danh_gia,'tra_lai');
  const note=(await db.query("select recipient_id,body,action_page from public.system_notifications where category='nghi-quyet'")).rows;
  assert.deepEqual(note.map(n=>n.recipient_id),[lead]); assert.equal(note[0].body,'57-NQ/TW – Bổ sung số liệu'); assert.equal(note[0].action_page,'resolutions');
  const gs=(await db.query("select id from public.nq_reports where nguon='google_sheets' limit 1")).rows[0].id;
  await assert.rejects(()=>call(vpdu,"select * from public.nq_danh_gia($1,'da_xem')",[gs]),/Không tìm thấy/);

  // Chương trình hành động / kế hoạch thực hiện: một đơn vị chủ trì xây dựng.
  await call(vpdu,"update public.nq_documents set ctr_don_vi='ubnd phường', ctr_han='2026-12-31' where id='57-NQ/TW'");
  assert.equal((await db.query("select ctr_don_vi from public.nq_documents where id='57-NQ/TW'")).rows[0].ctr_don_vi,'UBND Phường');
  const bh=(uid,p)=>call(uid,"select * from public.nq_bao_cao_ban_hanh($1)",[p]);
  const ctr={document_id:'57-NQ/TW',ctr_loai:'chuong_trinh_hanh_dong',ctr_so_hieu:'12-CTr/ĐU',ctr_ngay:'2026-12-05',ctr_trich_yeu:'Chương trình hành động thực hiện NQ 57'};
  await assert.rejects(()=>bh(lead,ctr),/không được giao xây dựng/);
  await assert.rejects(()=>bh(ubnd,{...ctr,ctr_loai:''}),/loại văn bản/);
  await assert.rejects(()=>bh(ubnd,{...ctr,ctr_so_hieu:' '}),/số văn bản/);
  await assert.rejects(()=>bh(ubnd,{...ctr,ctr_ngay:'2099-01-01'}),/Ngày ban hành/);
  await assert.rejects(()=>bh(ubnd,{...ctr,minh_chung_path:'ctr/05-NQ-TW/u/a.pdf'}),/không thuộc/);
  const issued=(await bh(ubnd,{...ctr,minh_chung_path:'ctr/57-NQ-TW/u/1-ctr.pdf',minh_chung_ten:'CTr 12.pdf'}))[0];
  assert.deepEqual([issued.ctr_so_hieu,issued.ctr_ngay instanceof Date?issued.ctr_ngay.toISOString().slice(0,10):String(issued.ctr_ngay).slice(0,10),issued.ctr_minh_chung_ten],['12-CTr/ĐU','2026-12-05','CTr 12.pdf']);
  assert.equal((await db.query("select count(*)::int n from public.system_notifications where title='Đơn vị báo cáo ban hành chương trình, kế hoạch' and recipient_id=$1",[vpdu])).rows[0].n,1);
  await call(ubnd,"insert into storage.objects values('nq-evidence','ctr/57-NQ-TW/x/a.pdf',$1)",[ubnd]);
  await assert.rejects(()=>call(lead,"insert into storage.objects values('nq-evidence','ctr/57-NQ-TW/x/a.pdf',$1)",[lead]),/policy/);
  assert.equal((await call(lead,"select public.can_access_nq_ctr_evidence('57-NQ-TW') ok"))[0].ok,false);
  assert.equal((await call(vpdu,"select public.can_access_nq_ctr_evidence('57-NQ-TW') ok"))[0].ok,true);
  // NQ 05 giao Ban Xây dựng Đảng xây dựng kế hoạch, chưa ban hành.
  await call(vpdu,"update public.nq_documents set ctr_don_vi='Ban Xây dựng Đảng' where id='05-NQ/TW'");

  // Nhắc báo cáo tổng hợp: nhiệm vụ tuần + Nghị quyết tháng + chương trình chưa ban hành, một thông báo mỗi đơn vị.
  await db.query("insert into public.ubkt_tasks(id,data) values('kl-1',$1),('kl-2',$2)",[{unit:'UBKT',doc:'KL1'},{unit:'Ban Xây dựng Đảng',doc:'KL2',vpduAssessment:'Hoàn thành'}]);
  await db.query("update public.nq_items set don_vi_chu_tri='UBKT' where id='NQ10-1'");
  const tong=async gui=>(await call(vpdu,"select * from public.nhac_bao_cao_tong_hop($1)",[gui])).map(r=>[r.don_vi,r.nhiem_vu,r.nghi_quyet,r.chuong_trinh,r.nguoi_nhan]);
  const before=(await db.query("select count(*)::int n from public.system_notifications")).rows[0].n;
  // NQ01-1 có báo cáo mới nhất 'hoan_thanh' chưa bị trả lại -> đủ; NQ01-2 (UBND) và NQ10-1 (UBKT) còn thiếu.
  assert.deepEqual(await tong(false),[['Ban Xây dựng Đảng',0,0,1,1],['UBKT',1,1,0,0],['UBND Phường',0,1,0,1]]);
  assert.equal((await db.query("select count(*)::int n from public.system_notifications")).rows[0].n,before,'xem trước không gửi');
  await tong(true);
  const sent=(await db.query("select recipient_id,body,action_page from public.system_notifications where title='Nhắc báo cáo tình hình thực hiện' order by recipient_id")).rows;
  assert.deepEqual(sent.map(r=>r.recipient_id),[lead,ubnd]);
  assert.match(sent[0].body,/^Đề nghị đơn vị báo cáo: 1 chương trình hành động, kế hoạch thực hiện Nghị quyết chưa ban hành\.$/);
  assert.match(sent[1].body,/^Đề nghị đơn vị báo cáo: 1 nội dung Nghị quyết chưa báo cáo kết quả tháng \d\d\/\d{4}\.$/);
  assert.equal(sent[1].action_page,'resolutions');
  await tong(true);
  assert.equal((await db.query("select count(*)::int n from public.system_notifications where title='Nhắc báo cáo tình hình thực hiện'")).rows[0].n,2,'mỗi ngày một lần');
  // Lần báo cáo mới nhất bị trả lại thì vẫn tính là thiếu.
  const latest=(await db.query("select id from public.nq_reports where item_id='NQ01-1' and vai_tro='chu_tri' and ky=$1 order by created_at desc limit 1",[ky])).rows[0].id;
  await call(vpdu,"select * from public.nq_danh_gia($1,'tra_lai','Thiếu minh chứng')",[latest]);
  assert.deepEqual((await tong(false))[0],['Ban Xây dựng Đảng',0,1,1,1]);
  await assert.rejects(()=>call(lead,"select * from public.nhac_bao_cao_tong_hop(false)"),/Chỉ VPĐU/);
  await assert.rejects(()=>as(null,"select * from public.nhac_bao_cao_tong_hop(false)",[],'anon'),/permission/);

  await db.exec(rollback);
  assert.equal((await db.query("select count(*)::int n from pg_proc where proname like 'nq\\_%' or proname='nhac_bao_cao_tong_hop'")).rows[0].n,0);
  console.log('Đạt theo dõi Nghị quyết: nhập từ Google Sheets chạy lại không trùng, giao đơn vị chuẩn hóa, đơn vị chỉ thấy nội dung được giao, báo cáo tháng khóa kỳ cũ, VPĐU nhập thay, minh chứng đúng nội dung, trả lại có lý do và thông báo, chương trình/kế hoạch do một đơn vị chủ trì báo cáo ban hành, nhắc tổng hợp nhiệm vụ tuần + Nghị quyết tháng + chương trình chưa ban hành, rollback.');
} finally {
  await db.close();
}
