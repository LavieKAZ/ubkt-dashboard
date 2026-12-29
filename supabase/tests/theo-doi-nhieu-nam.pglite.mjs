import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { createInterface } from 'node:readline'
const require = createRequire(process.env.KTGS_TEST_PACKAGE ?? import.meta.url)
const { PGlite } = require('@electric-sql/pglite')
const { pgcrypto } = require('@electric-sql/pglite/contrib/pgcrypto')
const db = new PGlite({ extensions: { pgcrypto } })
const sql = (name) => readFile(new URL('../' + name + '.sql', import.meta.url), 'utf8')
const uid = '00000000-0000-0000-0000-000000000001'
const query = async (s, a = []) => (await db.query(s, a)).rows
const one = async (s, a) => Object.values((await query(s, a))[0])[0]
/* Vai trò theo tài khoản đơn vị, đúng danh mục của trang đăng ký tài khoản */
const VAI = {
  admin: ['admin', null], ubkt: ['ubkt', null], vpdu: ['vpdu', null], bxdd: ['unit', 'Ban Xây dựng Đảng'], mttq: ['unit', 'MTTQ'],
  hdnd: ['unit', 'HĐND'], tyt: ['unit', 'Trạm Y tế'], ubnd: ['unit', 'UBND Phường'], ca: ['unit', 'Đảng uỷ - BCH Công an phường'],
  dtn: ['unit', 'Đoàn Thanh niên'], hpn: ['unit', 'Hội Liên hiệp Phụ nữ'], ccb: ['unit', 'Hội Cựu chiến binh']
}
const as = async (k) => { const [r, u] = VAI[k]; await db.exec(`reset role; update public.user_profiles set role='${r}', unit_name=${u ? `'${u}'` : 'null'}; set role authenticated`) }
const xem = () => one(`select public.tdn_xem('{}')`)
const luu = (p) => one('select public.tdn_luu($1)', [p])
const loi = async (fn) => { try { await fn(); return '' } catch (e) { return String(e.message) } }
const NAM = new Date().getFullYear()

async function setup() {
  await db.exec(`create role anon; create role authenticated; create schema auth; create schema private;
    grant usage on schema private to authenticated;
    create table auth.users(id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create table public.user_profiles(id uuid primary key, role text, approval_status text, is_active boolean, full_name text, unit_name text, requested_unit text);
    create table public.ubkt_base_orgs(id text primary key);
    create function private.normalize_unit_name(p_value text) returns text language sql immutable as $$ select p_value $$;
    insert into auth.users values ('${uid}', 'test@example.local');
    insert into public.user_profiles values ('${uid}', 'admin', 'approved', true, 'Cán bộ', null, null);`)
  for (const f of ['migrations/20261203090000_tham_dinh_ktgs_qd225', 'migrations/20261203110000_ubkt_dieu_32', 'migrations/20261231140000_so_lieu_ktgs_thang',
    'migrations/20270101090000_ke_hoach_nam', 'migrations/20270102090000_chuong_trinh_ktgs', 'migrations/20270103090000_lien_thong_chuong_trinh',
    'migrations/20270104090000_so_dang_vien_doi_tuong', 'migrations/20270105090000_vpdu_khong_truy_cap_chuong_trinh',
    'migrations/20270106090000_theo_doi_nhieu_nam', 'migrations/20270106090000_theo_doi_nhieu_nam',
    'migrations/20270107090000_gop_kiem_tra_giam_sat', 'migrations/20270107090000_gop_kiem_tra_giam_sat',
    'migrations/20270108100000_doi_tuong_co_quan_tham_muu', 'migrations/20271228090000_doan_to_kiem_tra_giam_sat', 'migrations/20271228090000_doan_to_kiem_tra_giam_sat',
    'migrations/20271229090000_don_vi_doan_the_ban_quan_ly_du_an', 'migrations/20271229090000_don_vi_doan_the_ban_quan_ly_du_an'])
    await db.exec(await sql(f))
  await db.exec(`set test.uid='${uid}'`)
}
const toChuc = async () => (await query(`select id from public.tdk_units where hieu_luc and cap_tren is null and bieu in ('A','B') order by stt limit 3`)).map(r => r.id)

async function tests() {
  const [tc1, tc2] = await toChuc()
  // Quản trị: thấy chương trình năm của Ban Thường vụ, Ủy ban Kiểm tra đã có (nối chung, không nhập lại), danh mục đủ.
  await as('admin')
  let d = await xem()
  assert.equal(d.quyen.xem_tat_ca, true)
  assert.equal(d.quyen.nhap.length, 11)
  assert.equal(d.co_quan.length, 11)
  assert.ok(d.to_chuc.length >= 40)
  const tuChuongTrinh = d.cuoc.filter(c => c.nguon === 'chuong_trinh')
  assert.ok(tuChuongTrinh.length > 0 && tuChuongTrinh.every(c => c.sua === false && c.loai !== 'thuong_xuyen'))
  // Cuộc trong chương trình có ưu điểm, hạn chế, kiến nghị; trang theo dõi nhận đủ quyết định, thông báo kết luận và kết quả.
  const kq = await one('select private.ctkg_luu($1)', [{ nam: 2027, chu_the: 'uy_ban_kiem_tra', loai: 'kiem_tra', ten: 'Kiểm tra tài chính đảng', tu_thang: 2, den_thang: 2,
    doi_tuong: [tc1], chi_dao: 'Chủ nhiệm Ủy ban Kiểm tra', so_qd: '50-QĐ/UBKTĐU', ngay_qd: '2027-01-05', so_tb: '61-TB/UBKTĐU', ngay_tb: '2027-03-15',
    uu_diem: 'Hồ sơ đầy đủ.', han_che: 'Chậm nộp đảng phí.', kien_nghi: 'Khắc phục trong quý II.' }])
  assert.ok(kq.id, JSON.stringify(kq))
  const ctx = await one(`select private.ctkg_xem('{"nam":2027}')`)
  const cx = ctx.cuoc.find(c => c.id === kq.id)
  assert.equal(cx.uu_diem, 'Hồ sơ đầy đủ.'); assert.equal(cx.kien_nghi, 'Khắc phục trong quý II.')
  d = await xem()
  const td = d.cuoc.find(c => c.id === kq.id)
  assert.equal(td.nguon, 'chuong_trinh'); assert.equal(td.han_che, 'Chậm nộp đảng phí.'); assert.equal(td.so_qd, '50-QĐ/UBKTĐU'); assert.equal(td.so_tb, '61-TB/UBKTĐU'); assert.equal(td.chi_dao, 'Chủ nhiệm Ủy ban Kiểm tra')
  const kq2 = await one('select private.ctkg_luu($1)', [{ id: kq.id, nam: 2027, chu_the: 'uy_ban_kiem_tra', loai: 'kiem_tra', ten: 'Kiểm tra tài chính đảng', tu_thang: 2, den_thang: 2, doi_tuong: [tc1], han_che: '' }])
  assert.ok(kq2.id)
  assert.equal((await one(`select private.ctkg_xem('{"nam":2027}')`)).cuoc.find(c => c.id === kq.id).han_che, null)
  await one('select private.ctkg_xoa($1)', [{ id: kq.id }])

  // Ủy ban Kiểm tra: nhập cuộc năm trước của mình; không nhập cuộc năm sau (thuộc trang Chương trình), không nhập của Ban Thường vụ.
  await as('ubkt')
  const ub = await luu({ nam: NAM - 1, chu_the: 'uy_ban_kiem_tra', loai: 'kiem_tra', linh_vuc: 'tai_chinh_dang', noi_dung: 'Thu, chi, quản lý tài chính đảng',
    tu_thang: 3, den_thang: 3, doi_tuong: [tc1, tc2], so_dang_vien: '4', uu_diem: 'Thu nộp đảng phí đầy đủ.', han_che: 'Sổ sách chưa kịp thời.' })
  assert.ok(ub.id)
  assert.match(await loi(() => luu({ nam: NAM + 1, chu_the: 'uy_ban_kiem_tra', loai: 'kiem_tra', linh_vuc: 'tai_chinh_dang', noi_dung: 'Cuộc năm sau', tu_thang: 1, den_thang: 1, doi_tuong: [tc1] })), /trang Chương trình kiểm tra, giám sát/)
  assert.match(await loi(() => luu({ nam: NAM - 1, chu_the: 'ban_thuong_vu', loai: 'kiem_tra', linh_vuc: 'xay_dung_dang', noi_dung: 'Cuộc của Ban Thường vụ', tu_thang: 1, den_thang: 1, doi_tuong: [tc1] })), /không được nhập/)
  assert.match(await loi(() => luu({ nam: NAM - 1, chu_the: 'uy_ban_kiem_tra', loai: 'kiem_tra', linh_vuc: 'tai_chinh_dang', noi_dung: 'Đối tượng sai', tu_thang: 1, den_thang: 1, doi_tuong: ['TYT'] })), /tổ chức đảng/)
  assert.match(await loi(() => luu({ nam: NAM - 1, chu_the: 'uy_ban_kiem_tra', loai: 'kiem_tra', linh_vuc: 'tai_chinh_dang', noi_dung: 'Thời gian sai', tu_thang: 5, den_thang: 2, doi_tuong: [tc1] })), /Thời gian/)
  // Cuộc năm sau của chủ thể khác: không lưu ưu điểm, hạn chế.
  d = await xem()
  assert.equal(d.cuoc.find(c => c.id === ub.id).sua, true)

  // Văn phòng Đảng ủy: chỉ thấy và sửa chương trình của Văn phòng Đảng ủy; không thấy cuộc của Ủy ban Kiểm tra.
  await as('vpdu')
  const vp = await luu({ nam: NAM + 1, chu_the: 'van_phong_dang_uy', loai: 'giam_sat', linh_vuc: 'tai_san_thu_nhap', noi_dung: 'Kê khai, công khai tài sản, thu nhập', tu_thang: 3, den_thang: 3, doi_tuong: [tc2], uu_diem: 'Không được lưu' })
  d = await xem()
  assert.deepEqual(d.quyen.nhap, ['van_phong_dang_uy'])
  assert.equal(d.quyen.xem_tat_ca, false)
  assert.deepEqual(d.cuoc.map(c => c.id), [vp.id])
  assert.equal(d.cuoc[0].uu_diem, null)
  assert.match(await loi(() => one('select public.tdn_xoa($1)', [{ id: ub.id }])), /permission|privilege/i)
  assert.match(await loi(() => luu({ nam: NAM, chu_the: 'van_phong_dang_uy', loai: 'kiem_soat_tai_san', linh_vuc: 'tai_san_thu_nhap', noi_dung: 'Loại sai', tu_thang: 1, den_thang: 1, doi_tuong: [tc2] })), /Loại cuộc/)

  // Ban Xây dựng Đảng: chương trình riêng.
  await as('bxdd')
  const bx = await luu({ nam: NAM, chu_the: 'ban_xay_dung_dang', loai: 'kiem_tra', linh_vuc: 'xay_dung_dang', noi_dung: 'Thực hiện nhiệm vụ kiểm tra, giám sát', tu_thang: 10, den_thang: 11, doi_tuong: [tc1] })
  assert.deepEqual((await xem()).cuoc.map(c => c.id), [bx.id])

  // Mặt trận: nhập cuộc của mình và nhập thay đoàn thể; đối tượng là cơ quan chính quyền; đoàn thể chờ thẩm định.
  await as('mttq')
  assert.match(await loi(() => luu({ nam: NAM, chu_the: 'mat_tran', loai: 'giam_sat', linh_vuc: 'dan_chu_co_so', noi_dung: 'Đối tượng sai', tu_thang: 6, den_thang: 6, doi_tuong: [tc1] })), /chính quyền/)
  assert.match(await loi(() => luu({ nam: NAM, chu_the: 'mat_tran', loai: 'kiem_tra', linh_vuc: 'dan_chu_co_so', noi_dung: 'Loại sai', tu_thang: 6, den_thang: 6, doi_tuong: ['UBND'] })), /Loại cuộc/)
  const mt = await luu({ nam: NAM, chu_the: 'mat_tran', loai: 'giam_sat', linh_vuc: 'dan_chu_co_so', noi_dung: 'Tiếp công dân, giải quyết khiếu nại, tố cáo', tu_thang: 6, den_thang: 6, doi_tuong: ['UBND'] })
  const dtn = await luu({ nam: NAM, chu_the: 'doan_thanh_nien', loai: 'giam_sat', linh_vuc: 'hanh_chinh_cong', noi_dung: 'Giải quyết thủ tục hành chính cho người dân', tu_thang: 7, den_thang: 7, doi_tuong: ['TYT'], han_che: 'Thời gian chờ còn dài.' })
  // Đoàn, Tổ: mỗi Đoàn, Tổ có thành viên, đảng viên, cấp ủy viên và đối tượng riêng; tổng cấp ủy viên lưu ở dv_cap_uy.
  const mt2 = await luu({ nam: NAM, chu_the: 'mat_tran', loai: 'giam_sat', linh_vuc: 'dan_chu_co_so', noi_dung: 'Thực hiện quy chế dân chủ ở cơ sở', tu_thang: 8, den_thang: 8,
    doi_tuong: ['UBND', 'TYT'], so_dang_vien: 9, doan: [{ tv: 7, dv: 5, cu: 3, cd: 'Bí thư chi bộ', dt: ['UBND'] }, { tv: 4, dv: 4, cu: 2, dt: ['TYT'] }] })
  let c2 = (await xem()).cuoc.find(c => c.id === mt2.id)
  assert.equal(c2.doan.length, 2)
  assert.equal(c2.doan[0].tv, 7)
  assert.deepEqual(c2.doan[1].dt, ['TYT'])
  assert.equal(c2.dv_cap_uy, 5)
  assert.match(await loi(() => luu({ nam: NAM, chu_the: 'mat_tran', loai: 'giam_sat', linh_vuc: 'dan_chu_co_so', noi_dung: 'Kiểm tra số liệu không hợp lệ', tu_thang: 8, den_thang: 8,
    doi_tuong: ['UBND'], doan: [{ tv: 3, dv: 1, cu: 2, dt: ['UBND'] }] })), /cấp ủy viên không được lớn hơn/)
  assert.match(await loi(() => luu({ nam: NAM, chu_the: 'mat_tran', loai: 'giam_sat', linh_vuc: 'dan_chu_co_so', noi_dung: 'Kiểm tra số liệu không hợp lệ', tu_thang: 8, den_thang: 8,
    doi_tuong: ['UBND'], doan: [{ tv: 0, dt: ['UBND'] }] })), /số thành viên/)
  assert.match(await loi(() => luu({ nam: NAM, chu_the: 'mat_tran', loai: 'giam_sat', linh_vuc: 'dan_chu_co_so', noi_dung: 'Kiểm tra số liệu không hợp lệ', tu_thang: 8, den_thang: 8,
    doi_tuong: ['UBND'], doan: [{ tv: 5, dt: ['TYT'] }] })), /không thuộc danh sách đối tượng/)
  await one('select public.tdn_xoa($1)', [{ id: mt2.id }])
  // Khối ngoài Đảng ghi tên đối tượng tự do; không tự ghi được kết quả đối chiếu; gửi Ủy ban Kiểm tra thẩm định.
  const tu = await luu({ nam: NAM, chu_the: 'mat_tran', loai: 'giam_sat', linh_vuc: 'dan_chu_co_so', noi_dung: 'Giám sát thực hiện quy chế dân chủ ở cơ sở', tu_thang: 9, den_thang: 9,
    doi_tuong: [], gui: true, doan: [{ tv: 7, dv: 2, cu: 1, ten: [{ t: 'Ủy ban nhân dân phường', ma: 'UBND' }, { t: 'Bộ phận một cửa' }] }, { tv: 3, ten: [{ t: 'Hội người cao tuổi khu phố 5' }] }] })
  let ct = (await xem()).cuoc.find(c => c.id === tu.id)
  assert.equal(ct.ubkt_tham_dinh, 'cho')
  assert.equal(ct.doan[0].ten[0].ma, null)
  assert.deepEqual(ct.doi_tuong_cq, [])
  assert.match(await loi(() => luu({ nam: NAM, chu_the: 'mat_tran', loai: 'giam_sat', linh_vuc: 'dan_chu_co_so', noi_dung: 'Không có đối tượng nào cả', tu_thang: 9, den_thang: 9,
    doi_tuong: [], doan: [{ tv: 7, ten: [{ t: '  ' }] }] })), /ghi tên ít nhất một đối tượng/)
  assert.match(await loi(() => one('select public.tdn_ubkt_tham_dinh($1)', [{ id: tu.id, ket_qua: 'dat', doi_chieu: [['UBND', 'TT_HCC'], ['']] }])), /permission|privilege/)
  await as('ubkt')
  assert.equal((await xem()).quyen.ubkt_tham_dinh, true)
  assert.match(await loi(() => one('select public.tdn_ubkt_tham_dinh($1)', [{ id: tu.id, ket_qua: 'dat', doi_chieu: [['UBND', null], ['']] }])), /Còn 1 đối tượng chưa đối chiếu/)
  assert.match(await loi(() => one('select public.tdn_ubkt_tham_dinh($1)', [{ id: tu.id, ket_qua: 'tra' }])), /lý do/)
  assert.equal((await one('select public.tdn_ubkt_tham_dinh($1)', [{ id: tu.id, ket_qua: 'dat', doi_chieu: [['UBND', 'TT_HCC'], ['']] }])).ubkt_tham_dinh, 'dat')
  ct = (await xem()).cuoc.find(c => c.id === tu.id)
  assert.deepEqual([...ct.doi_tuong_cq].sort(), ['TT_HCC', 'UBND'])
  assert.equal(ct.doan[1].ten[0].ma, '')
  // Ủy ban Kiểm tra nhập thay Hội đồng nhân dân, ghi luôn kết quả đối chiếu.
  const hd = await luu({ nam: NAM, chu_the: 'thuong_truc_hdnd', loai: 'giam_sat', linh_vuc: 'hanh_chinh_cong', noi_dung: 'Giám sát giải quyết thủ tục hành chính', tu_thang: 10, den_thang: 10,
    doi_tuong: [], doan: [{ tv: 5, ten: [{ t: 'Trạm Y tế phường', ma: 'TYT' }] }] })
  assert.deepEqual((await xem()).cuoc.find(c => c.id === hd.id).doi_tuong_cq, ['TYT'])
  await one('select public.tdn_xoa($1)', [{ id: hd.id }])
  await one('select public.tdn_xoa($1)', [{ id: tu.id }])
  await as('mttq')
  // Mặt trận thẩm định đạt kết quả của đoàn thể thì chuyển Ủy ban Kiểm tra thẩm định.
  const dt2 = await luu({ nam: NAM, chu_the: 'hoi_phu_nu', loai: 'giam_sat', linh_vuc: 'van_hoa_xa_hoi', noi_dung: 'Giám sát chính sách đối với hội viên khó khăn', tu_thang: 9, den_thang: 9,
    doi_tuong: [], gui: true, doan: [{ tv: 4, ten: [{ t: 'Phòng Văn hóa - Khoa học' }] }] })
  assert.equal((await xem()).cuoc.find(c => c.id === dt2.id).ubkt_tham_dinh, null)
  await one('select public.tdn_tham_dinh($1)', [{ id: dt2.id, ket_qua: 'dat' }])
  assert.equal((await xem()).cuoc.find(c => c.id === dt2.id).ubkt_tham_dinh, 'cho')
  await one('select public.tdn_xoa($1)', [{ id: dt2.id }])
  d = await xem()
  assert.equal(d.quyen.tham_dinh, true)
  assert.equal(d.cuoc.find(c => c.id === dtn.id).tham_dinh, 'cho')
  assert.match(await loi(() => one('select public.tdn_tham_dinh($1)', [{ id: dtn.id, ket_qua: 'tra' }])), /lý do/)
  assert.equal((await one('select public.tdn_tham_dinh($1)', [{ id: dtn.id, ket_qua: 'tra', y_kien: 'Hạn chế chưa có số liệu minh chứng.' }])).tham_dinh, 'tra')
  // Sửa lại sau khi bị trả lại thì về chờ thẩm định.
  await luu({ id: dtn.id, nam: NAM, chu_the: 'doan_thanh_nien', loai: 'giam_sat', linh_vuc: 'hanh_chinh_cong', noi_dung: 'Giải quyết thủ tục hành chính cho người dân', tu_thang: 7, den_thang: 7, doi_tuong: ['TYT'], han_che: 'Thời gian chờ khám bình quân 45 phút.' })
  assert.equal((await xem()).cuoc.find(c => c.id === dtn.id).tham_dinh, 'cho')
  assert.equal(await one('select public.tdn_tham_dinh($1)', [{ id: mt.id, ket_qua: 'dat' }]).catch(e => 'loi'), 'loi')

  // Hội đồng nhân dân: chỉ ba chủ thể của mình, không thẩm định.
  await as('hdnd')
  d = await xem()
  assert.deepEqual(d.quyen.nhap, ['thuong_truc_hdnd', 'ban_kinh_te_ngan_sach', 'ban_van_hoa_xa_hoi'])
  assert.equal(d.quyen.tham_dinh, false)
  assert.equal(d.cuoc.length, 0)
  assert.match(await loi(() => one('select public.tdn_tham_dinh($1)', [{ id: dtn.id, ket_qua: 'dat' }])), /permission|privilege/i)

  // Trạm Y tế (đơn vị chính quyền): chỉ xem các cuộc giám sát mình là đối tượng, không nhập.
  await as('tyt')
  d = await xem()
  assert.deepEqual(d.quyen.nhap, [])
  assert.deepEqual(d.cuoc.map(c => c.id), [dtn.id])
  assert.equal(d.cuoc[0].sua, false)
  assert.match(await loi(() => luu({ nam: NAM, chu_the: 'mat_tran', loai: 'giam_sat', linh_vuc: 'dan_chu_co_so', noi_dung: 'Không được nhập', tu_thang: 1, den_thang: 1, doi_tuong: ['TYT'] })), /permission|privilege/i)
  await as('ubnd')
  assert.deepEqual((await xem()).cuoc.map(c => c.id), [mt.id])

  // Ủy ban Kiểm tra theo dõi tổng thể: thấy mọi cuộc nhập theo phiếu, nhưng chỉ sửa cuộc của mình.
  await as('ubkt')
  d = await xem()
  const phieu = d.cuoc.filter(c => c.nguon === 'phieu')
  assert.equal(phieu.length, 5)
  // Ủy ban Kiểm tra sửa được cuộc của mình và cuộc của Mặt trận, đoàn thể, Hội đồng nhân dân (nhập thay); không sửa cuộc của cơ quan tham mưu.
  assert.ok(phieu.find(c => c.id === ub.id).sua)
  assert.deepEqual(phieu.filter(c => c.sua && ['van_phong_dang_uy', 'ban_xay_dung_dang', 'ban_thuong_vu'].includes(c.chu_the)), [])
  assert.ok(phieu.filter(c => ['mat_tran', 'doan_thanh_nien'].includes(c.chu_the)).every(c => c.sua))

  // Tài khoản chưa duyệt, khách: không xem được; không gọi được hàm nội bộ.
  await db.exec(`reset role; update public.user_profiles set approval_status='pending'; set role authenticated`)
  assert.match(await loi(xem), /permission|privilege/i)
  await db.exec(`reset role; update public.user_profiles set approval_status='approved'; set role anon`)
  assert.match(await loi(xem), /permission|denied/i)
  await db.exec(`reset role; set role authenticated`)
  assert.match(await loi(() => one('select private.tdn_chu_nhap()')), /permission|denied/i)
  await db.exec('reset role')

  // Xóa có lưu lịch sử.
  await as('ubkt')
  await one('select public.tdn_xoa($1)', [{ id: ub.id }])
  await db.exec('reset role')
  assert.equal(await one(`select count(*)::int from private.tdn_lich_su where cuoc_id = $1`, [ub.id]), 2)
  // Tài khoản đoàn thể tự nhập cuộc của mình, chờ Mặt trận thẩm định; không nhập được cuộc của chủ thể khác.
  for (const [k, chu] of [['dtn', 'doan_thanh_nien'], ['hpn', 'hoi_phu_nu'], ['ccb', 'hoi_cuu_chien_binh']]) {
    await as(k)
    const q = (await xem()).quyen
    assert.deepEqual(q.nhap, [chu])
    assert.equal(q.tham_dinh, false)
    assert.match(await loi(() => luu({ nam: NAM, chu_the: 'mat_tran', loai: 'giam_sat', linh_vuc: 'dan_chu_co_so', noi_dung: 'Không được nhập thay Mặt trận', tu_thang: 5, den_thang: 5, doi_tuong: ['UBND'] })), /không được nhập/)
    const c = await luu({ nam: NAM, chu_the: chu, loai: 'giam_sat', linh_vuc: 'van_hoa_xa_hoi', noi_dung: 'Giám sát do đoàn thể tự nhập', tu_thang: 5, den_thang: 5, doi_tuong: ['UBND'] })
    const dong = (await xem()).cuoc.find(x => x.id === c.id)
    assert.equal(dong.tham_dinh, 'cho')
    assert.equal(dong.sua, true)
    await as('mttq')
    assert.equal((await xem()).cuoc.find(x => x.id === c.id).tham_dinh, 'cho')
  }
  await db.exec('reset role')
  assert.equal(await one(`select private.normalize_unit_name('Ban Quản lý dự án đầu tư xây dựng phường')`), 'Ban Quản lý dự án')
  assert.equal(await one(`select private.normalize_unit_name('Hội Liên hiệp Phụ nữ phường')`), 'Hội Liên hiệp Phụ nữ')
  assert.equal(await one(`select don_vi from private.tdn_co_quan where ma = 'BQLDA'`), 'Ban Quản lý dự án')
  assert.ok((await one(`select private.ubnd_don_vi_truc_thuoc()`)).includes('Ban Quản lý dự án'))
  console.log('theo-doi-nhieu-nam: đạt')
}

/* Dữ liệu mẫu cho kiểm thử giao diện: các năm trước, chương trình năm sau của nhiều chủ thể */
async function seedBridge() {
  const [a, b, c, d] = (await query(`select id from public.tdk_units where hieu_luc and cap_tren is null and bieu in ('A','B') order by stt limit 4`)).map(r => r.id)
  const rows = [
    ['ubkt', { nam: NAM - 2, chu_the: 'uy_ban_kiem_tra', loai: 'kiem_tra', linh_vuc: 'tai_chinh_dang', noi_dung: 'Thu, chi, quản lý tài chính đảng', tu_thang: 5, den_thang: 5, doi_tuong: [a, b], uu_diem: 'Thu, nộp đảng phí đầy đủ.', han_che: 'Sổ sách chưa ghi kịp thời.' }],
    ['admin', { nam: NAM - 1, chu_the: 'ban_thuong_vu', loai: 'kiem_tra', linh_vuc: 'xay_dung_dang', noi_dung: 'Thực hiện nhiệm vụ kiểm tra, giám sát của tổ chức cơ sở đảng', tu_thang: 5, den_thang: 6, doi_tuong: [b, c] }],
    ['ubkt', { nam: NAM - 1, chu_the: 'uy_ban_kiem_tra', loai: 'giam_sat', linh_vuc: 'xay_dung_dang', noi_dung: 'Chỉ thị số 50-CT/TW ngày 23/7/2025 của Ban Bí thư về tiếp tục đổi mới và nâng cao chất lượng sinh hoạt chi bộ trong giai đoạn mới', loai_vb: 'Chỉ thị', so_vb: '50-CT/TW', ngay_vb: '2025-07-23', co_quan_vb: 'Ban Bí thư', trich_yeu: 'về tiếp tục đổi mới và nâng cao chất lượng sinh hoạt chi bộ trong giai đoạn mới', tu_thang: 9, den_thang: 9, doi_tuong: [a, d] }],
    ['vpdu', { nam: NAM, chu_the: 'van_phong_dang_uy', loai: 'giam_sat', linh_vuc: 'tai_san_thu_nhap', noi_dung: 'Kê khai, công khai tài sản, thu nhập', tu_thang: 3, den_thang: 3, doi_tuong: [c] }],
    ['ubkt', { nam: NAM, chu_the: 'uy_ban_kiem_tra', loai: 'kiem_tra', linh_vuc: 'xay_dung_dang', noi_dung: 'Thực hiện nhiệm vụ kiểm tra, giám sát của tổ chức cơ sở đảng', tu_thang: 4, den_thang: 5, doi_tuong: [d] }],
    ['mttq', { nam: NAM - 1, chu_the: 'mat_tran', loai: 'giam_sat', linh_vuc: 'dan_chu_co_so', noi_dung: 'Tiếp công dân, giải quyết khiếu nại, tố cáo', tu_thang: 8, den_thang: 8, doi_tuong: ['UBND'], uu_diem: 'Niêm yết công khai đầy đủ.' }],
    ['mttq', { nam: NAM, chu_the: 'doan_thanh_nien', loai: 'giam_sat', linh_vuc: 'hanh_chinh_cong', noi_dung: 'Giải quyết thủ tục hành chính cho người dân', tu_thang: 6, den_thang: 6, doi_tuong: ['TT_HCC'], han_che: 'Chưa tổ chức đối thoại với thanh niên.' }],
    ['hdnd', { nam: NAM, chu_the: 'ban_kinh_te_ngan_sach', loai: 'giam_sat', linh_vuc: 'hanh_chinh_cong', noi_dung: 'Giải quyết thủ tục hành chính về đất đai', tu_thang: 10, den_thang: 10, doi_tuong: ['TT_HCC', 'P_KTHT'] }],
    ['mttq', { nam: NAM, chu_the: 'mat_tran', loai: 'giam_sat', linh_vuc: 'dan_chu_co_so', noi_dung: 'Giám sát việc thực hiện quy chế dân chủ ở cơ sở', tu_thang: 4, den_thang: 5, doi_tuong: [], gui: true,
      doan: [{ tv: 7, dv: 2, cu: 1, cd: 'Bí thư chi bộ', ten: [{ t: 'Ủy ban nhân dân phường' }, { t: 'Bộ phận một cửa' }] }, { tv: 3, ten: [{ t: 'Hội người cao tuổi khu phố 5' }] }], uu_diem: 'Công khai đầy đủ thủ tục hành chính.' }],
    ['bxdd', { nam: NAM + 1, chu_the: 'ban_xay_dung_dang', loai: 'giam_sat', linh_vuc: 'xay_dung_dang', noi_dung: 'Chỉ thị số 50-CT/TW ngày 23/7/2025 của Ban Bí thư về tiếp tục đổi mới và nâng cao chất lượng sinh hoạt chi bộ trong giai đoạn mới', tu_thang: 7, den_thang: 7, doi_tuong: [a] }]]
  for (const [k, p] of rows) { await as(k); await luu(p) }
  await db.exec('reset role')
}

await setup()
if (process.argv.includes('--bridge')) {
  // Cầu nối cho kiểm thử giao diện: mỗi dòng vào là {name, p, role}, trả {data} hoặc {error}.
  await seedBridge()
  const CANON = { 'Ủy ban MTTQ phường': 'MTTQ', 'Hội đồng nhân dân phường': 'HĐND', 'UBND phường': 'UBND Phường', 'Văn phòng Đảng ủy': 'VPĐU' }
  process.stdout.write('ready\n')
  const rl = createInterface({ input: process.stdin })
  for await (const line of rl) {
    const { name, p, role, unit } = JSON.parse(line)
    try {
      await db.exec('reset role')
      await db.query('update public.user_profiles set role=$1, unit_name=$2', [role, unit ? (CANON[unit] || unit) : null])
      await db.exec('set role authenticated')
      const r = await one(`select public.${name}($1)`, [p || {}]); await db.exec('reset role'); process.stdout.write(JSON.stringify({ data: r }) + '\n') }
    catch (e) { await db.exec('reset role').catch(() => {}); process.stdout.write(JSON.stringify({ error: { message: String(e.message) } }) + '\n') }
  }
} else await tests()
