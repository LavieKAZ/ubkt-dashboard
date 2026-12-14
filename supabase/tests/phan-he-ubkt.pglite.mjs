import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const { PGlite } = await import(process.env.PGLITE_MODULE ? pathToFileURL(process.env.PGLITE_MODULE).href : '@electric-sql/pglite');
const db = new PGlite();
const target = readFileSync(new URL('../migrations/20261231160000_phan_he_ubkt.sql', import.meta.url), 'utf8');
const transfer = readFileSync(new URL('../migrations/20261231170000_chuyen_du_lieu_phan_he_ubkt.sql', import.meta.url), 'utf8');
const transferRollback = readFileSync(new URL('../rollbacks/20261231170000_chuyen_du_lieu_phan_he_ubkt.rollback.sql', import.meta.url), 'utf8');
const rollback = readFileSync(new URL('../rollbacks/20261231160000_phan_he_ubkt.rollback.sql', import.meta.url), 'utf8');
const [ubkt, admin, vpdu, unit, pendingUbkt] = Array.from({ length: 5 }, (_, i) => '20000000-0000-0000-0000-00000000000' + (i + 1));

async function as(uid, sql, params = []) {
  await db.query("select set_config('test.user', $1, false)", [uid || '']);
  await db.exec(uid ? 'set role authenticated' : 'set role anon');
  try { return (await db.query(sql, params)).rows; }
  finally { await db.exec('reset role'); }
}
async function denied(uid, sql, params = []) {
  await assert.rejects(() => as(uid, sql, params));
}

try {
  await db.exec(`
    create schema auth; create schema private;
    create role anon; create role authenticated;
    grant usage on schema auth, private to authenticated, anon;
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('test.user', true),'')::uuid $$;
    create table public.user_profiles(id uuid primary key, role text, approval_status text, is_active boolean, unit_name text);
    insert into public.user_profiles values
      ('${ubkt}','ubkt','approved',true,null), ('${admin}','admin','approved',true,null),
      ('${vpdu}','vpdu','approved',true,null), ('${unit}','unit','approved',true,'UBND phường'),
      ('${pendingUbkt}','ubkt','pending',false,null);
  `);
  await db.exec(target);
  await db.exec(target); // chạy lặp không lỗi

  // UBKT tiếp nhận thông tin phản ánh
  const [pa] = await as(ubkt, `insert into public.gs_phan_anh(so_thu_tu, ngay_tiep_nhan, nguon, noi_dung, don_vi_xac_minh, han_xu_ly)
    values ('01', '2026-12-01', 'bao_chi', 'Phản ánh về thái độ phục vụ tại bộ phận một cửa', 'UBND phường', '2026-12-20') returning id, created_by`);
  assert.equal(pa.created_by, ubkt);
  // Trùng số trong cùng năm bị chặn
  await denied(ubkt, `insert into public.gs_phan_anh(so_thu_tu, ngay_tiep_nhan, nguon, noi_dung) values (' 01 ', '2026-05-01', 'khac', 'x')`);
  // Năm khác được dùng lại số
  await as(ubkt, `insert into public.gs_phan_anh(so_thu_tu, ngay_tiep_nhan, nguon, noi_dung) values ('01', '2027-01-03', 'khac', 'Nội dung năm sau')`);
  // Nguồn không hợp lệ bị chặn
  await denied(ubkt, `insert into public.gs_phan_anh(so_thu_tu, ngay_tiep_nhan, nguon, noi_dung) values ('02', '2026-12-02', 'abc', 'x')`);

  // Quản trị xem, cập nhật được; ghi người cập nhật
  assert.equal((await as(admin, 'select count(*)::int n from public.gs_phan_anh'))[0].n, 2);
  const [upd] = await as(admin, `update public.gs_phan_anh set tinh_trang='dang_xac_minh', created_by='${vpdu}' where id=$1 returning updated_by, created_by`, [pa.id]);
  assert.equal(upd.updated_by, admin);
  assert.equal(upd.created_by, ubkt, 'không đổi được người tạo');

  // VPĐU, đơn vị, tài khoản chưa duyệt, khách: không thấy, không thêm được
  for (const uid of [vpdu, unit, pendingUbkt]) {
    assert.equal((await as(uid, 'select count(*)::int n from public.gs_phan_anh'))[0].n, 0);
    await denied(uid, `insert into public.gs_phan_anh(so_thu_tu, ngay_tiep_nhan, nguon, noi_dung) values ('09','2026-12-09','khac','x')`);
    const r = await as(uid, `update public.gs_phan_anh set noi_dung='sửa trái phép' returning id`);
    assert.equal(r.length, 0);
  }
  await denied(null, 'select * from public.gs_phan_anh');

  // Không ai xóa được
  await denied(ubkt, `delete from public.gs_phan_anh where id=$1`, [pa.id]);
  await denied(admin, `delete from public.gs_phan_anh where id=$1`, [pa.id]);

  // Kết luận thanh tra và kiến nghị
  const [kl] = await as(ubkt, `insert into public.gs_tt_ket_luan(so_hieu, ngay, co_quan_ban_hanh, don_vi_duoc_thanh_tra, trich_yeu, han_thuc_hien)
    values ('83/KL-TTTP', '2025-12-15', 'Thanh tra Thành phố', 'UBND phường', 'Kết luận thanh tra quản lý đất đai, trật tự xây dựng', '2026-06-30') returning id`);
  const [kn] = await as(ubkt, `insert into public.gs_tt_kien_nghi(ket_luan_id, thu_tu, noi_dung, nhom, so_tien_kien_nghi, don_vi_thuc_hien, han)
    values ($1, 1, 'Thu hồi số tiền sai phạm nộp ngân sách', 'kinh_te', 120000000, 'UBND phường', '2026-03-31') returning id`, [kl.id]);
  await denied(ubkt, `insert into public.gs_tt_kien_nghi(ket_luan_id, noi_dung, so_tien_kien_nghi) values ($1, 'x', -5)`, [kl.id]);
  await denied(ubkt, `insert into public.gs_tt_kien_nghi(ket_luan_id, noi_dung) values (gen_random_uuid(), 'không có kết luận')`);
  await denied(ubkt, `delete from public.gs_tt_ket_luan where id=$1`, [kl.id]);
  assert.equal((await as(vpdu, 'select count(*)::int n from public.gs_tt_kien_nghi'))[0].n, 0);
  assert.equal((await as(unit, 'select count(*)::int n from public.gs_tt_ket_luan'))[0].n, 0);

  // Nhật ký: chỉ thêm với chính tài khoản mình; không sửa, không xóa
  await as(ubkt, `insert into public.gs_nhat_ky(doi_tuong, doi_tuong_id, tinh_trang, noi_dung, author_label) values ('kien_nghi', $1, 'dang_thuc_hien', 'Đã nộp 50 triệu đồng', 'Ủy ban Kiểm tra')`, [kn.id]);
  await denied(ubkt, `insert into public.gs_nhat_ky(doi_tuong, doi_tuong_id, noi_dung, author_id) values ('kien_nghi', $1, 'giả danh', '${admin}')`, [kn.id]);
  await denied(ubkt, `update public.gs_nhat_ky set noi_dung='sửa'`);
  await denied(admin, `delete from public.gs_nhat_ky`);
  await denied(unit, `insert into public.gs_nhat_ky(doi_tuong, doi_tuong_id, noi_dung) values ('kien_nghi', $1, 'x')`, [kn.id]);
  assert.equal((await as(admin, 'select count(*)::int n from public.gs_nhat_ky'))[0].n, 1);
  assert.equal((await as(vpdu, 'select count(*)::int n from public.gs_nhat_ky'))[0].n, 0);

  // Quyền hàm: khách không gọi được
  const anonExec = (await db.query("select has_function_privilege('anon','private.is_ubkt_member()','execute') ok")).rows[0].ok;
  assert.equal(anonExec, false);

  // Chuyển dữ liệu từ hai trang cũ: chỉ bản ghi còn hiệu lực, không nhân đôi khi chạy lại
  await db.exec(`
    create table public.ubkt_opinions(id text primary key, data jsonb not null, created_at timestamptz default now());
    create table public.ubkt_conclusions(id text primary key, data jsonb not null, created_at timestamptz default now());
    insert into public.ubkt_opinions values
      ('op1', '{"is_deleted":false,"receivedDate":"2026-05-08","sourceGroup":"Đơn thư, phản ánh của nhân dân","title":"Phản ánh A","contentSummary":"Tóm tắt","contentDetail":"Chi tiết","relatedUnit":"Khu phố 1","field":"Khác","handlingDirection":"Theo dõi, nắm tình hình","status":"Mới tiếp nhận","updates":[{"date":"2026-05-16","content":"Đã giao xác minh","user":"x"}]}'),
      ('op2', '{"is_deleted":false,"receivedDate":"2026-12-03","sourceGroup":"Giám sát của cơ quan dân cử, MTTQ","contentSummary":"Ý kiến cử tri","status":"Đang theo dõi kết quả","updates":[]}'),
      ('op3', '{"is_deleted":true,"receivedDate":"2026-05-01","contentSummary":"Đã xóa","status":"mới ghi nhận"}');
    insert into public.ubkt_conclusions values
      ('cl1', '{"is_deleted":false,"group":"Kết luận thanh tra","documentCode":"Kết luận số 12/KL-TTQ","documentDate":"2024-08-21","issuingAgency":"Thanh tra Quận","profileName":"Hồ sơ trật tự xây dựng","contentToDo":"Xử lý công trình vi phạm","leadUnit":"Phòng Kinh tế","cooperateUnit":"Công an phường","expectedCompletion":"2026-12-31","status":"Đang thực hiện","currentProgress":"Đã xử lý 3/5","progressLogs":[{"date":"2026-05-11","content":"Tiếp nhận dữ liệu"}]}'),
      ('cl2', '{"is_deleted":false,"group":"Văn bản chỉ đạo","documentCode":"VB chỉ đạo","status":"Đã hoàn thành"}'),
      ('cl3', '{"is_deleted":true,"group":"Kết luận thanh tra","documentCode":"Đã xóa","status":"Đang thực hiện"}');
  `);
  await db.exec(transfer); await db.exec(transfer);
  const moved = (await db.query("select so_thu_tu, nguon, tinh_trang, noi_dung from public.gs_phan_anh where legacy_id is not null order by ngay_tiep_nhan")).rows;
  assert.equal(moved.length, 2);
  assert.deepEqual(moved.map(r => [r.so_thu_tu, r.nguon, r.tinh_trang]), [['02','don_thu','tiep_nhan'], ['03','co_quan_dan_cu','dang_xac_minh']]);
  assert.equal(moved[0].noi_dung, 'Tóm tắt\nChi tiết');
  const kls = (await db.query("select k.so_hieu, n.tinh_trang, n.ket_qua from public.gs_tt_ket_luan k join public.gs_tt_kien_nghi n on n.ket_luan_id=k.id where k.legacy_id is not null")).rows;
  assert.equal(kls.length, 1); assert.equal(kls[0].tinh_trang, 'dang_thuc_hien');
  assert.equal((await db.query("select count(*)::int n from public.gs_nhat_ky where author_id is null")).rows[0].n, 2);
  assert.equal((await as(ubkt, "select count(*)::int n from public.gs_phan_anh")).length, 1);
  await db.exec(transferRollback);
  assert.equal((await db.query("select count(*)::int n from public.gs_phan_anh where legacy_id is not null")).rows[0].n, 0);
  assert.equal((await db.query("select count(*)::int n from public.ubkt_opinions")).rows[0].n, 3, 'bảng cũ giữ nguyên');

  // Gỡ được sạch
  await db.exec(rollback);
  const left = (await db.query("select count(*)::int n from information_schema.tables where table_schema='public' and table_name like 'gs\\_%'")).rows[0].n;
  assert.equal(left, 0);
  console.log('Đạt: phân hệ UBKT (phản ánh 1374, kết luận thanh tra, nhật ký) - quyền chỉ UBKT/Quản trị, không xóa, chạy lặp, chuyển dữ liệu cũ, gỡ sạch.');
} finally {
  await db.close();
}
