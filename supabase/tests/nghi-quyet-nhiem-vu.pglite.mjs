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
const target = read('20261231130000_nghi_quyet_nhiem_vu.sql');
const rollback = readFileSync(new URL('../rollbacks/20261231130000_nghi_quyet_nhiem_vu.rollback.sql', import.meta.url), 'utf8').replaceAll('\r\n','\n');
function definition(sql, start, end = ';\n') {
  const a = sql.indexOf(start), b = sql.indexOf(end, a + start.length);
  assert(a >= 0 && b > a, start);
  return sql.slice(a, b + end.trimEnd().length);
}
const fn = (sql, name) => definition(sql, 'create or replace function private.' + name + '(', '$$;\n');
const policy = (sql, name) => definition(sql, 'create policy ' + name + '\n');
const [vpdu, lead, ubnd, mttq] = Array.from({ length: 4 }, (_, i) => '10000000-0000-0000-0000-00000000000' + (i + 1));

async function as(uid, sql, params = [], roleName = 'authenticated') {
  await db.query("select set_config('test.user', $1, false)", [uid]);
  await db.exec(roleName === 'anon' ? 'set role anon' : 'set role authenticated');
  try { return (await db.query(sql, params)).rows; }
  finally { await db.exec('reset role'); }
}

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
    alter table public.ubkt_tasks enable row level security;
    alter table storage.objects enable row level security;
    grant select on public.ubkt_tasks to authenticated;
    grant select,insert on storage.objects to authenticated;
  `);
  for (const [id, roleName, unit] of [[vpdu,'vpdu',null],[lead,'unit','Ban Xây dựng Đảng'],[ubnd,'unit','UBND Phường'],[mttq,'unit','MTTQ']]) {
    await db.query('insert into auth.users values($1)',[id]);
    await db.query("insert into public.user_profiles values($1,'Tài khoản mẫu','Chuyên viên',$2,'approved',true,$3)",[id,roleName,unit]);
  }
  await db.exec([
    fn(logs,'is_admin'),fn(role,'is_full_admin'),fn(scope,'normalize_unit_name'),
    fn(canonical,'is_approved_unit'),fn(canonical,'current_unit'),
    policy(canonical,'ubkt_tasks_read_assigned_or_admin'),
    logs.slice(logs.indexOf('create table if not exists public.task_progress_logs'),logs.indexOf('insert into storage.buckets')),
    logs.slice(logs.indexOf('create table if not exists public.system_notifications'),logs.indexOf('grant select, update(read_at) on public.system_notifications'))+'grant select, update(read_at) on public.system_notifications to authenticated;',
  ].join('\n'));
  await db.exec(read('20261207090000_tien_do_nhat_ky.sql'));
  await db.exec(read('20261208090000_don_vi_phoi_hop.sql'));
  await db.exec(read('20261231120000_lanh_dao_chi_dao.sql'));
  const call=(uid,sql,p=[])=>as(uid,sql,p);
  const one=async(uid,sql,p=[])=>(await call(uid,sql,p))[0];
  const q=async(sql,p=[])=>(await db.query(sql,p)).rows;

  // Dữ liệu như trên hệ thống thật sau khi chuyển từ Google Sheets (trích yếu kèm văn bản Thành ủy trong ngoặc).
  const nq57=(await q(`insert into public.ld_van_ban(cap,loai,so_hieu,trich_yeu,ten_ngan,nhom,thu_tu) values('trung_uong','nghi_quyet','57-NQ/TW',
    'Nghị quyết số 57-NQ/TW ngày 22/12/2024 của Bộ Chính trị về đột phá phát triển khoa học, công nghệ (Nội dung báo cáo gắn với việc thực hiện Kế hoạch hành động số 19-KH/TU, ngày 09/12/2025 của Ban Thường vụ Thành ủy về thực hiện Nghị quyết số 57-NQ/TW)',
    'đột phá phát triển khoa học, công nghệ','11 Nghị quyết',1) returning id`))[0].id;
  const nq05=(await q(`insert into public.ld_van_ban(cap,loai,so_hieu,trich_yeu,nhom,thu_tu) values('trung_uong','nghi_quyet','05-NQ/TW',
    'Nghị quyết số 05-NQ/TW ngày 07/4/2026 của Ban Chấp hành Trung ương Đảng khóa XIV về kiểm tra, giám sát (Nội dung báo cáo gắn với việc thực hiện Chương trình hành động số 23-CTrHĐ/TU, ngày 09/6/2026 của Thành ủy về thực hiện Nghị quyết số 05-NQ/TW)',
    '11 Nghị quyết',2) returning id`))[0].id;
  await q(`insert into public.ld_nhiem_vu(id,van_ban_id,noi_dung,don_vi_chu_tri,thu_tu) values
    ('NQ01-1',$1,'1. Nâng cao nhận thức',null,1),('NQ01-2',$1,'2. Hoàn thiện thể chế','UBND Phường',2),('NQ10-1',$2,'1. Kiểm tra, giám sát',null,1)`,[nq57,nq05]);
  await q(`insert into public.ld_bao_cao(nhiem_vu_id,don_vi,vai_tro,tu_danh_gia,ket_qua,van_ban,nguon,author_name) values
    ('NQ01-1',null,null,'dung_tien_do','Đã ban hành Kế hoạch 1688','KH 1688','google_sheets','Google Sheets'),
    ('NQ01-2','UBND Phường','chu_tri','hoan_thanh','Đã cắt giảm thời gian 10 thủ tục',null,'google_sheets','Google Sheets')`);
  await db.query("insert into public.ubkt_tasks(id,data) values('kl-1',$1),('kl-2',$2)",[{unit:'Ban Xây dựng Đảng',group:'Thông báo kết luận'},{unit:'UBND Phường',vpduAssessment:'Hoàn thành'}]);

  await db.exec(target);
  await db.exec(target); // chạy lại không nhân đôi

  // 1. Hệ thống văn bản: Trung ương › Thành ủy, trích yếu gọn, ngày và cơ quan ban hành.
  const vb=await q("select so_hieu,cap,loai,to_char(ngay,'DD/MM/YYYY') ngay,co_quan,trich_yeu,parent_id from public.ld_van_ban order by cap desc, so_hieu");
  assert.deepEqual(vb.map(v=>[v.so_hieu,v.cap,v.loai,v.ngay,v.co_quan]),[
    ['05-NQ/TW','trung_uong','nghi_quyet','07/04/2026','Ban Chấp hành Trung ương Đảng khóa XIV'],
    ['57-NQ/TW','trung_uong','nghi_quyet','22/12/2024','Bộ Chính trị'],
    ['19-KH/TU','thanh_uy','ke_hoach','09/12/2025','Ban Thường vụ Thành ủy'],
    ['23-CTrHĐ/TU','thanh_uy','chuong_trinh_hanh_dong','09/06/2026','Thành ủy']]);
  assert.equal(vb[1].trich_yeu,'Nghị quyết số 57-NQ/TW ngày 22/12/2024 của Bộ Chính trị về đột phá phát triển khoa học, công nghệ');
  assert.equal(vb[2].trich_yeu,'Kế hoạch hành động số 19-KH/TU ngày 09/12/2025 của Ban Thường vụ Thành ủy về thực hiện Nghị quyết số 57-NQ/TW');
  assert.equal(vb[2].parent_id,nq57);

  // 2. Nhiệm vụ chuyển sang Tab Nhiệm vụ, giữ kết quả đã có.
  const t=Object.fromEntries((await q("select id,data from public.ubkt_tasks where data ? 'ldVanBanId' order by id")).map(r=>[r.id,r.data]));
  assert.deepEqual(Object.keys(t),['NQ01-1','NQ01-2','NQ10-1']);
  assert.equal(t['NQ01-1'].group,'Thực hiện Nghị quyết');
  assert.equal(t['NQ01-1'].doc,'Nghị quyết số 57-NQ/TW ngày 22/12/2024 của Bộ Chính trị');
  assert.deepEqual([t['NQ01-1'].unit,t['NQ01-1'].result,t['NQ01-1'].vanBanKetQua,t['NQ01-1'].selfAssessment],['','Đã ban hành Kế hoạch 1688','KH 1688','Đang thực hiện']);
  assert.deepEqual([t['NQ10-1'].result,t['NQ10-1'].status,t['NQ10-1'].tinhTrangThucHien],['','chưa thực hiện','chua_trien_khai']);
  assert.deepEqual([t['NQ01-2'].unit,t['NQ01-2'].result,t['NQ01-2'].selfAssessment,t['NQ01-2'].tinhTrangThucHien,t['NQ01-2'].loaiNhiemVu],
    ['UBND Phường','Đã cắt giảm thời gian 10 thủ tục','Hoàn thành','dang_thuc_hien','thuong_xuyen']);
  assert.equal(t['NQ10-1'].ldVanBanId,nq05);

  // 3. VPĐU giao, thêm nhiệm vụ; đơn vị không được giao.
  const luu=(uid,p)=>one(uid,"select public.ld_luu_nhiem_vu($1) d",[p]).then(r=>r.d);
  await assert.rejects(()=>luu(lead,{id:'NQ01-1',conclusion:'x'}),/Chỉ VPĐU/);
  await assert.rejects(()=>luu(vpdu,{id:'NQ01-1',conclusion:' '}),/nội dung/);
  const g=await luu(vpdu,{id:'NQ01-1',conclusion:'1. Nâng cao nhận thức',unit:'ban xdd',coUnits:['UBND phường','Ban Xây dựng Đảng','']});
  assert.deepEqual([g.unit,g.coUnits,g.result,g.group],['Ban Xây dựng Đảng',['UBND Phường'],'Đã ban hành Kế hoạch 1688','Thực hiện Nghị quyết'],'giữ kết quả, chuẩn hóa đơn vị');
  const tu19=(await q("select id from public.ld_van_ban where so_hieu='19-KH/TU'"))[0].id;
  await assert.rejects(()=>luu(vpdu,{van_ban_id:tu19,loai:'chi_tieu',conclusion:'Tỷ lệ'}),/mục tiêu/);
  const moi=await luu(vpdu,{van_ban_id:tu19,loai:'chi_tieu',conclusion:'Tỷ lệ cán bộ dùng chữ ký số',mucTieu:'100',donViTinh:'%',unit:'UBND Phường',deadline:'2026-12-31'});
  assert.match(moi.id,/^NQ-[0-9A-F]{6}-1$/);
  assert.deepEqual([moi.doc,moi.chiTieu,moi.loaiNhiemVu,moi.deadline,moi.status],
    ['Kế hoạch số 19-KH/TU ngày 09/12/2025 của Ban Thường vụ Thành ủy',{mucTieu:100,donViTinh:'%'},'co_thoi_han','2026-12-31','chưa thực hiện']);
  await assert.rejects(()=>luu(vpdu,{id:'kl-1',van_ban_id:tu19,conclusion:'x'}),/đã có/,'không ghi đè nhiệm vụ thông báo kết luận');
  // Sửa văn bản thì cột Văn bản của nhiệm vụ cập nhật theo.
  await call(vpdu,"update public.ld_van_ban set ten_ngan='Khoa học, công nghệ' where id=$1",[nq57]);
  assert.equal((await q("select data->>'trichYeu' t from public.ubkt_tasks where id='NQ01-1'"))[0].t,'Khoa học, công nghệ');

  // 4. Đơn vị thấy nhiệm vụ Nghị quyết của mình như nhiệm vụ thông thường.
  const seen=async uid=>(await call(uid,"select id from public.ubkt_tasks order by id")).map(r=>r.id);
  assert.deepEqual(await seen(lead),['NQ01-1','kl-1']);
  assert.deepEqual(await seen(ubnd),[moi.id,'NQ01-1','NQ01-2','kl-2'].sort());
  assert.deepEqual(await seen(mttq),[]);

  // 5. Kỳ thẩm định: mỗi loại kỳ (quý, năm, nhiệm kỳ) một kỳ đang mở.
  const kyQ=(await one(vpdu,"insert into public.ld_ky_danh_gia(ten,loai_ky,tu_ngay,den_ngay,han_bao_cao) values('Quý IV/2026','quy','2026-10-01','2026-12-31','2026-12-20') returning id")).id;
  const kyN=(await one(vpdu,"insert into public.ld_ky_danh_gia(ten,loai_ky,tu_ngay,den_ngay) values('Năm 2026','nam','2026-01-01','2026-12-31') returning id")).id;
  await assert.rejects(()=>call(vpdu,"insert into public.ld_ky_danh_gia(ten,loai_ky,tu_ngay,den_ngay) values('Quý I/2027','quy','2027-01-01','2027-03-31')"),/unique|duplicate/);
  await assert.rejects(()=>call(vpdu,"insert into public.ld_ky_danh_gia(ten,loai_ky,tu_ngay,den_ngay) values('x','thang','2027-01-01','2027-03-31')"),/check/);

  // 6. Thẩm định trên nhiệm vụ của Tab Nhiệm vụ; đơn vị thấy khi kỳ đã kết thúc.
  const td=(uid,ky,items)=>call(uid,"select public.ld_tham_dinh($1,$2) n",[ky,JSON.stringify(items)]);
  await assert.rejects(()=>td(lead,kyQ,[{nhiem_vu_id:'NQ01-1',muc:'hoan_thanh'}]),/Chỉ VPĐU/);
  await assert.rejects(()=>td(vpdu,kyQ,[{nhiem_vu_id:'kl-1',muc:'hoan_thanh'}]),/Không tìm thấy nhiệm vụ/);
  await assert.rejects(()=>td(vpdu,kyQ,[{nhiem_vu_id:'NQ01-1',muc:'cham'}]),/nhận xét/);
  assert.equal((await td(vpdu,kyQ,[{nhiem_vu_id:'NQ01-1',muc:'dung_tien_do'},{nhiem_vu_id:'NQ01-2',muc:'hoan_thanh'}]))[0].n,2);
  assert.equal((await td(vpdu,kyN,[{nhiem_vu_id:'NQ01-1',muc:'dung_tien_do'}]))[0].n,1);
  assert.equal((await q("select don_vi from public.ld_tham_dinh where nhiem_vu_id='NQ01-1' and ky_id=$1",[kyQ]))[0].don_vi,'Ban Xây dựng Đảng');
  assert.equal((await call(lead,"select count(*)::int n from public.ld_tham_dinh"))[0].n,0);
  await call(vpdu,"update public.ld_ky_danh_gia set trang_thai='da_chot' where id=$1",[kyQ]);
  assert.deepEqual((await call(lead,"select nhiem_vu_id from public.ld_tham_dinh")).map(r=>r.nhiem_vu_id),['NQ01-1']);
  assert.deepEqual((await call(ubnd,"select nhiem_vu_id from public.ld_tham_dinh order by 1")).map(r=>r.nhiem_vu_id),['NQ01-1','NQ01-2'],'phối hợp cũng xem');
  await assert.rejects(()=>td(vpdu,kyQ,[{nhiem_vu_id:'NQ01-1',muc:'hoan_thanh'}]),/đã kết thúc/);

  // 7. Nhắc tổng hợp tách nhiệm vụ kết luận, chỉ đạo và nhiệm vụ Nghị quyết.
  await call(vpdu,"update public.ld_van_ban set don_vi_xay_dung='UBND Phường' where id=$1",[nq05]);
  const tong=async gui=>(await call(vpdu,"select * from public.nhac_bao_cao_tong_hop($1)",[gui])).map(r=>[r.don_vi,r.nhiem_vu,r.nghi_quyet,r.chuong_trinh,r.nguoi_nhan]);
  assert.deepEqual(await tong(false),[['Ban Xây dựng Đảng',1,1,0,1],['UBND Phường',0,2,1,1]]);
  await tong(true);
  const sent=await q("select recipient_id,body from public.system_notifications where title='Nhắc báo cáo tình hình thực hiện' order by recipient_id");
  assert.deepEqual(sent.map(r=>r.recipient_id),[lead,ubnd]);
  assert.match(sent[0].body,/1 nhiệm vụ chủ trì theo thông báo kết luận, ý kiến chỉ đạo chưa báo cáo tiến độ tuần .*; 1 nhiệm vụ thực hiện Nghị quyết chưa báo cáo tiến độ tuần/);
  assert.match(sent[1].body,/2 nhiệm vụ thực hiện Nghị quyết .*; 1 văn bản triển khai được giao xây dựng chưa ban hành\.$/);
  // Có cập nhật tiến độ trong tuần thì không còn nhắc.
  await call(lead,"insert into public.task_progress_logs(task_id,author_id,author_name,content,reporting_period,entry_type,author_role) values('NQ01-1',$1,'x','Đã tổ chức hội nghị quán triệt','2026-12','cap_nhat','unit')",[lead]);
  assert.deepEqual((await tong(false))[0],['Ban Xây dựng Đảng',1,0,0,1]);

  // 8. Luồng cũ đã ngừng; tệp chỉ còn văn bản triển khai.
  await assert.rejects(()=>call(vpdu,"select * from public.ld_cap_nhat('{}')"),/permission/);
  await assert.rejects(()=>call(vpdu,"select * from public.ld_nhap_google_sheets()"),/permission/);
  await assert.rejects(()=>call(vpdu,"select * from public.ld_nhiem_vu"),/permission/);
  assert.equal((await one(lead,'select public.can_access_ld_evidence($1) ok',['NQ01-1'])).ok,false);
  assert.equal((await one(ubnd,'select public.can_access_ld_evidence($1) ok',[`vb-${nq05}`])).ok,true);

  await db.exec(rollback);
  assert.equal((await q("select count(*)::int n from pg_proc where proname in ('ld_luu_nhiem_vu','ld_task_role','ld_dong_bo_van_ban','ld_doc_label')"))[0].n,0);
  console.log('Đạt nhiệm vụ Nghị quyết ở Tab Nhiệm vụ: tách văn bản Thành ủy, chuyển nhiệm vụ giữ kết quả, giao nhiệm vụ và chỉ tiêu, đồng bộ cột văn bản, đơn vị chỉ thấy nhiệm vụ của mình, kỳ quý/năm/nhiệm kỳ, thẩm định và khóa khi kết thúc kỳ, nhắc tổng hợp tách nguồn, ngừng luồng cũ, rollback.');
} finally {
  await db.close();
}
