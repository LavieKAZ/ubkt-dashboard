// CHE DO DEMO: thay Supabase bang du lieu trong trinh duyet de xem thu giao dien.
// Bo quy tac o day la ban sao JS cua ham SQL tdk_tham_dinh, chi dung cho demo.
// Khi sua quy tac that, sua supabase/02_tham_dinh.sql; ban nay chi can gan dung.
import data from './demoData.json'
import { khoiTaoThang, rpcThang } from './demoThang'
import { CHU_THE_D, invalidNumber, requiredActivityNumbers, requiredReportNumbers, commonActivityNumbers, civicNumbers, inspectionNumbers, supervisionNumbers, ubktNumbers, UBKT_INSPECTION_TARGET, DOI_TUONG_GIAM_SAT_UBKT } from './numbers'

type Row = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
const db: Record<string, Row[]> = {
  tdk_units: data.tdk_units.map(u => ({ ...u, hieu_luc: !(u.id === 'TT011' || u.id === 'CB008' || u.cap_tren === 'TT011') })),
  tdk_periods: data.tdk_periods as Row[],
  tdk_catalog: data.tdk_catalog as Row[],
  tdk_rules: data.tdk_rules as Row[],
  tdk_profiles: [], tdk_reports: [], tdk_activities: [], tdk_findings: [], tdk_submissions: [],
}
khoiTaoThang(db)
let fid = 1
const uuid = () => crypto.randomUUID()
const now = () => new Date().toISOString()

// Chỉ UBKT đăng nhập trong demo.
db.tdk_profiles.push({ user_id: 'u-UBKT', unit_id: 'UBKT', role: 'ubkt', _tk: 'ubkt' })
for (const unit of db.tdk_units) delete unit.tai_khoan
let session: Row | null = null
const listeners: ((e: string, s: Row | null) => void)[] = []
const myProfile = () => db.tdk_profiles.find(p => p.user_id === session?.user.id)

// ---- bo quy tac (ban sao) ----
function thamDinh(reportId: string) {
  const r = db.tdk_reports.find(x => x.id === reportId)!
  const u = db.tdk_units.find(x => x.id === r.unit_id)!
  const per = db.tdk_periods.find(x => x.id === r.period_id)!
  const cat = Object.fromEntries(db.tdk_catalog.map(c => [c.ma, c]))
  const rules = Object.fromEntries(db.tdk_rules.map(x => [x.ma, x]))
  db.tdk_findings = db.tdk_findings.filter(f => f.report_id !== reportId)
  const add = (rule_ma: string, muc: string, noi_dung: string, activity_id: string | null = null) => {
    if (rules[rule_ma] && !rules[rule_ma].bat) return
    db.tdk_findings.push({ id: fid++, report_id: reportId, activity_id, rule_ma, muc, noi_dung, created_at: now() })
  }
  const acts = db.tdk_activities.filter(a => a.report_id === reportId).sort((a, b) => (a.stt ?? 0) - (b.stt ?? 0))
  const laNam = per.loai === 'nam'
  if (['A', 'B', 'C'].includes(u.bieu) && !r.van_ban_kh?.some((row: Row) => row.so?.trim())) add('R01', 'loi', 'Chưa ghi số văn bản chương trình, kế hoạch kiểm tra, giám sát năm.')
  if (laNam && ['A', 'B'].includes(u.bieu)) {
    if (!acts.some(a => a.chu_the === 'cap_uy' && a.loai_hd === 'kiem_tra' && a.hinh_thuc === 'chap_hanh'))
      add('R02', 'canh_bao', 'Trong năm không có cuộc kiểm tra chấp hành, chuyên đề nào. Cần bổ sung vào kế hoạch.')
    if (!acts.some(a => a.chu_the === 'cap_uy' && a.loai_hd === 'giam_sat' && a.hinh_thuc === 'chuyen_de'))
      add('R03', 'canh_bao', 'Trong năm không có cuộc giám sát chuyên đề nào; giám sát thường xuyên không được tính thay. Cần bổ sung vào kế hoạch.')
  }
  if (laNam && u.bieu === 'B') {
    const tc = acts.filter(a => a.chu_the === 'cap_uy' && a.doi_tuong_loai === 'to_chuc_dang')
    if (!tc.some(a => a.loai_hd === 'kiem_tra') || !tc.some(a => a.loai_hd === 'giam_sat'))
      add('R11', 'canh_bao', 'Đảng ủy chưa kiểm tra hoặc chưa giám sát tổ chức đảng cấp dưới nào trong năm.')
  }
  const endOfDay = per.han_nop ? Date.parse(per.han_nop.slice(0, 10) + 'T00:00:00+07:00') + 86_400_000 : null
  const deadline = per.han_nop_luc ? Date.parse(per.han_nop_luc) : endOfDay
  if (deadline !== null && r.ngay_nop && Date.parse(r.ngay_nop) > deadline) add('R16', 'canh_bao', 'Báo cáo nộp sau hạn.')
  for (const a of acts) {
    if ((a.den_ngay && a.tu_ngay && a.den_ngay < a.tu_ngay) || (a.tu_ngay && a.tu_ngay > per.den_ngay) || (a.den_ngay && a.den_ngay < per.tu_ngay))
      add('R15', 'loi', 'Thời gian của cuộc không hợp lệ hoặc nằm ngoài kỳ báo cáo.', a.id)
    if (['D','E'].includes(u.bieu) || ['hdnd','mttq'].includes(a.chu_the)) continue
    const c = a.noi_dung_ma ? cat[a.noi_dung_ma] : null
    const dang = ['cap_uy', 'ubkt', 'tham_muu'].includes(a.chu_the)
    if (dang && (!a.noi_dung_ma || !a.doi_tuong_loai || !a.hinh_thuc || (a.chu_the === 'tham_muu' && !['chu_tri','tham_gia'].includes(a.vai_tro)))) add('R00', 'loi', 'Cuộc chưa chọn đủ hình thức, nội dung, đối tượng hoặc vai trò (nếu áp dụng).', a.id)
    if (a.loai_hd === 'giam_sat' && dang && (a.kq_vi_pham > 0 || a.so_xem_xet_kl > 0))
      add('R04', 'loi', 'Cuộc ghi là giám sát nhưng có kết luận vi phạm hoặc xem xét kỷ luật. Giám sát phát hiện dấu hiệu vi phạm thì phải chuyển kiểm tra.', a.id)
    if (u.bieu === 'A' && a.chu_the === 'cap_uy' && a.doi_tuong_loai === 'to_chuc_dang')
      add('R05', 'loi', 'Chi bộ chọn đối tượng là tổ chức đảng. Chi bộ chỉ kiểm tra, giám sát đảng viên trong chi bộ.', a.id)
    if (dang && a.doi_tuong_loai === 'ngoai_dang') add('R06', 'loi', 'Đối tượng không phải tổ chức đảng, đảng viên.', a.id)
    if (['A', 'B'].includes(u.bieu) && r.tong_dv != null && a.so_dv > r.tong_dv)
      add('R07', 'loi', `Số đảng viên được kiểm tra, giám sát (${a.so_dv}) lớn hơn tổng số đảng viên (${r.tong_dv}).`, a.id)
    if (dang && a.kq_tot + a.kq_han_che + a.kq_vi_pham > a.so_dv + a.so_to_chuc) add('R07', 'loi', 'Tổng kết quả (tốt, hạn chế, vi phạm) lớn hơn số đối tượng.', a.id)
    if (u.bieu === 'A' && a.chu_the === 'cap_uy' && a.hinh_thuc === 'dau_hieu' && c?.cap_tren_giao)
      add('R08', 'loi', 'Chi bộ kiểm tra khi có dấu hiệu vi phạm về nhiệm vụ cấp trên giao: không thuộc thẩm quyền chi bộ.', a.id)
    if (((u.bieu === 'A' && a.chu_the === 'cap_uy') || a.chu_the === 'tham_muu') && (c?.thuoc_ubkt || ['nhiem_vu_ktgs', 'tai_chinh', 'kiem_soat_ts'].includes(a.hinh_thuc)))
      add('R09', 'loi', 'Nội dung thuộc thẩm quyền của ủy ban kiểm tra' + (c ? ' (' + c.ten + ')' : '') + '.', a.id)
    if (a.chu_the === 'tham_muu' && c && (!c.linh_vuc || !u.linh_vuc.includes(c.linh_vuc)) && !(a.van_ban_giao ?? '').trim())
      add('R10', 'loi', 'Nội dung ngoài lĩnh vực phụ trách của cơ quan, không ghi văn bản Đảng ủy giao.', a.id)
    if (a.loai_hd === 'giam_sat' && a.so_dau_hieu > a.so_chuyen_kt)
      add('R12', 'canh_bao', `Phát hiện ${a.so_dau_hieu} trường hợp có dấu hiệu vi phạm, mới chuyển kiểm tra ${a.so_chuyen_kt}.`, a.id)
    if (a.loai_hd === 'kiem_tra' && a.kq_vi_pham > 0 && (!(a.tb_so ?? '').trim() || a.so_xem_xet_kl === 0))
      add('R13', 'canh_bao', 'Kết luận có vi phạm nhưng chưa ghi thông báo kết luận hoặc chưa xem xét kỷ luật.', a.id)
    const matchesUbktContent = c?.dung_cho.includes('ubkt') && c.loai_hd === a.loai_hd
      && (c.hinh_thuc === a.hinh_thuc || (a.loai_hd === 'giam_sat' && c.hinh_thuc === null))
    if (u.bieu === 'B' && a.chu_the === 'ubkt' && !matchesUbktContent)
      add('R18', 'loi', 'Nội dung không thuộc nhiệm vụ của ủy ban kiểm tra tại Điều 32 Điều lệ Đảng.', a.id)
    if (a.chu_the === 'ubkt' && (a.hinh_thuc === 'kiem_soat_ts' || c?.chi_ubkt_cap_tren))
      add('R17', 'loi', 'Kiểm soát tài sản, thu nhập không thuộc thẩm quyền ủy ban kiểm tra cấp dưới.', a.id)
  }
  return db.tdk_findings.filter(f => f.report_id === reportId)
}

const allowedSubjects: Record<string, string[]> = {
  A: ['cap_uy'], B: ['cap_uy', 'ubkt'], C: ['tham_muu'], D: ['hdnd'], E: ['mttq'],
}
let submissionId = 1

function submitPublic(p: Row) {
  const error = (message: string) => ({ data: null, error: { message } })
  if (!db.tdk_periods.some(x => x.id === p.period_id && x.mo)) return error('Kỳ báo cáo không mở.')
  const unit = db.tdk_units.find(x => x.id === p.unit_id && x.bieu !== 'X')
  if (!unit) return error('Không tìm thấy đơn vị.')

  const requiredCode = import.meta.env.VITE_DEMO_MA_NOP?.trim()
  if (requiredCode && p.ma_nop?.trim() !== requiredCode) return error('Mã nộp không đúng.')
  const sender = p.nguoi_nop ?? {}
  const name = (sender.ho_ten ?? '').trim()
  const role = (sender.chuc_vu ?? '').trim()
  if (name.length < 2) return error('Chưa nhập họ tên người nộp.')
  if (role.length < 2) return error('Chưa nhập chức vụ người nộp.')

  const activities: Row[] = (p.cuoc ?? []).filter((a: Row) => a.chu_the !== 'ubkt' || p.bao_cao?.co_ubkt === true)
  if (activities.length > 100) return error('Quá nhiều cuộc trong một báo cáo.')
  if (activities.some(a => !allowedSubjects[unit.bieu]?.includes(a.chu_the))) return error('Cuộc không đúng biểu của đơn vị.')
  const h = p.bao_cao ?? {}
  const inputDocuments = h.van_ban_kh ?? []
  if (!Array.isArray(inputDocuments) || inputDocuments.length > 20) return error('Danh sách văn bản không hợp lệ hoặc vượt quá 20 dòng.')
  const documents = []
  for (const row of inputDocuments) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) return error('Dòng văn bản không hợp lệ.')
    const loai = String(row.loai ?? '').trim()
    const so = String(row.so ?? '').trim().slice(0, 100) || null
    const trich_yeu = String(row.trich_yeu ?? '').trim().slice(0, 500) || null
    const ngay = row.ngay ?? null
    if (!loai && !so && !trich_yeu && ngay === null) continue
    if (loai && loai !== 'ke_hoach' && loai !== 'chuong_trinh') return error('Loại văn bản không hợp lệ.')
    if (ngay !== null) {
      const date = new Date(ngay + 'T00:00:00Z')
      if (!/^(?!0000)[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(ngay) || Number.isNaN(+date) || date.toISOString().slice(0, 10) !== ngay)
        return error('Ngày ban hành văn bản không hợp lệ.')
    }
    documents.push({ loai: loai || 'ke_hoach', so, ngay, trich_yeu })
  }
  if (activities.some(a => !['kiem_tra', 'giam_sat'].includes(a.loai_hd)
    || (['hdnd','mttq'].includes(a.chu_the) && a.loai_hd !== 'giam_sat'))) return error('Cuộc không đúng biểu của đơn vị.')
  if (activities.some(a => a.chu_the === 'hdnd' && !CHU_THE_D.includes(a.chu_the_cu_the))) {
    return error('Chủ thể giám sát của HĐND không hợp lệ.')
  }
  for (const activity of activities.filter(a => a.chu_the === 'ubkt')) {
    const inspection = activity.loai_hd === 'kiem_tra'
    const formValid = inspection ? Boolean(UBKT_INSPECTION_TARGET[activity.hinh_thuc])
      : ['chuyen_de', 'thuong_xuyen'].includes(activity.hinh_thuc)
    if (!formValid) return error('Hình thức của ủy ban kiểm tra không đúng Điều 32 Điều lệ Đảng.')
    const target = inspection ? UBKT_INSPECTION_TARGET[activity.hinh_thuc] : DOI_TUONG_GIAM_SAT_UBKT[activity.doi_tuong_mo_ta]
    if (!target || target !== activity.doi_tuong_loai) return error('Đối tượng của ủy ban kiểm tra không đúng Điều 32 Điều lệ Đảng.')
  }
  const allActivity = [...commonActivityNumbers, ...civicNumbers, ...inspectionNumbers, ...supervisionNumbers]
  if (unit.bieu === 'B' && h.co_ubkt == null) return error('Chưa nhập đủ số liệu.')
  const coUbkt = unit.bieu === 'B' && h.co_ubkt === true
  if ([...requiredReportNumbers('A'), ...(coUbkt ? ubktNumbers : [])].some(k => h[k] < 0)
    || activities.some(a => allActivity.some(k => a[k] < 0))) return error('Số liệu không được âm.')
  if (requiredReportNumbers(unit.bieu, undefined, coUbkt).some(k => invalidNumber(h[k]))
    || activities.some(a => requiredActivityNumbers({ chu_the: a.chu_the, loai_hd: a.loai_hd, kq_vi_pham: a.kq_vi_pham })
      .some(k => invalidNumber(a[k])))) return error('Chưa nhập đủ số liệu.')

  const old = db.tdk_reports.find(r => r.unit_id === unit.id && r.period_id === p.period_id)
  if (old?.trang_thai === 'dat') return error('Báo cáo đã được Ủy ban Kiểm tra xác nhận. Muốn sửa, liên hệ Ủy ban Kiểm tra.')
  if (old && db.tdk_submissions.some(s => s.report_id === old.id && new Date(s.ngay_nop).getTime() > Date.now() - 30_000)) {
    return error('Vừa nộp xong. Đợi một lát rồi nộp lại.')
  }

  const id = old?.id ?? uuid()
  const ngay_nop = now()
  const nguoi_nop = name.slice(0, 200)
  const chuc_vu = role.slice(0, 200)
  const dien_thoai = sender.dien_thoai?.slice(0, 30) ?? null
  const report = {
    id, unit_id: unit.id, period_id: p.period_id, trang_thai: 'da_nop',
    tong_dv: h.tong_dv ?? null, dv_chinh_thuc: h.dv_chinh_thuc ?? null, dv_du_bi: h.dv_du_bi ?? null,
    dv_mien_sh: h.dv_mien_sh ?? null, so_cap_uy_vien: h.so_cap_uy_vien ?? null, co_chi_uy: h.co_chi_uy ?? null,
    van_ban_kh: ['A','B','C'].includes(unit.bieu) ? documents : [], co_ubkt: coUbkt, so_to_cao: h.so_to_cao ?? 0, so_ky_luat: h.so_ky_luat ?? 0,
    ...Object.fromEntries(ubktNumbers.map(key => [key, coUbkt ? h[key] : null])),
    ky_luat_chi_tiet: h.ky_luat_chi_tiet?.slice(0, 500) ?? null, nguoi_lap: chuc_vu,
    nguoi_nop, chuc_vu_nguoi_nop: chuc_vu, dien_thoai_nguoi_nop: dien_thoai, ngay_nop, nhan_dinh: null,
    nguoi_duyet: null, ngay_duyet: null, updated_at: ngay_nop,
  }
  const rows = activities.map((a, i) => {
    const documents = ['A','B','C'].includes(unit.bieu) && (a.loai_hd === 'kiem_tra' || a.hinh_thuc === 'chuyen_de')
      && (a.chu_the !== 'tham_muu' || a.vai_tro === 'chu_tri')
    return {
      ...a, qd_ten: documents ? a.qd_ten?.slice(0, 500) ?? null : null, qd_so: documents ? a.qd_so?.slice(0, 100) ?? null : null,
      qd_ngay_ky: documents ? a.qd_ngay_ky ?? null : null, tb_ten: documents ? a.tb_ten?.slice(0, 500) ?? null : null,
      id: uuid(), report_id: id, stt: i + 1, created_at: ngay_nop,
      chu_the_cu_the: a.chu_the_cu_the?.slice(0, 200) ?? null, so_vb: a.so_vb?.slice(0, 100) ?? null,
      van_ban_giao: a.van_ban_giao?.slice(0, 200) ?? null,
      noi_dung_ma: db.tdk_catalog.some(c => c.ma === a.noi_dung_ma) ? a.noi_dung_ma : null,
      noi_dung_mo_ta: a.noi_dung_mo_ta?.slice(0, 1000) ?? null,
      doi_tuong_mo_ta: a.doi_tuong_mo_ta?.slice(0, 300) ?? null, tb_so: a.tb_so?.slice(0, 100) ?? null,
      so_dv: a.so_dv ?? 0, so_cap_uy_vien: a.so_cap_uy_vien ?? 0, so_to_chuc: a.so_to_chuc ?? 0,
      kq_tot: a.kq_tot ?? 0, kq_han_che: a.kq_han_che ?? 0, kq_vi_pham: a.kq_vi_pham ?? 0,
      so_xem_xet_kl: a.so_xem_xet_kl ?? 0, so_dau_hieu: a.so_dau_hieu ?? 0, so_chuyen_kt: a.so_chuyen_kt ?? 0,
      so_kien_nghi: a.so_kien_nghi ?? 0, so_kn_da_th: a.so_kn_da_th ?? 0, so_tt_to_chuc_dang: a.so_tt_to_chuc_dang ?? 0,
    }
  })
  if (old) Object.assign(old, report)
  else db.tdk_reports.push(report)
  db.tdk_activities = db.tdk_activities.filter(a => a.report_id !== id).concat(rows)
  db.tdk_submissions.push({ id: submissionId++, report_id: id, nguoi_nop, chuc_vu, dien_thoai, so_cuoc: rows.length, ngay_nop })
  thamDinh(id)
  return { data: 'ok', error: null }
}

function reminders(): Row[] {
  const reports = new Map(db.tdk_reports.map(r => [r.id, r]))
  const units = new Map(db.tdk_units.map(u => [u.id, u]))
  const rules = new Map(db.tdk_rules.map(r => [r.ma, r]))
  const groups = new Map<string, { period_id: string; rule: Row; units: Set<string> }>()
  for (const f of db.tdk_findings) {
    const report = reports.get(f.report_id)
    const rule = rules.get(f.rule_ma)
    if (!report || !rule) continue
    const key = JSON.stringify([report.period_id, f.rule_ma])
    const group = groups.get(key) ?? { period_id: report.period_id, rule, units: new Set<string>() }
    group.units.add(report.unit_id)
    groups.set(key, group)
  }
  return [...groups.values()].map(({ period_id, rule, units: ids }) => ({
    period_id, rule_ma: rule.ma, mo_ta: rule.mo_ta, muc: rule.muc, can_cu: rule.can_cu, so_don_vi: ids.size,
    don_vi: Array.from(new Set([...ids].map(id => units.get(id)?.ten))).sort().join('; '),
  }))
}

// ---- truy van gia lap ----
class Q implements PromiseLike<{ data: unknown; error: { message: string } | null }> {
  private filters: ((r: Row) => boolean)[] = []
  private orders: [string, boolean][] = []
  private mode: 'many' | 'single' | 'maybe' = 'many'
  private table: string
  private op: 'select' | 'insert' | 'update' | 'upsert' | 'delete'
  private payload: Row | Row[] | undefined
  constructor(table: string, op: Q['op'] = 'select', payload?: Row | Row[]) { this.table = table; this.op = op; this.payload = payload }
  select() { return this }
  eq(c: string, v: unknown) { this.filters.push(r => r[c] === v); return this }
  in(c: string, v: unknown[]) { this.filters.push(r => v.includes(r[c])); return this }
  order(c: string, o?: { ascending?: boolean }) { this.orders.push([c, o?.ascending !== false]); return this }
  single() { this.mode = 'single'; return this }
  maybeSingle() { this.mode = 'maybe'; return this }
  private run() {
    const admin = myProfile()?.role === 'ubkt'
    const publicTables = ['tdk_units', 'tdk_catalog', 'tdk_periods']
    if (!admin && (this.op !== 'select' || !publicTables.includes(this.table))) {
      return { data: null, error: { message: 'Không có quyền.' } }
    }
    const t = this.table === 'tdk_tong_hop_nhac_nho' ? reminders() : db[this.table]
    if (!t) return { data: null, error: { message: 'Không tìm thấy dữ liệu.' } }
    if (this.op === 'insert' || this.op === 'upsert') {
      const arr = (Array.isArray(this.payload) ? this.payload : [this.payload!]).map(x => ({ ...x }))
      const out: Row[] = []
      for (const x of arr) {
        const ex = x.id ? t.find(r => r.id === x.id) : null
        if (ex) { Object.assign(ex, x); out.push(ex); continue }
        const row = { id: uuid(), created_at: now(), ...x }
        if (this.table === 'tdk_reports') Object.assign(row, { trang_thai: 'nhap', updated_at: now() })
        t.push(row); out.push(row)
      }
      return this.shape(out)
    }
    let rows = t.filter(r => this.filters.every(f => f(r)))
    if (!admin && this.table === 'tdk_units') rows = rows.filter(r => r.bieu !== 'X')
    if (!admin && this.table === 'tdk_periods') rows = rows.filter(r => r.mo)
    if (this.op === 'update') { rows.forEach(r => Object.assign(r, this.payload, { updated_at: now() })); return this.shape(rows) }
    if (this.op === 'delete') { db[this.table] = t.filter(r => !rows.includes(r)); return this.shape(rows) }
    for (const [c, asc] of [...this.orders].reverse()) rows = [...rows].sort((a, b) => ((a[c] ?? '') > (b[c] ?? '') ? 1 : (a[c] ?? '') < (b[c] ?? '') ? -1 : 0) * (asc ? 1 : -1))
    return this.shape(rows.map(r => ({ ...r })))
  }
  private shape(rows: Row[]) {
    if (this.mode === 'many') return { data: rows, error: null }
    if (this.mode === 'single' && rows.length !== 1) return { data: null, error: { message: 'Không tìm thấy dữ liệu.' } }
    return { data: rows[0] ?? null, error: null }
  }
  then<A, B>(ok?: ((v: { data: unknown; error: { message: string } | null }) => A | PromiseLike<A>) | null, bad?: ((e: unknown) => B | PromiseLike<B>) | null) {
    return Promise.resolve().then(() => this.run()).then(ok, bad)
  }
}

export const demoClient = {
  from(table: string) {
    return {
      select: () => new Q(table, 'select'),
      insert: (p: Row | Row[]) => new Q(table, 'insert', p),
      upsert: (p: Row | Row[]) => new Q(table, 'upsert', p),
      update: (p: Row) => new Q(table, 'update', p),
      delete: () => new Q(table, 'delete'),
    }
  },
  async rpc(name: string, args: Row) {
    if (name.startsWith('tdk_kh_')) {
      const bridge = (window as Window & { planDemo?: (n:string, p:Row)=>Promise<{data:unknown;error:unknown}> }).planDemo
      if (bridge) return bridge(name,args.p)
      return {data:null,error:{message:'Chưa kết nối dữ liệu mẫu.'}}
    }
    const thang = rpcThang(db, myProfile()?.role === 'ubkt', session?.user.email ?? 'UBKT', name, args)
    if (thang) return thang
    if (name === 'tdk_is_ubkt') return { data: myProfile()?.role === 'ubkt', error: null }
    if (name === 'tdk_nop_cong_khai') return submitPublic(args.p ?? {})
    if (name === 'tdk_tham_dinh') {
      if (myProfile()?.role !== 'ubkt') return { data: null, error: { message: 'Không có quyền.' } }
      if (!db.tdk_reports.some(r => r.id === args.p_report)) return { data: null, error: { message: 'Không tìm thấy báo cáo.' } }
      return { data: thamDinh(args.p_report!), error: null }
    }
    return { data: null, error: { message: 'Không có hàm ' + name } }
  },
  auth: {
    async getSession() { return { data: { session } } },
    onAuthStateChange(cb: (e: string, s: Row | null) => void) { listeners.push(cb); queueMicrotask(() => { if (listeners.includes(cb)) cb('INITIAL_SESSION', session) }); return { data: { subscription: { unsubscribe: () => { const i = listeners.indexOf(cb); if (i >= 0) listeners.splice(i, 1) } } } } },
    async signInWithPassword({ email, password }: { email: string; password: string }) {
      const tk = email.split('@')[0]
      const p = db.tdk_profiles.find(x => x._tk === tk)
      if (!p || password !== 'demo') return { data: null, error: { message: 'Sai tên đăng nhập' } }
      session = { user: { id: p.user_id, email } }
      listeners.forEach(l => l('SIGNED_IN', session))
      return { data: { session }, error: null }
    },
    async signOut() { session = null; listeners.forEach(l => l('SIGNED_OUT', null)); return { error: null } },
    async getUser() { return { data: { user: session?.user ?? null } } },
  },
}

// ---- du lieu mau ----
function seed(unit_id: string, header: Row, acts: Row[], trang_thai = 'nhap', nhan_dinh: string | null = null) {
  const id = uuid()
  db.tdk_reports.push({
    id, unit_id, period_id: '2026-N', trang_thai: 'nhap', tong_dv: null, dv_chinh_thuc: null, dv_du_bi: null, dv_mien_sh: null,
    so_cap_uy_vien: null, co_chi_uy: null, van_ban_kh: (data.tdk_plan_demo as Record<string, Row[]>)[unit_id] ?? [], co_ubkt: false,
    so_to_cao: 0, so_ky_luat: 0, ky_luat_chi_tiet: null, nguoi_lap: 'Bí thư chi bộ', ngay_nop: null, nhan_dinh: null,
    nguoi_duyet: null, ngay_duyet: null, updated_at: now(), ...header,
  })
  acts.forEach((a, i) => db.tdk_activities.push({
    id: uuid(), report_id: id, qd_ten: null, qd_so: null, qd_ngay_ky: null, tb_ten: null, hinh_thuc: null, vai_tro: null, chu_the_cu_the: null, so_vb: null, ngay_vb: null, van_ban_giao: null,
    noi_dung_ma: null, noi_dung_mo_ta: null, doi_tuong_loai: 'dang_vien', doi_tuong_mo_ta: null, so_dv: 0, so_cap_uy_vien: 0,
    so_to_chuc: 0, tu_ngay: null, den_ngay: null, kq_tot: 0, kq_han_che: 0, kq_vi_pham: 0, so_xem_xet_kl: 0, tb_so: null,
    tb_ngay: null, so_dau_hieu: 0, so_chuyen_kt: 0, so_kien_nghi: 0, so_kn_da_th: 0, so_tt_to_chuc_dang: 0, created_at: now(),
    ...a, stt: i + 1,
  }))
  const r = db.tdk_reports.find(x => x.id === id)!
  if (trang_thai !== 'nhap') { r.ngay_nop = '2026-11-28T08:00:00Z' }
  thamDinh(id)
  r.trang_thai = trang_thai; r.nhan_dinh = nhan_dinh
}
const KT = { chu_the: 'cap_uy', loai_hd: 'kiem_tra' }
const GS = { chu_the: 'cap_uy', loai_hd: 'giam_sat' }
seed('CB014', { tong_dv: 42, dv_chinh_thuc: 40, dv_du_bi: 2, so_cap_uy_vien: 3, co_chi_uy: true }, [
  { ...GS, hinh_thuc: 'thuong_xuyen', noi_dung_ma: 'CB06', noi_dung_mo_ta: 'Sinh hoạt đảng, đóng đảng phí', doi_tuong_mo_ta: 'Đảng viên trong chi bộ', so_dv: 40, tu_ngay: '2026-01-15', kq_tot: 38, kq_han_che: 2 },
  { ...KT, hinh_thuc: 'dau_hieu', noi_dung_ma: 'DH06', noi_dung_mo_ta: 'Thực hiện nhiệm vụ Đảng ủy phường giao', doi_tuong_mo_ta: 'Đảng viên', so_dv: 1, tu_ngay: '2026-06-02', den_ngay: '2026-06-20', kq_han_che: 1 },
])
seed('CB015', { tong_dv: 35, so_cap_uy_vien: 3 }, [
  { ...KT, hinh_thuc: 'chap_hanh', so_vb: '03-QĐ/CB', noi_dung_ma: 'CB04', doi_tuong_mo_ta: 'Bí thư chi bộ, 01 đảng viên', so_dv: 2, so_cap_uy_vien: 1, tu_ngay: '2026-05-04', den_ngay: '2026-05-25', kq_tot: 2, tb_so: '04-TB/CB' },
  { ...GS, hinh_thuc: 'chuyen_de', so_vb: '05-KH/CB', noi_dung_ma: 'CB07', doi_tuong_mo_ta: 'Đảng viên đang công tác sinh hoạt nơi cư trú', so_dv: 4, tu_ngay: '2026-08-03', den_ngay: '2026-08-28', kq_tot: 3, kq_han_che: 1 },
], 'da_nop')
seed('CB016', { tong_dv: 28 }, [
  { ...GS, hinh_thuc: 'thuong_xuyen', noi_dung_ma: 'CB01', so_dv: 28, tu_ngay: '2026-01-05', kq_tot: 28 },
], 'da_nop')
seed('CB017', { tong_dv: 31 }, [
  { ...KT, hinh_thuc: 'chap_hanh', noi_dung_ma: 'CB02', so_dv: 3, tu_ngay: '2026-04-01', den_ngay: '2026-04-20', kq_tot: 3, tb_so: '02-TB/CB' },
  { ...GS, hinh_thuc: 'chuyen_de', noi_dung_ma: 'CB05', so_dv: 5, tu_ngay: '2026-09-01', kq_tot: 5 },
], 'dat', 'Báo cáo đầy đủ, nội dung và đối tượng đúng thẩm quyền chi bộ.')
seed('TT008', { tong_dv: 64, so_cap_uy_vien: 7, co_ubkt: true, ...Object.fromEntries(ubktNumbers.map(key => [key, 0])) }, [
  { ...KT, hinh_thuc: 'chap_hanh', noi_dung_ma: 'CU02', doi_tuong_loai: 'dang_vien', so_dv: 3, tu_ngay: '2026-03-10', den_ngay: '2026-03-30', kq_tot: 3 },
  { ...GS, hinh_thuc: 'chuyen_de', noi_dung_ma: 'CU04', doi_tuong_loai: 'dang_vien', so_dv: 2, tu_ngay: '2026-07-01', kq_tot: 2 },
  { chu_the: 'ubkt', loai_hd: 'kiem_tra', hinh_thuc: 'kiem_soat_ts', noi_dung_ma: 'UB03', so_dv: 2, tu_ngay: '2026-10-01' },
], 'da_nop')

for (const item of data.tdk_hdnd_demo) {
  seed(item.unit_id, {}, item.chu_the.map(chu_the_cu_the => ({ chu_the: 'hdnd', loai_hd: 'giam_sat', chu_the_cu_the })), 'da_nop')
}

// ---- du lieu mau bao cao thang ----
const nguoi = { ho_ten: 'Người nộp mẫu', chuc_vu: 'Bí thư' }
rpcThang(db, false, '', 'tdk_nop_thang', { p: { period_id: '2026-T12', unit_id: 'CB014', nguoi_nop: nguoi, muc: [
  { loai: 'I_K30', mo_ta: 'Chi ủy viên, 01 đảng viên', so_lieu: { so_dv: 2, dv_cuv: 1, dv_tot: 2 }, thong_tin: {} },
  { loai: 'I_KL', mo_ta: 'Đảng viên', so_lieu: { dv_kl: 1, dv_khien_trach: 1 }, thong_tin: { doi_tuong: 'dang_vien', so_luong: 1, chon: 'dv_khien_trach' } },
] } })
rpcThang(db, false, '', 'tdk_nop_thang', { p: { period_id: '2026-T12', unit_id: 'TT008', nguoi_nop: nguoi, muc: [
  { loai: 'I_GSCD', mo_ta: 'Chi bộ trực thuộc', so_lieu: { so_tc: 2, tc_tot: 2 }, thong_tin: {} },
  { loai: 'II_KDH', mo_ta: 'Đảng viên', so_lieu: { so_dv: 1, dv_vi_pham: 1, dv_phai_kl: 2 }, thong_tin: {} },
] } })
rpcThang(db, false, '', 'tdk_nop_thang', { p: { period_id: '2026-T12', unit_id: 'CB015', nguoi_nop: nguoi, muc: [] } })
rpcThang(db, true, 'ubkt', 'tdk_tk_xac_nhan', { p_id: db.tdk_tk_bao_cao.find(b => b.unit_id === 'CB014')!.id, p_dat: true })
