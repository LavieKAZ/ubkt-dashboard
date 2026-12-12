// Kiểm thử số liệu kiểm tra, giám sát hằng tháng trên PostgreSQL cục bộ trong bộ nhớ. Không dùng URL Supabase.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'

const require = createRequire(process.env.KTGS_TEST_PACKAGE ?? import.meta.url)
const { PGlite } = require('@electric-sql/pglite')
const { pgcrypto } = require('@electric-sql/pglite/contrib/pgcrypto')
const db = new PGlite({ extensions: { pgcrypto } })
const file = name => new URL('../migrations/' + name, import.meta.url)
const UBKT_USER = '00000000-0000-0000-0000-0000000000a1'
const sender = { ho_ten: 'Người kiểm thử', chuc_vu: 'Bí thư' }

try {
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create table auth.users(id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create table public.user_profiles(id uuid primary key, role text, approval_status text, is_active boolean, full_name text);
    create table public.ubkt_base_orgs(id text primary key);
    insert into auth.users values ('${UBKT_USER}', 'ubkt@example.local');
    insert into public.user_profiles values ('${UBKT_USER}', 'ubkt', 'approved', true, 'Cán bộ UBKT');
  `)
  for (const name of ['20261203090000_tham_dinh_ktgs_qd225.sql', '20261203110000_ubkt_dieu_32.sql', '20261231140000_so_lieu_ktgs_thang.sql']) {
    await db.exec(await readFile(file(name), 'utf8'))
  }
  // Chạy lại được.
  await db.exec(await readFile(file('20261231140000_so_lieu_ktgs_thang.sql'), 'utf8'))

  const one = async (sql, params = []) => (await db.query(sql, params)).rows[0]
  const asRole = async (role, uid, fn) => {
    await db.exec(`set role ${role}; select set_config('test.uid', '${uid ?? ''}', false)`)
    try { return await fn() } finally { await db.exec(`reset role; select set_config('test.uid', '', false)`) }
  }
  const nop = (unit, muc, extra = {}) => asRole('anon', null, async () =>
    (await one('select public.tdk_nop_thang($1::jsonb) as r', [JSON.stringify({ period_id: '2026-T12', unit_id: unit, nguoi_nop: sender, muc, ...extra })])).r)
  const ubkt = fn => asRole('authenticated', UBKT_USER, fn)

  // Danh mục: 191 dòng số liệu, mỗi dòng đúng một ô nhập (trừ dòng thời điểm 199).
  assert.equal(Number((await one('select count(*) n from public.tdk_tk_dong where du_lieu')).n), 191)
  assert.equal(Number((await one('select count(*) n from public.tdk_tk_anh_xa')).n), 190)
  // Cột theo cấp.
  assert.deepEqual((await db.query(`select id, cap_tk from public.tdk_units where id in ('UBKT','CB014','TT001','TT001.CB001') order by id`)).rows,
    [{ id: 'CB014', cap_tk: 'I' }, { id: 'TT001', cap_tk: 'G' }, { id: 'TT001.CB001', cap_tk: 'J' }, { id: 'UBKT', cap_tk: 'F' }])

  // Chi bộ khai kiểm tra theo Điều 30 và một vụ kỷ luật.
  const k30 = { loai: 'I_K30', mo_ta: 'Kiểm tra chi ủy viên', so_lieu: { so_dv: 2, dv_cuv: 1, dv_tot: 1, dv_chua_tot: 1, dv_vi_pham: 1, dv_phai_kl: 0 } }
  assert.equal(await nop('CB014', [k30, { loai: 'I_KL', so_lieu: { dv_kl: 1, dv_khien_trach: 1 } }]), 'ok')
  // Chi bộ không được khai phần UBKT.
  await assert.rejects(nop('CB014', [{ loai: 'II_KDH', so_lieu: { so_dv: 1 } }]), /không thuộc phạm vi/)
  // Khóa lạ, số âm, số lẻ bị chặn.
  await assert.rejects(nop('CB014', [{ loai: 'I_K30', so_lieu: { abc: 1 } }]), /Mục khai không hợp lệ/)
  await assert.rejects(nop('CB014', [{ loai: 'I_K30', so_lieu: { so_dv: -1 } }]), /Số liệu không hợp lệ/)
  await assert.rejects(nop('CB014', [{ loai: 'I_K30', so_lieu: { so_dv: 1.5 } }]), /Số liệu không hợp lệ/)
  // Đơn vị UBKT không nộp ẩn danh được.
  await assert.rejects(nop('UBKT', []), /Không tìm thấy đơn vị/)
  // Ẩn danh không đọc được báo cáo.
  await assert.rejects(asRole('anon', null, () => db.query('select * from public.tdk_tk_bao_cao')), /permission denied/)

  // Đảng bộ khai cả phần cấp ủy và phần UBKT; một mục sai quan hệ "trong đó".
  assert.equal(await nop('TT001', [
    { loai: 'I_GSCD', so_lieu: { so_tc: 2, tc_tot: 2 } },
    { loai: 'II_KDH', so_lieu: { so_dv: 1, dv_vi_pham: 1, dv_phai_kl: 2 } },
  ]), 'ok')
  // Chi bộ thuộc đảng bộ: không phát sinh.
  assert.equal(await nop('TT001.CB001', []), 'ok')

  const nx = await ubkt(async () => (await db.query(`
    select u.id, n.noi_dung from public.tdk_tk_nhan_xet n join public.tdk_tk_bao_cao b on b.id = n.bao_cao_id
    join public.tdk_units u on u.id = b.unit_id order by u.id, n.id`)).rows)
  assert(nx.some(x => x.id === 'TT001' && /lớn hơn/.test(x.noi_dung)), 'Phải thi hành kỷ luật lớn hơn có vi phạm')
  assert(!nx.some(x => x.id === 'CB014'), 'Báo cáo chi bộ hợp lệ không có nhận xét')
  assert.equal((await ubkt(() => one(`select khong_phat_sinh from public.tdk_tk_bao_cao where unit_id = 'TT001.CB001'`))).khong_phat_sinh, true)

  // UBKT nhập báo cáo của Đảng ủy phường, UBKT Đảng ủy phường (cột F), kèm số đảng viên phải kê khai.
  assert.equal(await ubkt(async () => (await one('select public.tdk_nop_thang($1::jsonb) as r', [JSON.stringify({
    period_id: '2026-T12', unit_id: 'UBKT', nguoi_nop: sender, ton: { dv_phai_ke_khai: 120 },
    muc: [{ loai: 'II_DT', so_lieu: { tong: 3, to_cao: 1, phan_anh: 2 } }],
  })])).r), 'ok')

  // Số đầu kỳ (lũy kế đến hết tháng 11 đã nộp Thành ủy).
  await ubkt(() => db.query('select public.tdk_tk_luu_dau_ky(2026, 11, $1::jsonb)', [JSON.stringify([
    { dong: 15, cot: 'I', gia_tri: 10 }, { dong: 209, cot: 'F', gia_tri: 5 }, { dong: 199, cot: 'F', gia_tri: 100 },
  ])]))

  // Chưa xác nhận: lũy kế chỉ có đầu kỳ.
  const luyKe = async () => Object.fromEntries((await ubkt(() => db.query('select dong, cot, gia_tri from public.tdk_tk_luy_ke(2026, 12)'))).rows
    .map(r => [r.dong + r.cot, Number(r.gia_tri)]))
  let lk = await luyKe()
  assert.equal(lk['15I'], 10)
  assert.equal(lk['199F'], 100)

  // Trả lại phải có lý do; xác nhận thì vào lũy kế.
  const id = async unit => (await ubkt(() => one('select id from public.tdk_tk_bao_cao where unit_id = $1', [unit]))).id
  const idTT = await id('TT001')
  await assert.rejects(ubkt(() => one('select public.tdk_tk_xac_nhan($1, false, $2)', [idTT, ''])), /lý do/)
  await ubkt(() => one('select public.tdk_tk_xac_nhan($1, false, $2)', [idTT, 'Đề nghị rà soát số phải thi hành kỷ luật.']))
  for (const unit of ['CB014', 'UBKT']) { const x = await id(unit); await ubkt(() => one('select public.tdk_tk_xac_nhan($1, true)', [x])) }
  lk = await luyKe()
  assert.equal(lk['15I'], 12, 'Đầu kỳ 10 + 2 đảng viên được kiểm tra')
  assert.equal(lk['16I'], 1)
  assert.equal(lk['49I'], 1)
  assert.equal(lk['209F'], 8)
  assert.equal(lk['199F'], 120, 'Số thời điểm lấy số mới nhất, không cộng đầu kỳ')
  assert.equal(lk['35G'], undefined, 'Báo cáo bị trả lại chưa vào lũy kế')

  // Đã xác nhận thì đơn vị không nộp đè được; bị trả lại thì nộp lại được.
  await assert.rejects(nop('CB014', []), /đã được Ủy ban Kiểm tra xác nhận/)
  assert.equal(await nop('TT001', [{ loai: 'I_GSCD', so_lieu: { so_tc: 2, tc_tot: 2 } }]), 'ok')
  assert.equal((await ubkt(() => one(`select trang_thai, so_lan_nop from public.tdk_tk_bao_cao where unit_id = 'TT001'`))).so_lan_nop, 2)

  // Người không thuộc UBKT không gọi được hàm của UBKT.
  await assert.rejects(asRole('authenticated', '00000000-0000-0000-0000-0000000000b2', () => one('select * from public.tdk_tk_luy_ke(2026, 12)')), /Không có quyền/)
  await assert.rejects(asRole('anon', null, () => one('select * from public.tdk_tk_luy_ke(2026, 12)')), /permission denied/)

  console.log('Đạt số liệu kiểm tra, giám sát tháng: danh mục 191 dòng, cột theo cấp, nộp, thẩm định, xác nhận, lũy kế')
} finally {
  await db.close()
}
