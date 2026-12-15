import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const { PGlite } = await import(process.env.PGLITE_MODULE ? pathToFileURL(process.env.PGLITE_MODULE).href : '@electric-sql/pglite');
const db = new PGlite();
const mig = readFileSync(new URL('../migrations/20261231180000_luu_tru_nhiem_vu_cu.sql', import.meta.url), 'utf8');
const rb = readFileSync(new URL('../rollbacks/20261231180000_luu_tru_nhiem_vu_cu.rollback.sql', import.meta.url), 'utf8');
const n = async sql => (await db.query(sql)).rows[0].n;
try {
  await db.exec(`
    create schema private; create role anon; create role authenticated;
    create table public.ubkt_tasks(id text primary key, data jsonb not null, created_at timestamptz default now(), updated_at timestamptz default now());
    create table public.task_progress_logs(id uuid primary key default gen_random_uuid(), task_id text not null references public.ubkt_tasks(id) on delete cascade, content text, corrects_log_id uuid references public.task_progress_logs(id), created_at timestamptz default now());
    create table public.task_change_logs(id bigserial primary key, task_id text not null, field text, old_value jsonb, new_value jsonb, changed_at timestamptz default now());
    create table public.task_update_requests(id uuid primary key default gen_random_uuid(), task_id text not null references public.ubkt_tasks(id) on delete cascade, status text);
    insert into public.ubkt_tasks values
      ('k1','{"group":"Thông báo kết luận","content":"KL 1"}','2026-05-01','2026-06-01'),
      ('k2','{"group":"Thông báo kết luận","content":"KL 2"}','2026-05-02','2026-06-02'),
      ('d1','{"group":"Ý kiến chỉ đạo của TTĐU","content":"CĐ 1"}','2026-12-01','2026-12-02'),
      ('n1','{"group":"Thực hiện Nghị quyết","ldVanBanId":"vb1","content":"NQ 1"}','2026-12-01','2026-12-02'),
      ('n2','{"group":"Thông báo kết luận","ldVanBanId":"vb2","content":"Gắn nghị quyết"}','2026-12-01','2026-12-02');
    insert into public.task_progress_logs(id, task_id, content) values ('00000000-0000-0000-0000-000000000001','k1','Báo cáo tuần'), ('00000000-0000-0000-0000-000000000002','n1','Báo cáo NQ');
    insert into public.task_progress_logs(id, task_id, content, corrects_log_id) values ('00000000-0000-0000-0000-000000000003','k1','Đính chính','00000000-0000-0000-0000-000000000001');
    insert into public.task_change_logs(task_id, field) values ('k1','deadline'), ('n1','content');
    insert into public.task_update_requests(task_id, status) values ('d1','pending');
  `);
  await db.exec(mig); await db.exec(mig);
  assert.deepEqual((await db.query('select id from public.ubkt_tasks order by id')).rows.map(r => r.id), ['n1', 'n2'], 'chỉ giữ nghị quyết');
  assert.equal(await n('select count(*)::int n from luu_tru.ubkt_tasks'), 3);
  assert.equal(await n('select count(*)::int n from luu_tru.task_progress_logs'), 2);
  assert.equal(await n('select count(*)::int n from public.task_progress_logs'), 1);
  assert.equal(await n('select count(*)::int n from luu_tru.task_change_logs'), 1);
  assert.equal(await n('select count(*)::int n from public.task_change_logs'), 1);
  assert.equal(await n('select count(*)::int n from luu_tru.task_update_requests'), 1);
  assert.equal(await n("select count(*)::int n from luu_tru.ubkt_tasks where data->>'content'='KL 1' and created_at='2026-05-01'"), 1, 'giữ nguyên nội dung, ngày tạo');
  // Máy cũ ghi ngược danh sách cũ: bị bỏ qua, không lỗi; nhiệm vụ mới vẫn lưu được
  await db.exec(`insert into public.ubkt_tasks(id, data) values ('k1','{"group":"Thông báo kết luận"}'), ('moi1','{"group":"Thông báo kết luận","content":"Mới"}')
    on conflict (id) do update set data = excluded.data`);
  assert.deepEqual((await db.query('select id from public.ubkt_tasks order by id')).rows.map(r => r.id), ['moi1', 'n1', 'n2']);
  // Không mở cho tài khoản đăng nhập
  assert.equal((await db.query("select has_schema_privilege('authenticated','luu_tru','usage') ok")).rows[0].ok, false);
  // Khôi phục được
  await db.exec(rb);
  assert.equal(await n('select count(*)::int n from public.ubkt_tasks'), 6);
  assert.equal(await n('select count(*)::int n from public.task_progress_logs'), 3);
  assert.equal(await n('select count(*)::int n from public.task_change_logs'), 2);
  assert.equal(await n('select count(*)::int n from public.task_update_requests'), 1);
  console.log('Đạt: lưu trữ nhiệm vụ Kết luận, Chỉ đạo TTĐU; giữ Nghị quyết; chặn ghi ngược; chạy lặp; khôi phục được.');
} finally { await db.close(); }
