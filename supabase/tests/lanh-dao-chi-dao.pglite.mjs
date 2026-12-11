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
const target = read('20261231120000_lanh_dao_chi_dao.sql');
const rollback = readFileSync(new URL('../rollbacks/20261231120000_lanh_dao_chi_dao.rollback.sql', import.meta.url), 'utf8').replaceAll('\r\n','\n');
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
  const one=async(uid,sql,p=[])=>(await call(uid,sql,p))[0];
  const q=async(sql,p=[])=>(await db.query(sql,p)).rows;

  // 1. Nhập từ Google Sheets: Nghị quyết Trung ương nhóm "11 Nghị quyết", nhiệm vụ, kết quả ban đầu.
  await db.query("insert into public.resolution_sync_snapshots values('current',$1)",[{version:1,resolutions:[
    {id:'r1',order:1,number:'57-NQ/TW',title:'Nghị quyết số 57-NQ/TW về khoa học công nghệ',shortTitle:'Khoa học, công nghệ',items:[
      {id:'NQ01-1',unit:'',content:'1. Nâng cao nhận thức',periods:[{key:'KY-01',result:'Đã ban hành kế hoạch',status:'Đang thực hiện',evidence:'KH 1688'}]},
      {id:'NQ01-2',unit:'ubnd phường',content:'2. Hoàn thiện thể chế',periods:[{key:'KY-01',result:'Xong',status:'Hoàn thành',evidence:''}]},
      {id:'NQ01-3',unit:'',content:'3. Hạ tầng',periods:[{key:'KY-01',result:'',status:'Chưa cập nhật'}]}]},
    {id:'r2',order:2,number:'05-NQ/TW',title:'Nghị quyết số 05-NQ/TW về kiểm tra, giám sát',items:[{id:'NQ10-1',unit:'UBKT',content:'1. Kiểm tra, giám sát',periods:[]}]}]}]);
  await assert.rejects(()=>call(lead,"select public.ld_nhap_google_sheets()"),/Chỉ VPĐU/);
  const imp=(await one(vpdu,"select public.ld_nhap_google_sheets() r")).r;
  assert.deepEqual(imp,{van_ban:2,nhiem_vu:4,bao_cao:2});
  assert.deepEqual((await one(vpdu,"select public.ld_nhap_google_sheets() r")).r,imp,'chạy lại không nhân đôi');
  assert.equal((await q("select count(*)::int n from public.ld_van_ban"))[0].n,2);
  assert.equal((await q("select count(*)::int n from public.ld_bao_cao"))[0].n,2);
  assert.deepEqual((await q("select cap,loai,nhom from public.ld_van_ban where so_hieu='57-NQ/TW'"))[0],{cap:'trung_uong',loai:'nghi_quyet',nhom:'11 Nghị quyết'});
  assert.deepEqual((await q("select nhiem_vu_id,tu_danh_gia from public.ld_bao_cao order by 1")).map(r=>[r.nhiem_vu_id,r.tu_danh_gia]),[['NQ01-1','dung_tien_do'],['NQ01-2','hoan_thanh']]);
  const nq57=(await q("select id from public.ld_van_ban where so_hieu='57-NQ/TW'"))[0].id;
  const nq05=(await q("select id from public.ld_van_ban where so_hieu='05-NQ/TW'"))[0].id;

  // 2. Hệ thống văn bản: Thành ủy cụ thể hóa Trung ương, phường cụ thể hóa Thành ủy; không cho tạo vòng lặp.
  const tu=(await one(vpdu,"insert into public.ld_van_ban(parent_id,cap,loai,so_hieu,ngay,co_quan,trich_yeu) values($1,'thanh_uy','ke_hoach','19-KH/TU','2025-12-09','Ban Thường vụ Thành ủy','Kế hoạch hành động thực hiện NQ 57') returning id",[nq57])).id;
  await assert.rejects(()=>call(vpdu,"update public.ld_van_ban set parent_id=$1 where id=$2",[tu,nq57]),/vòng lặp/);
  await assert.rejects(()=>call(lead,"insert into public.ld_van_ban(cap,loai,so_hieu,trich_yeu) values('dang_uy_phuong','nghi_quyet_nam','01-NQ/ĐU','x')"),/policy|permission/);
  // Giao Ban Xây dựng Đảng chủ trì xây dựng văn bản triển khai Kế hoạch 19-KH/TU.
  await call(vpdu,"update public.ld_van_ban set don_vi_xay_dung='ban xdd', han_xay_dung='2026-12-31' where id=$1",[tu]);
  assert.equal((await q("select don_vi_xay_dung d from public.ld_van_ban where id=$1",[tu]))[0].d,'Ban Xây dựng Đảng');
  const bh=(uid,p)=>call(uid,"select * from public.ld_bao_cao_ban_hanh($1)",[p]);
  const ctr={parent_id:tu,loai:'chuong_trinh_hanh_dong',so_hieu:'12-CTr/ĐU',ngay:'2026-12-05',trich_yeu:'Chương trình hành động thực hiện KH 19-KH/TU'};
  await assert.rejects(()=>bh(ubnd,ctr),/không được giao xây dựng/);
  await assert.rejects(()=>bh(lead,{...ctr,loai:'nghi_quyet'}),/loại văn bản/);
  await assert.rejects(()=>bh(lead,{...ctr,ngay:'2099-01-01'}),/Ngày ban hành/);
  await assert.rejects(()=>bh(lead,{...ctr,minh_chung_path:'NQ01-1/a.pdf'}),/không hợp lệ/);
  const phuong=(await bh(lead,{...ctr,minh_chung_path:`vb-${tu}/u/1-ctr.pdf`,minh_chung_ten:'CTr 12.pdf'}))[0];
  assert.deepEqual([phuong.cap,phuong.parent_id,phuong.nam,phuong.nhom],['dang_uy_phuong',tu,2026,null]);
  assert.equal((await q("select count(*)::int n from public.system_notifications where title='Đơn vị báo cáo ban hành văn bản triển khai' and recipient_id=$1",[vpdu]))[0].n,1);
  assert.equal((await one(lead,'select public.can_access_ld_evidence($1) ok',[`vb-${tu}`])).ok,true);
  assert.equal((await one(ubnd,'select public.can_access_ld_evidence($1) ok',[`vb-${tu}`])).ok,false);

  // 3. Nhiệm vụ và chỉ tiêu thuộc văn bản cấp phường.
  await call(vpdu,"insert into public.ld_nhiem_vu(id,van_ban_id,loai,noi_dung,muc_tieu,don_vi_tinh,don_vi_chu_tri,don_vi_phoi_hop,han) values('CTR12-1',$1,'chi_tieu','Tỷ lệ đảng viên dùng Sổ tay điện tử',100,'%','UBND phường',array['Ban Xây dựng Đảng','UBND Phường','Không có'],'2026-12-31')",[phuong.id]);
  assert.deepEqual((await q("select don_vi_chu_tri c,don_vi_phoi_hop p from public.ld_nhiem_vu where id='CTR12-1'"))[0],{c:'UBND Phường',p:['Ban Xây dựng Đảng']});
  await assert.rejects(()=>call(vpdu,"insert into public.ld_nhiem_vu(id,van_ban_id,loai,noi_dung) values('X-1',$1,'chi_tieu','thiếu mục tiêu')",[phuong.id]),/check/);
  await call(vpdu,"update public.ld_nhiem_vu set don_vi_chu_tri='Ban Xây dựng Đảng', don_vi_phoi_hop=array['UBND phường'] where id='NQ01-1'");
  const seen=async uid=>(await call(uid,"select id from public.ld_nhiem_vu order by id")).map(r=>r.id);
  assert.deepEqual(await seen(lead),['CTR12-1','NQ01-1']);
  assert.deepEqual(await seen(ubnd),['CTR12-1','NQ01-1','NQ01-2']);
  assert.deepEqual(await seen(mttq),[]);
  assert.equal((await seen(vpdu)).length,5);

  // 4. Cập nhật thường xuyên (chưa có kỳ), báo cáo kỳ cần kỳ đang mở.
  const cn=(uid,p)=>call(uid,"select * from public.ld_cap_nhat($1)",[p]);
  const u1=(await cn(lead,{nhiem_vu_id:'NQ01-1',tu_danh_gia:'dung_tien_do',ket_qua:' Đã triển khai ',minh_chung_path:'NQ01-1/u/1-a.pdf',minh_chung_ten:'a.pdf'}))[0];
  assert.deepEqual([u1.ky_id,u1.chot,u1.vai_tro,u1.don_vi,u1.ket_qua],[null,false,'chu_tri','Ban Xây dựng Đảng','Đã triển khai']);
  await assert.rejects(()=>cn(lead,{nhiem_vu_id:'NQ01-1',tu_danh_gia:'hoan_thanh',ket_qua:'x',chot:true}),/Chưa mở kỳ/);
  await assert.rejects(()=>cn(mttq,{nhiem_vu_id:'NQ01-1',tu_danh_gia:'hoan_thanh',ket_qua:'x'}),/không được giao/);
  await assert.rejects(()=>cn(lead,{nhiem_vu_id:'NQ01-1',tu_danh_gia:'xong',ket_qua:'x'}),/tự đánh giá/);
  await assert.rejects(()=>cn(lead,{nhiem_vu_id:'NQ01-1',tu_danh_gia:'hoan_thanh',ket_qua:'x',minh_chung_path:'NQ01-2/a.pdf'}),/không thuộc/);
  await assert.rejects(()=>cn(ubnd,{nhiem_vu_id:'CTR12-1',tu_danh_gia:'dung_tien_do',ket_qua:'Đạt 92%'}),/số liệu/);
  assert.equal((await cn(lead,{nhiem_vu_id:'CTR12-1',tu_danh_gia:'dung_tien_do',ket_qua:'Phối hợp tuyên truyền'}))[0].vai_tro,'phoi_hop','phối hợp không cần số liệu');
  await assert.rejects(()=>call(lead,"insert into public.ld_bao_cao(nhiem_vu_id,tu_danh_gia,ket_qua) values('NQ01-1','hoan_thanh','x')"),/permission/);

  // 5. Kỳ hội nghị: chỉ một kỳ mở; báo cáo kỳ kèm tự đánh giá; phối hợp không gửi báo cáo kỳ.
  await assert.rejects(()=>call(lead,"insert into public.ld_ky_danh_gia(ten,tu_ngay,den_ngay,han_bao_cao) values('x','2026-10-01','2026-12-31','2026-12-20')"),/policy|permission/);
  const ky=(await one(vpdu,"insert into public.ld_ky_danh_gia(ten,tu_ngay,den_ngay,han_bao_cao,ngay_hoi_nghi) values('Hội nghị Ban Chấp hành quý IV/2026','2026-10-01','2026-12-31','2026-12-20','2026-12-28') returning id")).id;
  await assert.rejects(()=>call(vpdu,"insert into public.ld_ky_danh_gia(ten,tu_ngay,den_ngay,han_bao_cao) values('Kỳ khác','2027-01-01','2027-03-31','2027-03-20')"),/unique|duplicate/);
  const c1=(await cn(ubnd,{nhiem_vu_id:'CTR12-1',tu_danh_gia:'dung_tien_do',ket_qua:'Đạt 92%',so_lieu:'92',chot:true}))[0];
  assert.deepEqual([c1.ky_id,c1.chot,Number(c1.so_lieu)],[ky,true,92]);
  await assert.rejects(()=>cn(lead,{nhiem_vu_id:'CTR12-1',tu_danh_gia:'dung_tien_do',ket_qua:'x',chot:true}),/đơn vị chủ trì gửi/);
  const c2=(await cn(lead,{nhiem_vu_id:'NQ01-1',tu_danh_gia:'hoan_thanh',ket_qua:'Hoàn thành',chot:true}))[0];
  // VPĐU nhập thay đơn vị chủ trì.
  assert.equal((await cn(vpdu,{nhiem_vu_id:'NQ01-2',tu_danh_gia:'hoan_thanh',ket_qua:'Nhập thay',chot:true}))[0].don_vi,'UBND Phường');

  // 6. Trả lại có lý do, gửi thông báo cho đơn vị.
  await assert.rejects(()=>call(lead,"select * from public.ld_danh_gia_bao_cao($1,'da_xem')",[c2.id]),/Chỉ VPĐU/);
  await assert.rejects(()=>call(vpdu,"select * from public.ld_danh_gia_bao_cao($1,'tra_lai',' ')",[c2.id]),/lý do/);
  await call(vpdu,"select * from public.ld_danh_gia_bao_cao($1,'tra_lai','Bổ sung minh chứng')",[c2.id]);
  const note=(await q("select recipient_id,body,action_page from public.system_notifications where title='Báo cáo thực hiện nhiệm vụ bị trả lại'"));
  assert.deepEqual(note.map(n=>n.recipient_id),[lead]); assert.equal(note[0].body,'57-NQ/TW – NQ01-1: Bổ sung minh chứng');

  // 7. Nhắc tổng hợp: nhiệm vụ tuần (Tab Nhiệm vụ) + chưa gửi báo cáo kỳ + văn bản triển khai chưa ban hành.
  await call(vpdu,"update public.ld_van_ban set don_vi_xay_dung='UBND Phường' where id=$1",[nq05]);
  await db.query("insert into public.ubkt_tasks(id,data) values('kl-1',$1),('kl-2',$2)",[{unit:'UBKT'},{unit:'Ban Xây dựng Đảng',vpduAssessment:'Hoàn thành'}]);
  const tong=async gui=>(await call(vpdu,"select * from public.nhac_bao_cao_tong_hop($1)",[gui])).map(r=>[r.don_vi,r.nhiem_vu,r.nghi_quyet,r.chuong_trinh,r.nguoi_nhan]);
  const before=(await q("select count(*)::int n from public.system_notifications"))[0].n;
  // NQ01-1: báo cáo kỳ mới nhất bị trả lại -> thiếu; NQ10-1 (UBKT) chưa kết thúc; NQ01-2, CTR12-1 đã kết thúc.
  assert.deepEqual(await tong(false),[['Ban Xây dựng Đảng',0,1,0,1],['UBKT',1,1,0,0],['UBND Phường',0,0,1,1]]);
  assert.equal((await q("select count(*)::int n from public.system_notifications"))[0].n,before,'xem trước không gửi');
  await tong(true); await tong(true);
  const sent=await q("select recipient_id,body,action_page from public.system_notifications where title='Nhắc báo cáo tình hình thực hiện' order by recipient_id");
  assert.deepEqual(sent.map(r=>r.recipient_id),[lead,ubnd],'mỗi ngày một lần');
  assert.match(sent[0].body,/chưa gửi báo cáo kết quả Hội nghị Ban Chấp hành quý IV\/2026 \(hạn 20\/12\/2026\)\.$/);
  assert.match(sent[1].body,/1 văn bản triển khai được giao xây dựng chưa ban hành\.$/);
  await assert.rejects(()=>call(lead,"select * from public.nhac_bao_cao_tong_hop(false)"),/Chỉ VPĐU/);

  // 8. Thẩm định theo kỳ; đơn vị chỉ thấy kết quả thẩm định khi kỳ đã kết thúc.
  const td=(uid,items)=>call(uid,"select public.ld_tham_dinh($1,$2) n",[ky,JSON.stringify(items)]);
  await assert.rejects(()=>td(lead,[{nhiem_vu_id:'NQ01-2',muc:'hoan_thanh'}]),/Chỉ VPĐU/);
  await assert.rejects(()=>td(vpdu,[{nhiem_vu_id:'NQ01-2',muc:'tot'}]),/mức thẩm định/);
  await assert.rejects(()=>td(vpdu,[{nhiem_vu_id:'NQ01-1',muc:'cham'}]),/phải có nhận xét/);
  assert.equal((await td(vpdu,[{nhiem_vu_id:'NQ01-2',muc:'hoan_thanh'},{nhiem_vu_id:'CTR12-1',muc:'dung_tien_do',nhan_xet:'Đạt 92/100%'},{nhiem_vu_id:'NQ01-1',muc:'cham',nhan_xet:'Chưa có minh chứng'}]))[0].n,3);
  assert.equal((await td(vpdu,[{nhiem_vu_id:'NQ01-1',muc:'dung_tien_do'}]))[0].n,1,'thẩm định lại được trước khi kết thúc kỳ');
  assert.equal((await q("select don_vi from public.ld_tham_dinh where nhiem_vu_id='NQ01-1'"))[0].don_vi,'Ban Xây dựng Đảng');
  assert.equal((await call(lead,"select count(*)::int n from public.ld_tham_dinh"))[0].n,0,'chưa kết thúc thì đơn vị chưa thấy');
  await call(vpdu,"update public.ld_ky_danh_gia set trang_thai='da_chot' where id=$1",[ky]);
  assert.equal((await q("select chot_boi from public.ld_ky_danh_gia where id=$1",[ky]))[0].chot_boi,vpdu);
  assert.deepEqual((await call(lead,"select nhiem_vu_id from public.ld_tham_dinh order by 1")).map(r=>r.nhiem_vu_id),['CTR12-1','NQ01-1']);
  await assert.rejects(()=>td(vpdu,[{nhiem_vu_id:'NQ01-1',muc:'hoan_thanh'}]),/đã kết thúc/);
  await assert.rejects(()=>call(vpdu,"update public.ld_ky_danh_gia set ten='x' where id=$1 returning id",[ky]).then(r=>{if(!r.length)throw Error('đã kết thúc');}),/đã kết thúc/);
  // Kỳ mới mở được sau khi kỳ trước đã kết thúc; báo cáo mới gắn vào kỳ mới.
  const ky2=(await one(vpdu,"insert into public.ld_ky_danh_gia(ten,tu_ngay,den_ngay,han_bao_cao) values('Hội nghị Ban Chấp hành quý I/2027','2027-01-01','2027-03-31','2027-03-20') returning id")).id;
  assert.equal((await cn(lead,{nhiem_vu_id:'NQ01-1',tu_danh_gia:'dung_tien_do',ket_qua:'Tiếp tục'}))[0].ky_id,ky2);

  // 9. Tệp minh chứng đúng nhiệm vụ.
  await call(lead,"insert into storage.objects values('ld-evidence','NQ01-1/x/a.pdf',$1)",[lead]);
  await assert.rejects(()=>call(lead,"insert into storage.objects values('ld-evidence','NQ01-2/x/a.pdf',$1)",[lead]),/policy/);
  await assert.rejects(()=>as(null,"select * from public.ld_cap_nhat('{}')",[],'anon'),/permission/);

  await db.exec(rollback);
  assert.equal((await q("select count(*)::int n from pg_proc where proname like 'ld\\_%' or proname='nhac_bao_cao_tong_hop'"))[0].n,0);
  console.log('Đạt theo dõi lãnh đạo, chỉ đạo: nhập Google Sheets không trùng, hệ thống văn bản chặn vòng lặp, đơn vị được giao ban hành văn bản triển khai, nhiệm vụ và chỉ tiêu, cập nhật thường xuyên, kỳ hội nghị một kỳ mở, báo cáo kỳ kèm tự đánh giá, trả lại có thông báo, nhắc tổng hợp, thẩm định theo kỳ và khóa khi kết thúc kỳ, minh chứng đúng nhiệm vụ, rollback.');
} finally {
  await db.close();
}
