import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const { PGlite } = await import(process.env.PGLITE_MODULE ? pathToFileURL(process.env.PGLITE_MODULE).href : '@electric-sql/pglite');
const db = new PGlite();
const target = readFileSync(new URL('../migrations/20261231200000_ubnd_phan_cong.sql', import.meta.url), 'utf8');
const rollback = readFileSync(new URL('../rollbacks/20261231200000_ubnd_phan_cong.rollback.sql', import.meta.url), 'utf8');
const [vpdu, ubnd, noiVu, congAn, mttq, ytePending] = Array.from({ length: 6 }, (_, i) => '30000000-0000-0000-0000-00000000000' + (i + 1));

async function as(uid, sql, params = []) {
  await db.query("select set_config('test.user', $1, false)", [uid || '']);
  await db.exec(uid ? 'set role authenticated' : 'set role anon');
  try { return (await db.query(sql, params)).rows; }
  finally { await db.exec('reset role'); }
}
const denied = (uid, sql, params = [], re) => assert.rejects(() => as(uid, sql, params), re);
const count = async (uid, sql) => (await as(uid, sql))[0].n;

try {
  await db.exec(`
    create schema auth; create schema private;
    create role anon; create role authenticated;
    grant usage on schema auth, private, public to authenticated, anon;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.user', true),'')::uuid $$;
    create table public.user_profiles(id uuid primary key, role text, approval_status text, is_active boolean, unit_name text, full_name text, position_title text);
    insert into public.user_profiles values
      ('${vpdu}','vpdu','approved',true,null,'VP',null), ('${ubnd}','unit','approved',true,'UBND phường','UBND',null),
      ('${noiVu}','unit','approved',true,'Phòng Nội vụ','Nội vụ',null), ('${congAn}','unit','approved',true,'Công an phường','CA',null),
      ('${mttq}','unit','approved',true,'MTTQ','MT',null), ('${ytePending}','unit','pending',true,'Trạm Y tế','YT',null);
    create table public.ubkt_tasks(id text primary key, data jsonb not null, created_at timestamptz default now(), updated_at timestamptz default now());
    create table public.system_notifications(id bigserial primary key, recipient_id uuid, category text, title text, body text, action_page text, dedupe_key text unique);
    create table public.task_progress_logs(id uuid primary key default gen_random_uuid(), task_id text references public.ubkt_tasks(id) on delete cascade,
      author_id uuid, author_name text, entry_type text, content text, ky_bao_cao text, van_ban_so text, van_ban_ngay date,
      corrects_log_id uuid, author_role text, created_at timestamptz default now());
    alter table public.task_progress_logs add constraint task_progress_logs_v21_check check (entry_type in ('cap_nhat','de_nghi_ket_thuc','phoi_hop'));
    create function private.normalize_unit_name(p_value text) returns text language sql immutable as $$ select null::text $$;
    create function private.is_admin() returns boolean language sql stable security definer set search_path='' as $$
      select exists(select 1 from public.user_profiles p where p.id=auth.uid() and p.role in ('admin','vpdu','ubkt') and p.approval_status='approved' and p.is_active) $$;
    create function private.current_unit() returns text language sql stable security definer set search_path='' as $$
      select private.normalize_unit_name(p.unit_name) from public.user_profiles p where p.id=auth.uid() and p.role='unit' and p.approval_status='approved' and p.is_active limit 1 $$;
    create function private.task_co_units(d jsonb) returns text[] language sql stable security definer set search_path='' as $$
      select coalesce(array(select private.normalize_unit_name(x) from jsonb_array_elements_text(coalesce(d->'coUnits','[]'::jsonb)) x),'{}') $$;
    create function private.is_task_partner(d jsonb) returns boolean language sql stable as $$ select false $$;
    grant execute on all functions in schema private to authenticated;
    alter table public.ubkt_tasks enable row level security;
    alter table public.task_progress_logs enable row level security;
    grant select on public.ubkt_tasks, public.task_progress_logs to authenticated;
    grant insert on public.task_progress_logs to authenticated;
    create policy tasks_read on public.ubkt_tasks for select to authenticated using (
      (select private.is_admin()) or private.normalize_unit_name(data->>'unit') = (select private.current_unit()) or private.is_task_partner(data));
    create policy logs_read on public.task_progress_logs for select to authenticated using (exists(select 1 from public.ubkt_tasks t where t.id=task_id));
    create policy logs_insert on public.task_progress_logs for insert to authenticated with check (author_id=auth.uid() and exists(select 1 from public.ubkt_tasks t
      where t.id=task_id and ((entry_type in ('cap_nhat','de_nghi_ket_thuc') and private.normalize_unit_name(t.data->>'unit')=(select private.current_unit()))
        or (entry_type='phoi_hop' and private.is_task_partner(t.data)))));
    insert into public.ubkt_tasks values
      ('T1','{"id":"T1","unit":"UBND Phường","doc":"Thông báo 01"}'),
      ('T2','{"id":"T2","unit":"MTTQ","doc":"Thông báo 02"}'),
      ('T3','{"id":"T3","unit":"UBND phường","doc":"Thông báo 03","vpduAssessment":"Hoàn thành"}');
  `);
  await db.exec(target);
  await db.exec(target); // chạy lặp không lỗi

  // Danh mục đơn vị mới được nhận diện
  const norm = async v => (await db.query('select private.normalize_unit_name($1) n', [v])).rows[0].n;
  assert.equal(await norm('phòng văn hoá – khoa học'), 'Phòng Văn hóa - Khoa học');
  assert.equal(await norm('Văn phòng UBND và HĐND'), 'Văn phòng UBND và HĐND');
  assert.equal(await norm('HĐND'), 'HĐND');
  assert.equal(await norm('Trạm Y tế phường'), 'Trạm Y tế');

  // Trước khi giao: Phòng Nội vụ không thấy nhiệm vụ
  assert.equal(await count(noiVu, 'select count(*)::int n from public.ubkt_tasks'), 0);

  // Chỉ UBND giao; đơn vị ngoài danh mục, nhiệm vụ của đơn vị khác, nhiệm vụ đã hoàn thành đều bị chặn
  await denied(vpdu, `select * from public.ubnd_giao_don_vi('T1', array['Phòng Nội vụ'], 'x')`);
  await denied(mttq, `select * from public.ubnd_giao_don_vi('T1', array['Phòng Nội vụ'], 'x')`);
  await denied(ubnd, `select * from public.ubnd_giao_don_vi('T2', array['Phòng Nội vụ'], 'x')`);
  await denied(ubnd, `select * from public.ubnd_giao_don_vi('T3', array['Phòng Nội vụ'], 'x')`);
  await denied(ubnd, `select * from public.ubnd_giao_don_vi('T1', array['MTTQ'], 'x')`, [], /không thuộc/);
  await denied(ubnd, `select * from public.ubnd_giao_don_vi('T1', array['Phòng Nội vụ'], '  ')`);
  await denied(ubnd, `select * from public.ubnd_giao_don_vi('T1', array['Phòng Nội vụ'], 'x', '2020-01-01')`);

  const rows = await as(ubnd, `select * from public.ubnd_giao_don_vi('T1', array['Phòng Nội vụ','công an'], 'Rà soát hồ sơ, báo cáo kết quả', '2099-01-31')`);
  assert.deepEqual(rows.map(r => r.don_vi).sort(), ['Phòng Nội vụ', 'Đảng uỷ - BCH Công an phường'].sort());
  assert.equal((await db.query(`select count(*)::int n from public.system_notifications where recipient_id in ('${noiVu}','${congAn}')`)).rows[0].n, 2);
  assert.equal((await db.query(`select count(*)::int n from public.task_progress_logs where entry_type='phan_cong'`)).rows[0].n, 1);

  // Đơn vị được giao thấy đúng nhiệm vụ, thấy phần việc của mình; đơn vị chưa duyệt, đơn vị khác không thấy
  assert.equal(await count(noiVu, 'select count(*)::int n from public.ubkt_tasks'), 1);
  assert.equal(await count(noiVu, 'select count(*)::int n from public.ubnd_phan_cong'), 1);
  assert.equal(await count(ubnd, 'select count(*)::int n from public.ubnd_phan_cong'), 2);
  assert.equal(await count(vpdu, 'select count(*)::int n from public.ubnd_phan_cong'), 2);
  assert.equal(await count(mttq, 'select count(*)::int n from public.ubnd_phan_cong'), 0);
  assert.equal(await count(ytePending, 'select count(*)::int n from public.ubkt_tasks'), 0);
  // Không ai ghi trực tiếp vào bảng phân công
  await denied(ubnd, `insert into public.ubnd_phan_cong(task_id, don_vi, noi_dung) values ('T1','Trạm Y tế','x')`);
  await denied(noiVu, `update public.ubnd_phan_cong set trang_thai='hoan_thanh' returning id`);

  // Đơn vị được giao gửi báo cáo trên nhật ký như phối hợp; không gửi đề nghị kết thúc nhiệm vụ
  await as(noiVu, `insert into public.task_progress_logs(task_id, author_id, entry_type, content) values ('T1','${noiVu}','phoi_hop','Đã rà soát 50%')`);
  await denied(noiVu, `insert into public.task_progress_logs(task_id, author_id, entry_type, content, van_ban_so, van_ban_ngay) values ('T1','${noiVu}','de_nghi_ket_thuc','x','1','2026-12-01')`);

  // UBND chưa đề nghị kết thúc được khi còn phần việc chưa công nhận
  await denied(ubnd, `insert into public.task_progress_logs(task_id, author_id, entry_type, content, van_ban_so, van_ban_ngay) values ('T1','${ubnd}','de_nghi_ket_thuc','Xong','12','2026-12-15')`, [], /chưa được Ủy ban nhân dân phường công nhận/);

  // Đề nghị hoàn thành và thẩm định cấp một
  await denied(mttq, `select * from public.don_vi_de_nghi_xong('T1','x')`);
  await denied(noiVu, `select * from public.ubnd_tham_dinh_don_vi('T1','Phòng Nội vụ', true)`);
  await denied(ubnd, `select * from public.ubnd_tham_dinh_don_vi('T1','Phòng Nội vụ', true)`, [], /chưa có đề nghị/);
  await as(noiVu, `select * from public.don_vi_de_nghi_xong('T1','Đã hoàn thành rà soát','15/BC-NV','2026-12-10')`);
  await denied(noiVu, `select * from public.don_vi_de_nghi_xong('T1','lần hai')`);
  await denied(ubnd, `select * from public.ubnd_tham_dinh_don_vi('T1','Phòng Nội vụ', false, ' ')`, [], /nội dung cần bổ sung/);
  const [tl] = await as(ubnd, `select * from public.ubnd_tham_dinh_don_vi('T1','Phòng Nội vụ', false, 'Bổ sung danh sách hồ sơ')`);
  assert.equal(tl.trang_thai, 'tra_lai');
  await as(noiVu, `select * from public.don_vi_de_nghi_xong('T1','Đã bổ sung danh sách')`);
  const [ok] = await as(ubnd, `select * from public.ubnd_tham_dinh_don_vi('T1','Phòng Nội vụ', true, null)`);
  assert.equal(ok.trang_thai, 'hoan_thanh');
  await denied(ubnd, `select public.ubnd_thu_hoi_don_vi('T1','Phòng Nội vụ')`, [], /đã hoàn thành/);
  // Thu hồi phần việc của Công an rồi UBND đề nghị kết thúc được
  await as(ubnd, `select public.ubnd_thu_hoi_don_vi('T1','Đảng uỷ - BCH Công an phường')`);
  assert.equal(await count(congAn, 'select count(*)::int n from public.ubkt_tasks'), 0);
  await as(ubnd, `insert into public.task_progress_logs(task_id, author_id, entry_type, content, van_ban_so, van_ban_ngay) values ('T1','${ubnd}','de_nghi_ket_thuc','Xong','12','2026-12-15')`);
  assert.equal((await db.query(`select count(*)::int n from public.task_progress_logs where entry_type in ('phan_cong','de_nghi_xong_phan_viec','tham_dinh_cap_mot')`)).rows[0].n, 6);

  // Khách không gọi được hàm
  await denied(null, `select * from public.ubnd_giao_don_vi('T1', array['Phòng Nội vụ'], 'x')`);

  // Hoàn tác
  await db.exec(rollback);
  assert.equal((await db.query(`select to_regclass('public.ubnd_phan_cong') r`)).rows[0].r, null);
  assert.equal(await norm('Phòng Nội vụ'), null);
  assert.equal(await norm('UBND phường'), 'UBND Phường');
  await db.exec(target);
  console.log('ubnd-phan-cong: đạt');
} finally {
  await db.close();
}
