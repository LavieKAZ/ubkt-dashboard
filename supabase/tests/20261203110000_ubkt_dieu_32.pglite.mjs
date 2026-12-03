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

  const update = await readFile(new URL('../migrations/20261203110000_ubkt_dieu_32.sql', import.meta.url), 'utf8')
  await db.exec(update)
  await db.exec(update)
  const b = { ...partyCounts, co_ubkt: true, ubkt_xem_xet_kl: 0, ubkt_kl_quyet_dinh: 0,
    ubkt_kl_de_nghi: 0, ubkt_to_cao: 0, ubkt_khieu_nai: 0 }
  const kt = { ...inspection, chu_the: 'ubkt', hinh_thuc: 'dau_hieu', noi_dung_ma: 'UBK11', tu_ngay: period.tu_ngay }
  const gs = { ...kt, loai_hd: 'giam_sat', hinh_thuc: 'thuong_xuyen', noi_dung_ma: 'UBG31',
    doi_tuong_loai: 'to_chuc_dang', doi_tuong_mo_ta: 'Tổ chức đảng cấp dưới', so_dau_hieu: 0, so_chuyen_kt: 0 }
  await assert.rejects(submit('TT001', { ...b, co_ubkt: undefined }), /Chưa nhập đủ số liệu/)
  // Đảng bộ mới thành lập chưa có ủy ban kiểm tra: nộp được, không đòi B6, bỏ cuộc B6 còn trong nháp.
  await submit('TT005', { ...partyCounts, co_ubkt: false }, [{ ...kt, noi_dung_ma: 'CB01' }])
  const { rows: [moi] } = await db.query(`select r.co_ubkt, r.ubkt_khieu_nai,
      (select count(*)::int from public.tdk_activities a where a.report_id = r.id) as so_cuoc
    from public.tdk_reports r where r.unit_id='TT005'`)
  assert.equal(moi.co_ubkt, false)
  assert.equal(moi.ubkt_khieu_nai, null)
  assert.equal(moi.so_cuoc, 0)
  assert(!(await findings('TT005')).some(ma => ['R17', 'R18'].includes(ma)))
  await assert.rejects(submit('TT001', { ...b, ubkt_khieu_nai: undefined }), /Chưa nhập đủ số liệu/)
  await assert.rejects(submit('TT001', { ...b, ubkt_to_cao: -1 }), /Số liệu không được âm/)
  await assert.rejects(submit('TT001', b, [{ ...kt, hinh_thuc: 'chap_hanh' }]), /Hình thức của ủy ban kiểm tra không đúng Điều 32 Điều lệ Đảng/)
  await assert.rejects(submit('TT001', b, [{ ...kt, doi_tuong_loai: 'to_chuc_dang' }]), /Đối tượng của ủy ban kiểm tra/)
  await assert.rejects(submit('TT001', b, [{ ...gs, doi_tuong_loai: 'dang_vien' }]), /Đối tượng của ủy ban kiểm tra/)
  await assert.rejects(submit('TT001', b, [{ ...gs, doi_tuong_mo_ta: 'Đối tượng khác' }]), /Đối tượng của ủy ban kiểm tra/)
  await submit('TT001', b, [{ ...kt, noi_dung_ma: 'CB01' }])
  const { rows: [report] } = await db.query("select id, co_ubkt, ubkt_khieu_nai from public.tdk_reports where unit_id='TT001'")
  assert.equal(report.co_ubkt, true)
  assert.equal(report.ubkt_khieu_nai, 0)
  assert((await findings('TT001')).includes('R18'))
  await submit('TT002', b, [kt, gs])
  assert(!(await findings('TT002')).includes('R18'))
  await submit('TT003', b, [{ ...kt, hinh_thuc: 'dau_hieu_tc', doi_tuong_loai: 'to_chuc_dang' }])
  assert((await findings('TT003')).includes('R18'))
  await submit('TT004', b, [{ ...kt, noi_dung_ma: 'UB03' }])
  assert((await findings('TT004')).includes('R17'))
  const { rows: [cb] } = await db.query("select dung_cho from public.tdk_catalog where ma='CB01'")
  assert.deepEqual(cb.dung_cho, ['cb', 'cu'])
  const { rows: [rule] } = await db.query("select muc, can_cu_nguyen_van from public.tdk_rules where ma='R18'")
  assert.equal(rule.muc, 'loi')
  const task = await readFile(new URL('../../apps/bao-cao-ktgs/docs/codex/14-ubkt-dang-bo-dieu-32.md', import.meta.url), 'utf8')
  const article = task.replace(/\r\n/g, '\n').split('**Điều 32.**')[1].split('## Quy tắc')[0].trimEnd()
  assert.equal(rule.can_cu_nguyen_van, 'Điều 32.' + article)
  await db.query("update public.tdk_reports set ngay_nop = '2026-12-08 17:00:00+07' where id=$1", [report.id])
  await db.query('select tdk_private.tham_dinh($1)', [report.id])
  assert(!(await findings('TT001')).includes('R16'))
  await db.query("update public.tdk_reports set ngay_nop = ngay_nop + interval '1 second' where id=$1", [report.id])
  await db.query('select tdk_private.tham_dinh($1)', [report.id])
  assert((await findings('TT001')).includes('R16'))
  console.log('Phiếu 14: hai migration, chạy lại migration mới và các ca B6, R17, R18, R16 đều đạt.')
} finally {
  await db.close()
}
