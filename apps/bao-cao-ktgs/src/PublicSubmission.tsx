import { PlanForm } from './PlanForm'
import { tenKeHoach } from './planYear'
import { useEffect, useRef, useState } from 'react'
import { activityStage, CHU_THE_D, invalidNumber, requiredActivityNumbers, requiredReportNumbers, ubktNumbers, UBKT_INSPECTION_TARGET, DOI_TUONG_GIAM_SAT_UBKT } from './numbers'
import { hasPlanDocument, normalizeDraftReport } from './planDocuments'
import type { FormEvent } from 'react'
import ReportForm from './ReportForm'
import { emptyReport, fmtDateTime, supabase } from './lib'
import type { CatalogItem, Period, ReportDraft, ReportStage, Unit } from './lib'
import { Field, Skeleton } from './ui'
import { Icon, Identity } from './Identity'
import MucThang from './thongKe/MucThang'
import type { BanNhap } from './thongKe/mau'
import { coSoLieu, LOAI, ngayISO, quySoLieu } from './thongKe/mau'

const positions = ['Bí thư', 'Phó Bí thư', 'Chi ủy viên/Cấp ủy viên', 'Đảng viên được phân công',
  'Lãnh đạo cơ quan', 'Chuyên viên', 'Khác']
const stageLabels = {
  info: 'Thông tin', plan: 'Đảng viên, kế hoạch', inspection: 'Kiểm tra', supervision: 'Giám sát',
  commission: 'Ủy ban kiểm tra', discipline: 'Tố cáo, kỷ luật', preview: 'Xem lại, nộp',
  thang_I: 'Cấp ủy, chi bộ', thang_II: 'Ủy ban kiểm tra',
}
const banNhapKey = (unit: Unit, period: Period) => 'tdk-thang:' + unit.id + ':' + period.id
function docBanNhap(unit: Unit, period: Period): BanNhap {
  try {
    const raw = localStorage.getItem(banNhapKey(unit, period))
    if (raw) {
      const v = JSON.parse(raw) as BanNhap
      if (v.v === 1 && Array.isArray(v.muc)) return { ...v, muc: v.muc.filter(m => LOAI[m.loai]) }
    }
  } catch { /* Tiếp tục bằng nháp trong bộ nhớ. */ }
  return { muc: [], dv_phai_ke_khai: null, v: 1 }
}
const codeError = 'Mã nộp không đúng.'
const emptySender = { ho_ten: '', chuc_vu: '', dien_thoai: '' }
const draftKey = (unit: Unit, period: Period) => 'tdk-draft:' + unit.id + ':' + period.id
const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replaceAll('đ', 'd')

function readDraft(unit: Unit, period: Period): ReportDraft {
  const blank = { report: { ...emptyReport(unit.id, period.id), co_ubkt: unit.bieu === 'B' ? null : false }, activities: [] }
  try {
    const stored = localStorage.getItem(draftKey(unit, period))
    if (stored) {
      const parsed = JSON.parse(stored) as ReportDraft
      if (parsed.report?.unit_id === unit.id && parsed.report.period_id === period.id && Array.isArray(parsed.activities)) return {
        ...parsed,
        // Nháp từ ô đánh dấu cũ: 'không' có thể là bỏ sót, nên hỏi lại; câu trả lời mới (v 14) giữ nguyên.
        report: { ...blank.report, ...normalizeDraftReport(parsed.report), co_ubkt: unit.bieu !== 'B' ? false
          : parsed.v === 14 ? parsed.report.co_ubkt ?? null : parsed.report.co_ubkt === true ? true : null },
        activities: parsed.activities.map(a => a.chu_the === 'hdnd' && !CHU_THE_D.includes(a.chu_the_cu_the ?? '')
          ? { ...a, chu_the_cu_the: CHU_THE_D[0] } : a.chu_the === 'ubkt' && a.loai_hd === 'kiem_tra'
            ? { ...a, doi_tuong_loai: UBKT_INSPECTION_TARGET[a.hinh_thuc ?? ''] ?? null }
            : a.chu_the === 'ubkt' && a.loai_hd === 'giam_sat'
              ? { ...a, doi_tuong_loai: DOI_TUONG_GIAM_SAT_UBKT[a.doi_tuong_mo_ta ?? ''] ?? null }
              : a),
      }
    }
  } catch { /* Tiếp tục bằng nháp trong bộ nhớ. */ }
  return blank
}

export default function PublicSubmission() {
  const [plans, setPlans] = useState(false)
  function notifyFailure(message:string, code?:string) {
    if (message === codeError) {
      setAskCode(true)
      setNotice('Đề nghị nhập lại mã xác nhận.')
    } else if (message === 'Kỳ báo cáo không mở.') {
      setNotice('Kỳ báo cáo đã kết thúc. Đề nghị liên hệ Ủy ban Kiểm tra.')
    } else if (!navigator.onLine || /fetch|network|timeout/i.test(message)) {
      setNotice('Chưa xác nhận được việc tiếp nhận. Đề nghị kiểm tra kết nối và thử lại.')
    } else if (code === 'P0001' && message.length < 200) {
      setNotice(message)
    } else setNotice('Chưa nộp được báo cáo. Đề nghị thử lại sau.')
  }
  const [units, setUnits] = useState<Unit[]>([])
  const [catalog, setCatalog] = useState<CatalogItem[]>([])
  const [periods, setPeriods] = useState<Period[]>([])
  const [periodId, setPeriodId] = useState('')
  const [step, setStep] = useState(0)
  const [validateNumbers, setValidateNumbers] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [position, setPosition] = useState('')
  const [search, setSearch] = useState('')
  const [unit, setUnit] = useState<Unit | null>(null)
  const [draft, setDraft] = useState<ReportDraft | null>(null)
  const [sender, setSender] = useState(emptySender)
  const [code, setCode] = useState('')
  const [askCode, setAskCode] = useState(false)
  const [notice, setNotice] = useState('')
  const [loadError, setLoadError] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [receipt, setReceipt] = useState<{ unit: string; period: string; at: string; sender: string; kt: number; gs: number; muc?: number } | null>(null)
  const [banNhap, setBanNhap] = useState<BanNhap | null>(null)
  const drafts = useRef(new Map<string, ReportDraft>())
  const period = periods.find(p => p.id === periodId)
  const laThang = period?.loai === 'thang'
  const unitName = (u: Unit) => {
    const upper = u.cap_tren && units.find(p => p.id === u.cap_tren)
    return upper ? u.ten + ' – ' + upper.ten : u.ten
  }

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [un, pe, ca] = await Promise.all([
          supabase.from('tdk_units').select('id,ten,nhom,bieu,cap_tren,linh_vuc,stt,hieu_luc').order('stt'),
          supabase.from('tdk_periods').select('*').eq('mo', true).order('tu_ngay', { ascending: false }),
          supabase.from('tdk_catalog').select('*').order('stt'),
        ])
        const error = un.error || pe.error || ca.error
        if (error) throw error
        if (!active) return
        setUnits(((un.data ?? []) as Unit[]).filter(u => u.hieu_luc !== false))
        setPeriods((pe.data ?? []) as Period[])
        setPeriodId(pe.data?.[0]?.id ?? '')
        setCatalog((ca.data ?? []) as CatalogItem[])
      } catch {
        if (active) setLoadError('Chưa tải được danh mục. Vui lòng tải lại trang.')
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [])

  function go(next: number) {
    setStep(next)
    setValidateNumbers(false)
    setNotice('')
    window.scrollTo(0, 0)
  }

  function choose(u: Unit) {
    if (!period) return
    setCode('')
    setAskCode(false)
    setUnit(u)
    setDraft(drafts.current.get(draftKey(u, period)) ?? readDraft(u, period))
    setBanNhap(docBanNhap(u, period))
    setSearch(unitName(u))
    setPickerOpen(false)
  }

  function saveDraft(next: ReportDraft) {
    setDraft(next)
    if (!unit || !period) return
    drafts.current.set(draftKey(unit, period), next)
    try { localStorage.setItem(draftKey(unit, period), JSON.stringify({ ...next, v: 14 })) }
    catch { /* Tiếp tục bằng nháp trong bộ nhớ. */ }
  }

  function saveBanNhap(next: BanNhap) {
    setBanNhap(next)
    if (!unit || !period) return
    try { localStorage.setItem(banNhapKey(unit, period), JSON.stringify(next)) }
    catch { /* Tiếp tục bằng nháp trong bộ nhớ. */ }
  }

  async function submitThang() {
    if (!unit || !period || !banNhap) return
    const sai = banNhap.muc.find(m => m.ngay_vb.trim() && !ngayISO(m.ngay_vb))
    if (sai) { setNotice('Ngày văn bản ghi theo dạng dd/mm/yyyy.'); return }
    const muc = banNhap.muc.filter(coSoLieu).filter(m => unit.bieu !== 'A' || LOAI[m.loai].phan === 'I')
    const { data, error } = await supabase.rpc('tdk_nop_thang', {
      p: { period_id: period.id, unit_id: unit.id, ...(askCode ? { ma_nop: code } : {}), nguoi_nop: sender,
        muc: muc.map(m => ({ loai: m.loai, mo_ta: m.mo_ta, so_vb: m.so_vb, ngay_vb: ngayISO(m.ngay_vb), so_lieu: quySoLieu(m), thong_tin: m.thong_tin })) },
    })
    if (error) {
      notifyFailure(error.message, error.code)
      return
    }
    if (data !== 'ok') throw new Error()
    try { localStorage.removeItem(banNhapKey(unit, period)) } catch { /* Bỏ qua. */ }
    setReceipt({ unit: unitName(unit), period: period.ten, at: new Date().toISOString(), sender: sender.ho_ten.trim(), kt: 0, gs: 0, muc: muc.length })
    setBanNhap(null)
    setSender(emptySender)
    setPosition('')
    setCode('')
    setAskCode(false)
    window.scrollTo(0, 0)
  }

  function updateSender(field: keyof typeof emptySender, value: string) {
    setSender(current => ({ ...current, [field]: value }))
    setNotice('')
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!unit || !period || busy) return
    if (!laThang && !draft) return
    setBusy(true)
    setNotice('')
    try {
      if (laThang) { await submitThang(); return }
      if (!draft) return
      const h = draft.report
      const bao_cao = {
        van_ban_kh: h.van_ban_kh.filter(hasPlanDocument),
        tong_dv: h.tong_dv, dv_chinh_thuc: h.dv_chinh_thuc, dv_du_bi: h.dv_du_bi, dv_mien_sh: h.dv_mien_sh,
        ...(h.co_ubkt === true ? Object.fromEntries(ubktNumbers.map(key => [key, h[key]])) : {}),
        so_cap_uy_vien: h.so_cap_uy_vien, co_chi_uy: h.co_chi_uy, co_ubkt: h.co_ubkt, so_to_cao: h.so_to_cao,
        so_ky_luat: h.so_ky_luat, ky_luat_chi_tiet: h.ky_luat_chi_tiet,
      }
      const cuoc = draft.activities
        .filter(a => a.chu_the !== 'ubkt' || h.co_ubkt === true)
        .map(({ id, report_id, _key, ...a }) => {
          void id; void report_id; void _key
          return a
        })
      const { data, error } = await supabase.rpc('tdk_nop_cong_khai', {
        p: { period_id: period.id, unit_id: unit.id, ...(askCode ? { ma_nop: code } : {}),
          nguoi_nop: sender, bao_cao, cuoc },
      })
      if (error) {
        notifyFailure(error.message, error.code)
        return
      }
      if (data !== 'ok') throw new Error()
      drafts.current.delete(draftKey(unit, period))
      try { localStorage.removeItem(draftKey(unit, period)) } catch { /* Nháp trong bộ nhớ sẽ được xóa. */ }
      const kt = cuoc.filter(a => a.loai_hd === 'kiem_tra').length
      setReceipt({ unit: unitName(unit), period: period.ten, at: new Date().toISOString(),
        sender: sender.ho_ten.trim(), kt, gs: cuoc.length - kt })
      setDraft(null)
      setSender(emptySender)
      setPosition('')
      setCode('')
      setAskCode(false)
      window.scrollTo(0, 0)
    } catch {
      notifyFailure('network')
    } finally {
      setBusy(false)
    }
  }

  const selectedForm = unit?.bieu ?? 'A'
  const stages: ('info' | 'preview' | 'thang_I' | 'thang_II' | ReportStage)[] = ['info']
  if (laThang) {
    stages.push('thang_I')
    if (selectedForm === 'B') stages.push('thang_II')
  } else {
    if (['A', 'B', 'C'].includes(selectedForm)) stages.push('plan', 'inspection')
    stages.push('supervision')
    if (selectedForm === 'B' && draft?.report.co_ubkt === true) stages.push('commission')
    if (selectedForm === 'A' || selectedForm === 'B') stages.push('discipline')
  }
  stages.push('preview')
  const stage = stages[step]
  // Đổi câu trả lời "đã có ủy ban kiểm tra" làm đổi số bước: không để người nhập kẹt ở bước đã ẩn.
  useEffect(() => {
    if (step >= stages.length) setStep(Math.max(0, stages.indexOf('plan')))
  }, [step, stages.length])
  const stageLabel = (key: typeof stage) => key === 'plan' && selectedForm === 'C' ? 'Kế hoạch'
    : key === 'supervision' && ['D', 'E'].includes(selectedForm) ? 'Các cuộc giám sát' : stageLabels[key]
  const matches = (u: Unit) => normalize(unitName(u)).includes(normalize(search.trim()))
  const children = (parent: Unit) => units.filter(u => u.bieu === 'A' && u.cap_tren === parent.id && matches(u))
  const groups = (laThang ? [
    { name: 'Chi bộ trực thuộc Đảng ủy phường', items: units.filter(u => u.bieu === 'A' && !u.cap_tren && matches(u)) },
    { name: 'Đảng bộ trực thuộc', items: units.filter(u => u.bieu === 'B' && (matches(u) || children(u).length))
      .flatMap(u => [u, ...children(u)]) },
  ] : [
    { name: 'Chi bộ trực thuộc Đảng ủy phường', items: units.filter(u => u.bieu === 'A' && !u.cap_tren && matches(u)) },
    { name: 'Đảng bộ trực thuộc', items: units.filter(u => u.bieu === 'B' && (matches(u) || children(u).length))
      .flatMap(u => [u, ...children(u)]) },
    { name: 'Cơ quan tham mưu, giúp việc Đảng ủy', items: units.filter(u => u.bieu === 'C' && matches(u)) },
    { name: 'Hội đồng nhân dân phường', items: units.filter(u => u.bieu === 'D' && matches(u)) },
    { name: 'Mặt trận Tổ quốc và các đoàn thể', items: units.filter(u => u.bieu === 'E' && matches(u)) },
  ]).filter(group => group.items.length)
  const activities = draft?.activities.filter(a => a.chu_the !== 'ubkt' || draft.report.co_ubkt === true) ?? []
  const entryStage = stage !== 'info' && stage !== 'preview' && stage !== 'thang_I' && stage !== 'thang_II' ? stage : undefined
  const numbersMissing = Boolean(draft && unit && entryStage && (
    requiredReportNumbers(unit.bieu, entryStage, draft.report.co_ubkt).some(key => invalidNumber(draft.report[key]))
    || (unit.bieu === 'B' && entryStage === 'plan' && draft.report.co_ubkt == null)
    || activities.some(a => activityStage(a) === entryStage && requiredActivityNumbers(a).some(key => invalidNumber(a[key])))
  ))

  function nextStep() {
    if (stage === 'info') {
      const missing = [
        !unit && 'chọn Đơn vị trong danh sách gợi ý',
        sender.ho_ten.trim().length < 2 && 'nhập Họ và tên người lập báo cáo',
        sender.chuc_vu.trim().length < 2 && (position === 'Khác' ? 'nhập Chức danh khác' : 'chọn Chức danh'),
      ].filter(Boolean)
      if (laThang && unit && !['A', 'B'].includes(unit.bieu)) missing.unshift('chọn chi bộ hoặc đảng bộ')
      if (missing.length) {
        setNotice(`Vui lòng ${missing.join(', ')}.`)
        if (!unit) setPickerOpen(true)
        return
      }
    }
    if (numbersMissing) {
      setValidateNumbers(true)
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const first = document.querySelector<HTMLInputElement | HTMLSelectElement>('.public-main [aria-invalid="true"]')
        first?.focus({ preventScroll: true })
        first?.scrollIntoView({ block: 'center' })
      }))
      return
    }
    go(step + 1)
  }

  if (plans) return <PlanForm units={units} close={()=>setPlans(false)} />
  const inspections = activities.filter(a => a.loai_hd === 'kiem_tra').length

  return <div className="app public-app public-submission-page">
    <main className="public-main">
      <div className="public-hero">
        <Identity />
        <div className="identity-divider" />
        <h1>Báo cáo công tác kiểm tra, giám sát</h1>
        {period && <p>Kỳ báo cáo: {period.ten}</p>}
      </div>
      {!loading && !loadError && !receipt && step === 0 && <div className="kh-entry"><button onClick={()=>setPlans(true)}>{tenKeHoach}</button></div>}
      {loading && <Skeleton />}
      {loadError && <p className="alert err" role="alert">{loadError}</p>}
      {!loading && !loadError && !period && <p className="empty">Kỳ báo cáo không mở.</p>}
      {receipt && <section className="public-receipt">
        <span className="receipt-check" aria-hidden="true"><Icon name="check" /></span>
        <h2>Đã nộp báo cáo</h2>
        <dl className="facts">
          <div><dt>Đơn vị</dt><dd>{receipt.unit}</dd></div>
          <div><dt>Kỳ báo cáo</dt><dd>{receipt.period}</dd></div>
          <div><dt>Giờ nộp</dt><dd>{fmtDateTime(receipt.at)}</dd></div>
          <div><dt>Người nộp</dt><dd>{receipt.sender}</dd></div>
          {receipt.muc !== undefined ? <div><dt>Số cuộc, vụ việc đã khai</dt><dd>{receipt.muc || 'Không phát sinh'}</dd></div> : <>
          <div><dt>Số cuộc kiểm tra</dt><dd>{receipt.kt}</dd></div>
          <div><dt>Số cuộc giám sát</dt><dd>{receipt.gs}</dd></div></>}
        </dl>
        <button className="primary" onClick={() => { setReceipt(null); setUnit(null); setSearch(''); go(0) }}><Icon name="next" />Nộp báo cáo cho đơn vị khác</button>
      </section>}
      {period && !receipt && <>
        <div className="progress-card">
          <div className="progress-title"><strong>Bước {step + 1} — {stage === 'info' ? 'Thông tin báo cáo' : stageLabel(stage)}</strong>
            <span>{step + 1} / {stages.length}</span></div>
          <div className="progress-track" role="progressbar" aria-label="Tiến độ nhập báo cáo"
            aria-valuemin={0} aria-valuemax={stages.length} aria-valuenow={step + 1}>
            <div style={{ width: ((step + 1) / stages.length * 100) + '%' }} />
          </div>
          <ol className="public-steps" aria-label="Các bước nộp báo cáo">
            {stages.map((key, i) => <li key={key} className={i < step ? 'done' : undefined} aria-current={i === step ? 'step' : undefined}>
              <span aria-hidden="true">{i < step ? <Icon name="check" /> : i + 1}</span>{stageLabel(key)}
            </li>)}
          </ol>
        </div>
        {stage === 'info' && <section className="info-section">
          <h2>Thông tin báo cáo</h2>
          {periods.length > 1 && <Field label="Kỳ báo cáo"><select value={periodId} onChange={e => {
            const next = periods.find(p => p.id === e.target.value)
            if (!next) return
            setPeriodId(next.id)
            if (unit) { setDraft(drafts.current.get(draftKey(unit, next)) ?? readDraft(unit, next)); setBanNhap(docBanNhap(unit, next)) }
            if (next.loai === 'thang' && unit && !['A', 'B'].includes(unit.bieu)) { setUnit(null); setSearch('') }
          }}>{periods.map(p => <option key={p.id} value={p.id}>{p.ten}</option>)}</select></Field>}
          <div className="unit-picker" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setPickerOpen(false) }}
            onKeyDown={e => { if (e.key === 'Escape') setPickerOpen(false) }}>
            <Field label="Đơn vị" type="search" value={search} autoComplete="off"
              aria-expanded={pickerOpen} aria-controls="unit-options" onFocus={() => setPickerOpen(true)}
              onChange={e => {
                const typed = e.target.value
                const exact = units.filter(u => normalize(unitName(u)) === normalize(typed.trim()))
                if (exact.length === 1 && period) { choose(exact[0]); return }
                setSearch(typed); setUnit(null); setDraft(null); setPickerOpen(true); setNotice('')
              }} />
            {pickerOpen && <div className="unit-options" id="unit-options" onPointerDown={e => e.preventDefault()}
              onMouseDown={e => e.preventDefault()}>
              {groups.map(group => <div key={group.name} role="group" aria-label={group.name}>
                <div className="unit-group-label">{group.name}</div>
                {group.items.map(u => <button type="button" key={u.id} className={u.cap_tren ? 'child-option' : ''}
                  onClick={() => choose(u)}>{unitName(u)}</button>)}
              </div>)}
              {!groups.length && <p className="empty">Không có đơn vị phù hợp.</p>}
            </div>}
          </div>
          {unit && <div className="unit-selected"><strong>{unitName(unit)}</strong><span className="bieu">Biểu {unit.bieu}</span></div>}
          <Field label="Họ và tên người lập báo cáo" required autoComplete="name" maxLength={200}
            value={sender.ho_ten} onChange={e => updateSender('ho_ten', e.target.value)} />
          <div className="sender-grid">
            <Field label="Chức danh" required><select required value={position} onChange={e => {
              setPosition(e.target.value); updateSender('chuc_vu', e.target.value === 'Khác' ? '' : e.target.value)
            }}><option value="">-- chọn --</option>{positions.map(p => <option key={p}>{p}</option>)}</select></Field>
            <Field label="Số điện thoại" type="tel" autoComplete="tel" maxLength={30}
              value={sender.dien_thoai} onChange={e => updateSender('dien_thoai', e.target.value)} />
          </div>
          {position === 'Khác' && <Field label="Chức danh khác" required maxLength={200}
            value={sender.chuc_vu} onChange={e => updateSender('chuc_vu', e.target.value)} />}
          {notice && <p className="alert err" role="alert">{notice}</p>}
        </section>}
        {(stage === 'thang_I' || stage === 'thang_II') && unit && banNhap && <section>
          <h2>{stage === 'thang_I' ? 'I. Kiểm tra, giám sát của cấp ủy các cấp và chi bộ' : 'II. Kiểm tra, giám sát của UBKT các cấp'}</h2>
          <MucThang bieu={unit.bieu} phan={stage === 'thang_I' ? 'I' : 'II'} muc={banNhap.muc} onChange={muc => saveBanNhap({ ...banNhap, muc })} />
        </section>}
        {entryStage && unit && draft && <ReportForm
          mode="public" stage={entryStage} validateNumbers={validateNumbers} draft={draft} onDraftChange={saveDraft} unit={unit} period={period} catalog={catalog} />}
        {stage === 'preview' && unit && <section>
          <h2>Xem lại, nộp</h2>
          <dl className="facts">
            <div><dt>Đơn vị</dt><dd>{unitName(unit)}</dd></div>
            <div><dt>Người lập báo cáo</dt><dd>{sender.ho_ten.trim()}</dd></div>
            {laThang ? (() => {
              const ds = (banNhap?.muc ?? []).filter(coSoLieu).filter(m => unit.bieu !== 'A' || LOAI[m.loai].phan === 'I')
              return ds.length ? Object.entries(ds.reduce<Record<string, number>>((acc, m) => ({ ...acc, [m.loai]: (acc[m.loai] ?? 0) + 1 }), {}))
                .map(([loai, n]) => <div key={loai}><dt>{(LOAI[loai].phan === 'II' ? 'UBKT: ' : '') + LOAI[loai].ten}</dt><dd>{n}</dd></div>)
                : <div><dt>Tháng này</dt><dd>Không phát sinh</dd></div>
            })() : <>
            <div><dt>Số cuộc kiểm tra</dt><dd>{inspections}</dd></div>
            <div><dt>Số cuộc giám sát</dt><dd>{activities.length - inspections}</dd></div></>}
          </dl>
          <form id="submit-report" onSubmit={submit}>
            {askCode && <Field label="Mã nộp" type="password" autoComplete="off" disabled={busy}
              value={code} onChange={e => { setCode(e.target.value); setNotice('') }} />}
            {notice && <p className="alert err" role="alert">{notice}</p>}
          </form>
        </section>}
        <div className="public-actions">
          {validateNumbers && numbersMissing && <p className="number-error" role="alert">Đề nghị nhập số lượng. Nếu không phát sinh, nhập 0.</p>}<div>
          {step > 0 && <button disabled={busy} onClick={() => go(step - 1)}><Icon name="back" />Quay lại</button>}
          {stage === 'preview'
            ? <button key="submit" className="primary" disabled={busy} type="submit" form="submit-report"><Icon name="check" />Nộp báo cáo</button>
            : <button key="next" type="button" className="primary" disabled={busy}
              onClick={nextStep}><Icon name="next" />Tiếp theo</button>}
        </div></div>
      </>}
    </main>
  </div>
}
