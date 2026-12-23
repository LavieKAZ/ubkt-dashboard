import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
const require = createRequire(process.env.KTGS_TEST_PACKAGE ?? import.meta.url)
const { PGlite } = require('@electric-sql/pglite')
const { pgcrypto } = require('@electric-sql/pglite/contrib/pgcrypto')
const db = new PGlite({ extensions: { pgcrypto } })
const sql = (name) => readFile(new URL('../' + name + '.sql', import.meta.url), 'utf8')
const migration = 'migrations/20270102090000_chuong_trinh_ktgs'
const uid = '00000000-0000-0000-0000-000000000001'
const query = async (s, a = []) => (await db.query(s, a)).rows
const one = async (s, a) => Object.values((await query(s, a))[0])[0]
const as = async (role) => db.exec(`reset role; update public.user_profiles set role='${role}'; set role authenticated`)
const xem = () => one(`select public.ctkg_xem('{"nam":2027}')`)
const luu = (p) => one('select public.ctkg_luu($1)', [p])
const xoa = (id) => one('select public.ctkg_xoa($1)', [{ id }])
const denied = async (fn) => {
  try { await fn(); return false } catch (e) { return /permission|privilege/i.test(String(e.message)) }
}
async function setup() {
  await db.exec(`create role anon; create role authenticated; create schema auth; create schema private;
    grant usage on schema private to authenticated;
    create table auth.users(id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create table public.user_profiles(id uuid primary key, role text, approval_status text, is_active boolean, full_name text);
    create table public.ubkt_base_orgs(id text primary key);
    insert into auth.users values ('${uid}', 'test@example.local');
    insert into public.user_profiles values ('${uid}', 'admin', 'approved', true, 'Cán bộ');`)
  for (const f of ['migrations/20261203090000_tham_dinh_ktgs_qd225', 'migrations/20261203110000_ubkt_dieu_32',
    'migrations/20261231140000_so_lieu_ktgs_thang', 'migrations/20270101090000_ke_hoach_nam', migration, migration])
    await db.exec(await sql(f))
  await db.exec(`set test.uid='${uid}'`)
}
async function tests() {
  // Nạp dữ liệu dự thảo đúng một lần, chạy lại tệp không nạp trùng.
  await as('admin')
  let d = await xem()
  assert.equal(d.cuoc.length, 23)
  assert.equal(d.cuoc.filter((c) => c.chu_the === 'ban_thuong_vu').length, 9)
  assert.equal(d.cuoc.filter((c) => c.loai === 'thuong_xuyen').length, 4)
  assert.equal(d.don_vi.length, 52)
  assert(!d.don_vi.some((u) => u.id === 'TT011' || u.id === 'CB008'))
  assert.deepEqual(d.quyen, { ban_thuong_vu: true, uy_ban_kiem_tra: true })
  assert(!JSON.stringify(d.cuoc).match(/\b(UBKT|BTV|TP\.HCM|TSTN|DVCI)\b/), 'không viết tắt trong dữ liệu nạp sẵn')

  // Thêm, sửa đối tượng, xóa.
  const r = await luu({ chu_the: 'uy_ban_kiem_tra', loai: 'giam_sat', ten: 'Giám sát thử', tu_thang: 3, den_thang: 4, doi_tuong: ['CB001', 'CB001', 'TT001'] })
  assert(r.id)
  d = await xem()
  const moi = d.cuoc.find((c) => c.id === r.id)
  assert.deepEqual(moi.doi_tuong.sort(), ['CB001', 'TT001'])
  assert((await luu({ id: r.id, chu_the: 'uy_ban_kiem_tra', loai: 'giam_sat', ten: 'Giám sát thử', tu_thang: 3, den_thang: 4, doi_tuong: ['CB014'] })).id)
  assert.deepEqual((await xem()).cuoc.find((c) => c.id === r.id).doi_tuong, ['CB014'])
  assert.match((await luu({ id: r.id, chu_the: 'uy_ban_kiem_tra', loai: 'giam_sat', ten: 'Giám sát thử', tu_thang: 5, den_thang: 4 })).loi, /tháng/)
  assert.match((await luu({ chu_the: 'uy_ban_kiem_tra', loai: 'kiem_tra', ten: 'Đối tượng sai', tu_thang: 1, den_thang: 1, doi_tuong: ['TT011'] })).loi, /đối tượng/)
  assert.match((await luu({ chu_the: 'uy_ban_kiem_tra', loai: 'kiem_tra', ten: 'X', tu_thang: 1, den_thang: 1 })).loi, /hợp lệ/)

  // Văn phòng Đảng ủy chỉ sửa phần Ban Thường vụ; Ủy ban Kiểm tra chỉ sửa phần của mình.
  await as('vpdu')
  d = await xem()
  assert.deepEqual(d.quyen, { ban_thuong_vu: true, uy_ban_kiem_tra: false })
  assert(await denied(() => xoa(r.id)))
  assert(await denied(() => luu({ chu_the: 'uy_ban_kiem_tra', loai: 'kiem_tra', ten: 'Không được', tu_thang: 1, den_thang: 1 })))
  const tv = d.cuoc.find((c) => c.chu_the === 'ban_thuong_vu')
  assert(await denied(() => luu({ ...tv, chu_the: 'uy_ban_kiem_tra' })), 'không chuyển cuộc sang chủ thể mình không được sửa')
  assert((await luu({ ...tv, ten: tv.ten + ' (sửa)' })).id)
  await as('ubkt')
  assert(await denied(() => luu({ ...tv, ten: 'Không được' })))
  assert((await xoa(r.id)).id)
  assert(!(await xem()).cuoc.some((c) => c.id === r.id))
  await db.exec('reset role')
  assert.equal(await one('select count(*)::int from private.ctkg_lich_su where cuoc = $1', [r.id]), 3)

  // Đơn vị và người chưa đăng nhập không xem, không sửa được.
  await as('unit')
  assert(await denied(xem))
  await db.exec('reset role; set role anon')
  assert(await denied(xem))
  assert(await denied(() => luu({ chu_the: 'uy_ban_kiem_tra', loai: 'kiem_tra', ten: 'Không được', tu_thang: 1, den_thang: 1 })))
  console.log('Đạt chương trình kiểm tra, giám sát')
}
/* Cầu nối cho kiểm thử giao diện p40: mỗi dòng {name,p,role} → {data,error}. */
async function bridge() {
  const { createInterface } = await import('node:readline')
  console.log('ready')
  for await (const line of createInterface({ input: process.stdin })) {
    const { name, p, role } = JSON.parse(line)
    try {
      if (!['ctkg_xem', 'ctkg_luu', 'ctkg_xoa'].includes(name)) throw Error('sai hàm')
      await db.exec(`reset role; update public.user_profiles set role='${['admin', 'vpdu', 'ubkt'].includes(role) ? role : 'unit'}'; set role authenticated`)
      console.log(JSON.stringify({ data: await one('select public.' + name + '($1)', [p]), error: null }))
    } catch (e) {
      console.log(JSON.stringify({ data: null, error: { message: String(e.message), code: /privilege|permission/i.test(e.message) ? '42501' : '' } }))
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
