import { createInterface } from 'node:readline'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
const require = createRequire(process.env.KTGS_TEST_PACKAGE ?? import.meta.url)
const { PGlite } = require('@electric-sql/pglite')
const { pgcrypto } = require('@electric-sql/pglite/contrib/pgcrypto')
const db = new PGlite({ extensions: { pgcrypto } })
const sql = (name) => readFile(new URL('../' + name + '.sql', import.meta.url), 'utf8')
const migration = '20270101090000_ke_hoach_nam'
const uid = '00000000-0000-0000-0000-000000000001'
const query = async (s, a = []) => (await db.query(s, a)).rows
const one = async (s, a) => Object.values((await query(s, a))[0])[0]
const submit = (p) => one('select public.tdk_kh_nop($1)', [p])
const read = () => one('select public.tdk_kh_xem(\'{"nam":2027}\')')
const row = async (id) => (await read()).rows.find((r) => r.id === id)
const setup = async () => {
  await db.exec(`create role anon;create role authenticated;create schema auth;
 create table auth.users(id uuid primary key,email text);
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
 create table public.user_profiles(id uuid primary key,role text,approval_status text,is_active boolean,full_name text);
 create table public.ubkt_base_orgs(id text primary key);
 insert into auth.users values ('${uid}','test@example.local');
 insert into public.user_profiles values ('${uid}','admin','approved',true,'Cán bộ địa bàn 01');`)
  for (const f of [
    '20261203090000_tham_dinh_ktgs_qd225',
    '20261203110000_ubkt_dieu_32',
    '20261231140000_so_lieu_ktgs_thang',
    migration,
    migration,
  ])
    await db.exec(await sql('migrations/' + f))
  await db.exec(
    `insert into tdk_private.kh_phan_cong values('CB001','${uid}'); set test.uid='${uid}';set role authenticated`,
  )
}
const line = {
  loai: 'tx',
  noi_dung: 'Thực hiện nghị quyết',
  doi_tuong: 'Bí thư',
  thoi_gian: 'Quý I',
  phuong_phap: 'Qua báo cáo',
  phan_cong: 'Phó Bí thư',
}
const sample = {
  nam: 2027,
  don_vi: 'CB001',
  chi_uy: false,
  dang_vien: 30,
  to_dang: false,
  trang_thai: 'ban_hanh',
  so: '01-KH/CB',
  ngay: '2027-01-15',
  trich_yeu: 'Kế hoạch năm',
  dong: [line],
}
async function tests() {
  const d = await read()
  assert(!d.rows.some((r) => r.id === 'TT011' || r.id === 'CB008' || r.id.includes('.')))
  assert.equal(d.rows.length, 52)
  assert.equal(d.rows[0].han, 'Chưa đặt hạn')
  assert.equal(
    await one('select tdk_kh_dat_han($1)', [{ nam: 2027, bieu: 'A', han: '2027-01-15', ly_do: 'Đặt hạn' }]),
    'ok',
  )
  await db.exec("reset role; update tdk_settings set value='mau' where key='ma_nop'; set role anon")
  await assert.rejects(read)
  await assert.rejects(query("select tdk_kh_dat_han('{}')"))
  await assert.rejects(query('select * from tdk_private.kh_nam'))
  assert.equal(await submit(sample), 'ma')
  for (const f of ['tdk_nop_cong_khai', 'tdk_nop_thang']) {
    await assert.rejects(
      query('select ' + f + '($1)', [{ period_id: '2026-T12', unit_id: 'CB001', ma_nop: 'sai' }]),
      (e) => ['Mã nộp không đúng.', 'Chưa nộp được báo cáo. Đề nghị thử lại sau.'].includes(e.message),
    )
    await assert.rejects(query('select ' + f + '($1)', [{ period_id: 'khong_co' }]), /Kỳ báo cáo không mở/)
  }
  await db.exec("reset role; update tdk_settings set value=null where key='ma_nop';set role anon")
  for (const id of ['TT011', 'TT001.CB001']) assert.equal(await submit({ ...sample, don_vi: id }), 'don_vi')
  assert.equal(await submit({ ...sample, trang_thai: 'du_thao' }), 'ok')
  await db.exec('set role authenticated')
  assert.equal((await row('CB001')).ho_so, null)
  assert.equal(await submit(sample), 'ok')
  assert.equal(await submit(sample), 'ly_do')
  assert.equal(await submit({ ...sample, trang_thai: 'chua' }), 'lui')
  for (const [change, ok] of [
    [{}, true],
    [{ dang_vien: 31 }, false],
    [{ chi_uy: true }, false],
    [{ chi_uy: true, dong: [line, { ...line, loai: 'cd' }] }, true],
    [{ dong: [] }, false],
    [{ dong: [{ ...line, phuong_phap: '' }] }, false],
  ]) {
    assert.equal(await submit({ ...sample, ...change, ly_do: 'Sửa mẫu' }), 'ok')
    const r = await row('CB001')
    assert.equal(r.dieu_kien === 'Đạt', ok)
    assert.equal(r.han, 'Đúng hạn')
  }
  assert.equal(await submit({ ...sample, don_vi: 'TT001', dong: [{ ...line, loai: 'kt' }] }), 'ok')
  assert.equal((await row('TT001')).dieu_kien, 'Đạt')
  await db.exec("reset role;update user_profiles set role='ubkt';set role authenticated")
  await assert.rejects(query("select tdk_kh_dat_han('{}')"))
  await db.exec('reset role')
  assert.equal(await one("select count(*)::int from tdk_private.muc_dia_ban where don_vi='CB001'"), 1)
  assert.equal(await one("select count(*)::int from tdk_private.kh_lich_su where doi_tuong='CB001'"), 8)
  assert.equal(await one("select tdk_private.kh_tinh_han(null,'2027-01-15','2027-01-15')"), 'Trong hạn')
  assert.equal(await one("select tdk_private.kh_tinh_han(null,'2027-01-17','2027-01-16')"), 'Trong hạn')
  assert.equal(await one("select tdk_private.kh_tinh_han(null,'2027-01-15','2027-01-16')"), 'Quá hạn')
  await db.exec(await sql('rollbacks/' + migration))
  await db.exec('set role anon')
  await assert.rejects(submit(sample))
  console.log('Đạt kiểm thử kế hoạch năm')
}
// Kênh thử qua đầu vào cục bộ, không mở kết nối mạng.
async function bridge() {
  console.log('ready')
  for await (const request of createInterface({ input: process.stdin })) {
    const { name, p, role } = JSON.parse(request)
    try {
      if (!['kh_nop', 'kh_dat_han', 'kh_xem'].includes(name)) throw Error()
      await db.exec(
        "reset role;update user_profiles set role='" +
          (role === 'admin' ? 'admin' : 'ubkt') +
          "';set role " +
          (role === 'unit' ? 'anon' : 'authenticated'),
      )
      const data = await one('select tdk_' + name + '($1)', [p])
      console.log(JSON.stringify({ data, error: null }))
    } catch {
      console.log(JSON.stringify({ data: null, error: { message: 'Thao tác không hợp lệ' } }))
    }
  }
}
try {
  await setup()
  if (process.argv.includes('--bridge')) await bridge()
  else await tests()
} finally {
  await db.close()
}
