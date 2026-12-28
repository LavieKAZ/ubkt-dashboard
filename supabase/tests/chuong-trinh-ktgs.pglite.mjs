import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
const require = createRequire(process.env.KTGS_TEST_PACKAGE ?? import.meta.url)
const { PGlite } = require('@electric-sql/pglite')
const { pgcrypto } = require('@electric-sql/pglite/contrib/pgcrypto')
const db = new PGlite({ extensions: { pgcrypto } })
const sql = (name) => readFile(new URL('../' + name + '.sql', import.meta.url), 'utf8')
const migration = 'migrations/20270102090000_chuong_trinh_ktgs'
const lienThong = 'migrations/20270103090000_lien_thong_chuong_trinh'
const dangVien = 'migrations/20270104090000_so_dang_vien_doi_tuong'
const vpdu = 'migrations/20270105090000_vpdu_khong_truy_cap_chuong_trinh'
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
    create table public.user_profiles(id uuid primary key, role text, approval_status text, is_active boolean, full_name text, unit_name text, requested_unit text);
    create function private.normalize_unit_name(v text) returns text language sql immutable as $$ select v $$;
    create table public.ubkt_base_orgs(id text primary key);
    insert into auth.users values ('${uid}', 'test@example.local');
    insert into public.user_profiles values ('${uid}', 'admin', 'approved', true, 'Cán bộ', null, null);`)
  for (const f of ['migrations/20261203090000_tham_dinh_ktgs_qd225', 'migrations/20261203110000_ubkt_dieu_32',
    'migrations/20261231140000_so_lieu_ktgs_thang', 'migrations/20270101090000_ke_hoach_nam', migration, migration, lienThong, lienThong, dangVien, dangVien, vpdu, vpdu,
    'migrations/20270106090000_theo_doi_nhieu_nam', 'migrations/20270107090000_gop_kiem_tra_giam_sat',
    'migrations/20270108090000_chuong_trinh_ubkt_2027_chinh_thuc', 'migrations/20270108100000_doi_tuong_co_quan_tham_muu', 'migrations/20270108100000_doi_tuong_co_quan_tham_muu',
    'migrations/20271228090000_doan_to_kiem_tra_giam_sat', 'migrations/20271228090000_doan_to_kiem_tra_giam_sat'])
    await db.exec(await sql(f))
  await db.exec(`set test.uid='${uid}'`)
  await seedLienThong()
}
/* Dữ liệu liên thông: kế hoạch của hai đơn vị, một mục số liệu tháng của Ủy ban Kiểm tra. */
async function seedLienThong() {
  await db.exec(`reset role; delete from public.tdk_settings where key='ma_nop'; set role anon`)
  const nop = (p) => one('select public.tdk_kh_nop($1)', [p])
  assert.equal(await nop({ nam: 2027, don_vi: 'TT001', dang_vien: 40, to_dang: true, trang_thai: 'du_thao', dong: [
    { loai: 'kt', noi_dung: 'Kiểm tra chi bộ trực thuộc', doi_tuong: 'Chi bộ 1', tu_thang: '4', den_thang: '5', ma_bieu: 'I_K30' },
    { loai: 'cd', noi_dung: 'Giám sát chuyên đề', doi_tuong: 'Chi bộ 2', tu_thang: '9', den_thang: '9', ma_bieu: 'II_GSCD' },
    { loai: 'kt', noi_dung: 'Mục sai', doi_tuong: 'Chi bộ 3', tu_thang: '13', ma_bieu: 'I_GSCD' }] }), 'ok')
  assert.equal(await nop({ nam: 2027, don_vi: 'CB014', chi_uy: true, dang_vien: 35, to_dang: false, trang_thai: 'du_thao', dong: [
    { loai: 'cd', noi_dung: 'Giám sát cấp ủy viên', doi_tuong: 'Bí thư chi bộ', thoi_gian: 'Quý II năm 2027', ma_bieu: 'II_GSCD' },
    { loai: 'tx', noi_dung: 'Giám sát thường xuyên', doi_tuong: 'Đảng viên', thoi_gian: 'Thường xuyên' }] }), 'ok')
  await db.exec(`reset role;
    update public.tdk_units set cap_tk='F' where id='UBKT';
    insert into public.tdk_periods(id, ten, loai, tu_ngay, den_ngay, mo) values ('2027-T03','Tháng 3 năm 2027','thang','2027-03-01','2027-03-31',true) on conflict do nothing;
    update private.ctkg_cuoc set so_qd='15-QĐ/ĐU' where ten='Kiểm tra việc thi hành kỷ luật trong Đảng';
    insert into public.tdk_tk_bao_cao(id, unit_id, period_id, trang_thai) values ('00000000-0000-0000-0000-0000000000b1','UBKT','2027-T03','dat');
    insert into public.tdk_tk_muc(bao_cao_id, loai, mo_ta, so_vb) values ('00000000-0000-0000-0000-0000000000b1','II_KTHKL','Kiểm tra thi hành kỷ luật','15 - QĐ/ĐU');
    insert into public.tdk_periods(id, ten, loai, tu_ngay, den_ngay, mo) values ('2027-T05','Tháng 5 năm 2027','thang','2027-05-01','2027-05-31',true) on conflict do nothing;
    insert into public.tdk_tk_bao_cao(id, unit_id, period_id, trang_thai) values ('00000000-0000-0000-0000-0000000000b2','TT001','2027-T05','da_nop');
    insert into public.tdk_tk_muc(bao_cao_id, loai, mo_ta) values ('00000000-0000-0000-0000-0000000000b2','I_K30','Kiểm tra Chi bộ 1');`)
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

  // Văn phòng Đảng ủy không xem, không sửa chương trình; cuộc của Ban Thường vụ chỉ tài khoản quản trị sửa.
  const tv = d.cuoc.find((c) => c.chu_the === 'ban_thuong_vu')
  await as('vpdu')
  assert(await denied(xem))
  assert(await denied(() => xoa(r.id)))
  assert(await denied(() => luu({ ...tv, ten: tv.ten + ' (sửa)' })))
  await as('admin')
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
  await lienThongTests()
  console.log('Đạt chương trình kiểm tra, giám sát')
}
async function lienThongTests() {
  await as('admin')
  const d = await xem()
  // Mục của Biểu thống kê gắn sẵn theo chủ thể, loại cuộc.
  const ma = (ten) => d.cuoc.find((c) => c.ten.startsWith(ten)).ma_bieu
  assert.equal(ma('Chỉnh trang'), 'I_K30')
  assert.equal(ma('Nghị quyết số 80'), 'I_GSCD')
  assert.equal(ma('Kiểm tra việc thực hiện nhiệm vụ'), 'II_KNV')
  assert.equal(ma('Kiểm tra việc thi hành kỷ luật'), 'II_KTHKL')
  assert.equal(ma('Kiểm tra tài chính cấp ủy cấp dưới'), 'II_TCD')
  assert.equal(ma('Chỉ thị số 15'), 'II_GSCD')
  assert.equal(ma('Kiểm soát tài sản'), null)
  assert(d.bieu.some((b) => b.ma === 'II_KNV') && !d.bieu.some((b) => b.ma === 'II_KL'))
  // Số liệu tháng của Ủy ban Kiểm tra được đối chiếu theo số quyết định.
  const kl = d.cuoc.find((c) => c.ten === 'Kiểm tra việc thi hành kỷ luật trong Đảng')
  assert.deepEqual(kl.da_khai, [{ ky: 'Tháng 3 năm 2027', thang: 3, dat: true }])
  assert.deepEqual(d.cuoc.find((c) => c.ten.startsWith('Chỉnh trang')).da_khai, [])
  // Kế hoạch của đơn vị: tháng nhập bằng ô chọn, hoặc suy ra từ mốc ghi bằng chữ; mục sai bị bỏ trống.
  const tt = d.don_vi.find((u) => u.id === 'TT001').tu_thuc_hien
  assert.deepEqual(tt.map((x) => [x.tu, x.den, x.ma_bieu, x.uoc]), [[4, 5, 'I_K30', false], [9, 9, 'II_GSCD', false], [null, null, null, true]])
  const dv = d.don_vi.find((u) => u.id === 'TT001')
  assert.deepEqual(dv.thang_nop, [{ thang: 5, trang_thai: 'da_nop', khong_phat_sinh: false }])
  assert.deepEqual(dv.so_lieu, [{ loai: 'I_K30', thang: 5, dat: false }])
  const cb = d.don_vi.find((u) => u.id === 'CB014').tu_thuc_hien
  assert.deepEqual(cb.map((x) => [x.tu, x.den, x.ma_bieu, x.uoc]), [[4, 6, null, true], [null, null, null, true]])
  // Lưu mục, quyết định, thông báo kết luận; kiểm tra phù hợp chủ thể, loại cuộc.
  const r = await luu({ chu_the: 'uy_ban_kiem_tra', loai: 'kiem_tra', ten: 'Kiểm tra đảng phí', tu_thang: 6, den_thang: 6, ma_bieu: 'II_DP',
    so_qd: '20-QĐ/UBKT', ngay_qd: '2027-06-02', so_tb: '21-TB/UBKT', ngay_tb: '2027-06-28' })
  assert(r.id)
  const c = (await xem()).cuoc.find((x) => x.id === r.id)
  assert.deepEqual([c.ma_bieu, c.so_qd, c.ngay_qd, c.so_tb, c.ngay_tb], ['II_DP', '20-QĐ/UBKT', '2027-06-02', '21-TB/UBKT', '2027-06-28'])
  assert.match((await luu({ chu_the: 'ban_thuong_vu', loai: 'kiem_tra', ten: 'Mục sai', tu_thang: 1, den_thang: 1, ma_bieu: 'II_KNV' })).loi, /Biểu thống kê/)
  assert.match((await luu({ id: r.id, chu_the: 'uy_ban_kiem_tra', loai: 'kiem_tra', ten: 'Kiểm tra đảng phí', tu_thang: 6, den_thang: 6,
    ngay_qd: '2027-06-10', ngay_tb: '2027-06-01' })).loi, /thông báo kết luận/)
  assert.equal((await luu({ chu_the: 'ban_thuong_vu', loai: 'giam_sat', ten: 'Mặc định', tu_thang: 2, den_thang: 2 })).id.length, 36)
  assert.equal((await xem()).cuoc.find((x) => x.ten === 'Mặc định').ma_bieu, 'I_GSCD')
  // Đánh giá kế hoạch: có tháng thì không thiếu mốc thời gian.
  await db.exec('reset role')
  assert.equal(await one(`select tdk_private.kh_danh_gia(k) from tdk_private.kh_nam k where don_vi='TT001'`), 'Chưa xét')
  assert.deepEqual(await one(`select tdk_private.kh_thang_chu('Tháng 10 và tháng 12')`), [10, 12])
  assert.deepEqual(await one(`select tdk_private.kh_thang_chu('quý IV')`), [10, 12])
  assert.equal(await one(`select tdk_private.kh_thang_chu('Thường xuyên')`), null)
  // Số đảng viên là đối tượng và chức danh.
  await as('admin')
  const dvc = await luu({ chu_the: 'uy_ban_kiem_tra', loai: 'giam_sat', ten: 'Giám sát đảng viên', tu_thang: 7, den_thang: 7, dv_so: 3, dv_chuc_danh: 'Bí thư, Phó Bí thư chi bộ' })
  let g = (await xem()).cuoc.find((x) => x.id === dvc.id)
  assert.deepEqual([g.dv_so, g.dv_chuc_danh], [3, 'Bí thư, Phó Bí thư chi bộ'])
  assert.match((await luu({ id: dvc.id, chu_the: 'uy_ban_kiem_tra', loai: 'giam_sat', ten: 'Giám sát đảng viên', tu_thang: 7, den_thang: 7, dv_so: -1 })).loi, /hợp lệ/)
  assert((await luu({ id: dvc.id, chu_the: 'uy_ban_kiem_tra', loai: 'giam_sat', ten: 'Giám sát đảng viên', tu_thang: 7, den_thang: 7, dv_so: '' })).id)
  g = (await xem()).cuoc.find((x) => x.id === dvc.id)
  assert.equal(g.dv_so, null)
  await db.exec('reset role')
  await db.exec(`delete from private.ctkg_cuoc where ten in ('Kiểm tra đảng phí','Mặc định','Giám sát đảng viên')`)
  // Cơ quan tham mưu, giúp việc được chọn làm đối tượng; danh sách trả về riêng, không lẫn vào tổ chức đảng trực thuộc.
  await as('ubkt')
  const d2 = await xem()
  assert.deepEqual(d2.co_quan_tm.map((u) => u.id), ['TM-VP', 'TM-BXD', 'TM-UBKT', 'TM-TTCT'])
  assert(!d2.don_vi.some((u) => u.id.startsWith('TM-')))
  const cq = await luu({ chu_the: 'uy_ban_kiem_tra', loai: 'kiem_tra', ten: 'Kiểm tra Ban Xây dựng Đảng', tu_thang: 1, den_thang: 1, doi_tuong: ['TM-BXD', 'TT003'] })
  assert(cq.id, JSON.stringify(cq))
  assert.deepEqual([...(await xem()).cuoc.find((x) => x.id === cq.id).doi_tuong].sort(), ['TM-BXD', 'TT003'])
  assert.match((await luu({ chu_the: 'uy_ban_kiem_tra', loai: 'kiem_tra', ten: 'Sai đối tượng', tu_thang: 1, den_thang: 1, doi_tuong: ['HDND'] })).loi, /không thuộc/)
  // Đoàn, Tổ của chương trình: lưu theo từng Đoàn, Tổ; tdn_xem trả về để Bảng theo dõi dùng chung.
  const dd = await luu({ id: cq.id, chu_the: 'uy_ban_kiem_tra', loai: 'kiem_tra', ten: 'Kiểm tra Ban Xây dựng Đảng', tu_thang: 1, den_thang: 1, doi_tuong: ['TT003', 'TM-BXD'],
    dv_so: 6, doan: [{ tv: 7, dv: 4, cu: 2, dt: ['TT003'] }, { tv: 3, dv: 2, cu: 1, dt: ['TM-BXD'] }] })
  assert.equal(dd.id, cq.id)
  const ck = (await xem()).cuoc.find((x) => x.id === cq.id)
  assert.equal(ck.doan.length, 2)
  assert.equal(ck.dv_cap_uy, 3)
  assert.match((await luu({ id: cq.id, chu_the: 'uy_ban_kiem_tra', loai: 'kiem_tra', ten: 'Kiểm tra Ban Xây dựng Đảng', tu_thang: 1, den_thang: 1, doi_tuong: ['TT003'],
    doan: [{ tv: 7, dt: ['TM-BXD'] }] })).loi, /^Đoàn, Tổ số 1: có đối tượng không thuộc/)
  await as('admin')
  const t = await one(`select public.tdn_xem('{}')`)
  assert.equal(t.cuoc.find((x) => x.id === cq.id).doan.length, 2)
  assert(t.co_quan_tm.some((u) => u.ma === 'TM-BXD'))
  await db.exec('reset role')
  await db.exec(`delete from private.ctkg_cuoc where ten = 'Kiểm tra Ban Xây dựng Đảng'`)
}
/* Cầu nối cho kiểm thử giao diện p40: mỗi dòng {name,p,role} → {data,error}. */
async function bridge() {
  const { createInterface } = await import('node:readline')
  console.log('ready')
  for await (const line of createInterface({ input: process.stdin })) {
    const { name, p, role } = JSON.parse(line)
    try {
      if (!['ctkg_xem', 'ctkg_luu', 'ctkg_xoa', 'tdn_xem', 'tdn_luu', 'tdn_xoa', 'tdn_ubkt_tham_dinh'].includes(name)) throw Error('sai hàm')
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
