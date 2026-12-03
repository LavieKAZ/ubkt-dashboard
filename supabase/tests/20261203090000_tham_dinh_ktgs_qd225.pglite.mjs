// Kiểm thử migration trên PostgreSQL cục bộ trong bộ nhớ. Không dùng URL Supabase.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'

const require = createRequire(process.env.KTGS_TEST_PACKAGE ?? import.meta.url)
const { PGlite } = require('@electric-sql/pglite')
const { pgcrypto } = require('@electric-sql/pglite/contrib/pgcrypto')
const db = new PGlite({ extensions: { pgcrypto } })
const migration = new URL('../migrations/20261203090000_tham_dinh_ktgs_qd225.sql', import.meta.url)
const partyCounts = { tong_dv: 0, dv_chinh_thuc: 0, dv_du_bi: 0, dv_mien_sh: 0,
  so_cap_uy_vien: 0, so_to_cao: 0, so_ky_luat: 0 }
const civilCounts = { so_kien_nghi: 0, so_kn_da_th: 0, so_tt_to_chuc_dang: 0 }
const inspection = { loai_hd: 'kiem_tra', hinh_thuc: 'chap_hanh', noi_dung_ma: 'CB01', doi_tuong_loai: 'dang_vien',
  so_dv: 0, so_cap_uy_vien: 0, so_to_chuc: 0, kq_tot: 0, kq_han_che: 0, kq_vi_pham: 0 }

try {
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
    create table public.user_profiles(id uuid primary key, role text, approval_status text, is_active boolean);
    create table public.ubkt_base_orgs(id text primary key);
  `)
  await db.exec(await readFile(migration, 'utf8'))
  const { rows: [period] } = await db.query('select id, tu_ngay::text from public.tdk_periods where mo limit 1')
  assert(period)
  async function submit(unit, report, activities = []) {
    await db.exec('set role anon')
    try {
      const { rows: [row] } = await db.query('select public.tdk_nop_cong_khai($1::jsonb) as result', [JSON.stringify({
        period_id: period.id, unit_id: unit, nguoi_nop: { ho_ten: 'Người kiểm thử', chuc_vu: 'Bí thư' },
        bao_cao: report, cuoc: activities,
      })])
      assert.equal(row.result, 'ok')
    } finally {
      await db.exec('reset role')
    }
  }
  async function findings(unit) {
    const { rows } = await db.query(`
      select distinct f.rule_ma from public.tdk_findings f join public.tdk_reports r on r.id=f.report_id
      where r.unit_id=$1 order by f.rule_ma`, [unit])
    return rows.map(row => row.rule_ma)
  }

  const a = { ...inspection, chu_the: 'cap_uy' }
  await assert.rejects(submit('CB014', { ...partyCounts, tong_dv: null }), /Chưa nhập đủ số liệu/)
  await assert.rejects(submit('CB014', { ...partyCounts, tong_dv: -1 }), /Số liệu không được âm/)
  await assert.rejects(submit('CB014', partyCounts, [{ ...a, so_dv: null }]), /Chưa nhập đủ số liệu/)
  await assert.rejects(submit('CB014', partyCounts, [{ ...a, kq_vi_pham: 1 }]), /Chưa nhập đủ số liệu/)
  await assert.rejects(submit('CB014', partyCounts, [{ ...a, so_dv: -1 }]), /Số liệu không được âm/)
  await submit('CB014', partyCounts, [a])
  assert(!(await findings('CB014')).includes('R00'), 'Ngày và văn bản trống không sinh R00')
  await submit('CB015', partyCounts, [{ ...a, kq_vi_pham: 1, so_xem_xet_kl: 0 }])

  assert((await findings('CB014')).includes('R01'), 'Danh sách trống phải sinh R01')
  await assert.rejects(submit('CB016', { ...partyCounts, van_ban_kh: [{ loai: 'sai' }] }), /Loại văn bản không hợp lệ/)
  await assert.rejects(submit('CB016', { ...partyCounts, van_ban_kh: [{ loai: 'ke_hoach', ngay: '2026-02-30' }] }), /Ngày ban hành văn bản không hợp lệ/)
  await assert.rejects(submit('CB016', { ...partyCounts, van_ban_kh: Array(21).fill({}) }), /vượt quá 20 dòng/)
  await submit('CB016', { ...partyCounts, nguoi_lap: 'Giá trị cũ', van_ban_kh: [
    { loai: 'chuong_trinh', so: 'X'.repeat(101), ngay: period.tu_ngay, trich_yeu: 'Y'.repeat(501) },
    { ngay: period.tu_ngay }, {},
  ] })
  const { rows: [plan] } = await db.query("select van_ban_kh, nguoi_lap from public.tdk_reports where unit_id='CB016'")
  assert.equal(plan.van_ban_kh.length, 2)
  assert.equal(plan.van_ban_kh[0].so.length, 100)
  assert.equal(plan.van_ban_kh[0].trich_yeu.length, 500)
  assert.equal(plan.van_ban_kh[1].loai, 'ke_hoach')
  assert.equal(plan.nguoi_lap, 'Bí thư')
  assert(!(await findings('CB016')).includes('R01'), 'Có Số thì đạt R01')

  const c = { ...inspection, chu_the: 'tham_muu', hinh_thuc: 'theo_chuc_nang', noi_dung_ma: 'TM01' }
  await submit('TM-BXD', { van_ban_kh: [{ loai: 'chuong_trinh', trich_yeu: 'Chương trình thử' }] }, [
    { ...c, qd_so: 'Ẩn khi thiếu vai trò' },
    { ...c, vai_tro: 'chu_tri', qd_ten: 'Quyết định thử', qd_so: '01-QĐ', qd_ngay_ky: period.tu_ngay, tb_ten: 'Thông báo thử' },
    { ...c, vai_tro: 'tham_gia', qd_so: 'Ẩn khi tham gia' },
  ])
  assert((await findings('TM-BXD')).includes('R00'), 'Thiếu Vai trò sinh R00')
  const { rows: fields } = await db.query(`
    select a.qd_ten, a.qd_so, a.qd_ngay_ky::text, a.tb_ten
    from public.tdk_reports r join public.tdk_activities a on a.report_id=r.id where r.unit_id='TM-BXD' order by a.stt`)
  assert.equal(fields[0].qd_so, null)
  assert.deepEqual(fields[1], { qd_ten: 'Quyết định thử', qd_so: '01-QĐ',
    qd_ngay_ky: period.tu_ngay, tb_ten: 'Thông báo thử' })
  assert.equal(fields[2].qd_so, null)

  const civil = { ...civilCounts, loai_hd: 'giam_sat', so_dau_hieu: 2, so_chuyen_kt: 0 }
  await assert.rejects(submit('HDND', {}, [{ ...civil, chu_the: 'hdnd', chu_the_cu_the: 'Ban Pháp chế' }]), /Chủ thể giám sát của HĐND không hợp lệ/)
  await assert.rejects(submit('HDND', {}, [{ ...civil, chu_the: 'hdnd', chu_the_cu_the: 'Thường trực HĐND', so_kn_da_th: null }]), /Chưa nhập đủ số liệu/)
  await db.query("update public.tdk_periods set han_nop=current_date-1, han_nop_luc=now()-interval '1 hour' where id=$1", [period.id])
  await submit('HDND', {}, [
    { ...civil, chu_the: 'hdnd', chu_the_cu_the: 'Thường trực HĐND' },
    { ...civil, chu_the: 'hdnd', chu_the_cu_the: 'Ban Kinh tế - Ngân sách', tu_ngay: '2100-01-01' },
    { ...civil, chu_the: 'hdnd', chu_the_cu_the: 'Ban Văn hóa - Xã hội' },
  ])
  await submit('MTTQ', {}, [{ ...civil, chu_the: 'mttq', tu_ngay: '2100-01-01' }])
  assert.deepEqual(await findings('HDND'), ['R15', 'R16'])
  assert.deepEqual(await findings('MTTQ'), ['R15', 'R16'])
  console.log('Phiếu 12–13: kiểm thử số liệu, R00/R15/R16, HĐND, danh sách văn bản và R01 đều đạt.')
} finally {
  await db.close()
}
