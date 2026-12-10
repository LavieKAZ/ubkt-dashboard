import { CHU_THE_D, invalidNumber } from './numbers'
import { blankPlanDocument, planDocumentTypes } from './planDocuments'
import { ubktNumberFields } from './numbers'
import type { PlanDocument } from './lib'
import { Field, Section, Skeleton, StatusPill } from './ui'
import { useEffect, useMemo, useState } from 'react'
import ActivityCard from './ActivityCard'
import type { Activity, CatalogItem, Finding, Period, Report, ReportDraft, ReportStage, Rule, Submission, Unit } from './lib'
import { supabase, emptyActivity, emptyReport, catalogCode, MUC, fmtDate, fmtDateTime } from './lib'

type Props = {
  unit: Unit; period: Period; catalog: CatalogItem[]; parentName?: string; onBack?: () => void
  onNavigate?: (delta: number) => void; canNavigate?: { previous: boolean; next: boolean }
} & ({ mode: 'public'; stage: ReportStage; validateNumbers: boolean; draft: ReportDraft; onDraftChange: (draft: ReportDraft) => void }
  | { mode: 'review'; rules: Record<string, Rule> })

const BIEU_TEN: Record<string, string> = {
  A: 'Biểu A – Chi bộ', B: 'Biểu B – Đảng ủy trực thuộc', C: 'Biểu C – Cơ quan tham mưu, giúp việc Đảng ủy',
  D: 'Biểu D – Giám sát của Hội đồng nhân dân phường', E: 'Biểu E – Giám sát của Mặt trận Tổ quốc và các đoàn thể',
}

export default function ReportForm(props: Props) {
  const { unit, period, catalog, parentName, onBack } = props
  const [saved, setSaved] = useState<ReportDraft>({ report: emptyReport(unit.id, period.id), activities: [] })
  const [findings, setFindings] = useState<Finding[]>([])
  const [history, setHistory] = useState<Submission[]>([])
  const [msg, setMsg] = useState<{ t: 'ok' | 'err'; s: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [selectedActivity, setSelectedActivity] = useState<string | null>(null)
  const [noteError, setNoteError] = useState('')
  const ro = props.mode === 'review'
  const validateNumbers = props.mode === 'public' && props.validateNumbers
  const stage = props.mode === 'public' ? props.stage : null
  const show = (part: ReportStage) => stage === null || stage === part
  const rules = props.mode === 'review' ? props.rules : {}
  const { report: rep, activities: acts } = props.mode === 'public' ? props.draft : saved

  async function load() {
    setLoading(true)
    setSelectedActivity(null)
    try {
      const { data: report, error } = await supabase.from('tdk_reports').select('*').eq('unit_id', unit.id).eq('period_id', period.id).maybeSingle()
      if (error) throw error
      if (!report) return
      const [activities, results, submissions] = await Promise.all([
        supabase.from('tdk_activities').select('*').eq('report_id', report.id).order('stt').order('created_at'),
        supabase.from('tdk_findings').select('*').eq('report_id', report.id).order('id'),
        supabase.from('tdk_submissions').select('*').eq('report_id', report.id).order('ngay_nop', { ascending: false }).order('id', { ascending: false }),
      ])
      if (activities.error || results.error || submissions.error) throw new Error()
      setSaved({ report: report as Report, activities: (activities.data ?? []).map(a => ({ ...a, _key: a.id }) as Activity) })
      setFindings((results.data ?? []) as Finding[])
      setHistory((submissions.data ?? []) as Submission[])
    } catch {
      setMsg({ t: 'err', s: 'Chưa tải đủ dữ liệu thẩm định. Vui lòng mở lại báo cáo.' })
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { if (ro) void load() }, [ro, unit.id, period.id]) // eslint-disable-line

  function setR(k: keyof Report, value: unknown) {
    if (k === 'nhan_dinh') setNoteError('')
    const next = { report: { ...rep, [k]: value }, activities: acts }
    if (props.mode === 'public') props.onDraftChange(next)
    else setSaved(next)
  }
  function setActs(activities: Activity[]) {
    if (props.mode === 'public') props.onDraftChange({ report: rep, activities })
  }
  const documents = rep.van_ban_kh ?? []
  function updateDocument(index: number, field: keyof PlanDocument, value: string) {
    setR('van_ban_kh', documents.map((row, i) => i === index ? { ...row, [field]: value || null } : row))
  }
  const num = (k: keyof Report, label: string) => ro
    ? <label><span>{label}</span><span className="number-display" title={findings.some(f => f.muc === 'loi') ? 'Số liệu được đối chiếu theo các quy tắc thẩm định.' : undefined}>{(rep[k] as number | null) ?? 'Chưa có số liệu'}</span></label>
    : <Field label={label} type="number" min={0} disabled={ro} required={!ro} aria-invalid={validateNumbers && invalidNumber(rep[k]) ? true : undefined} value={(rep[k] as number | null) ?? ''}
      onChange={e => setR(k, e.target.value === '' ? null : Number(e.target.value))} />
  const txt = (k: keyof Report, label: string, className?: string) => (
    <Field label={label} type="text" className={className} disabled={ro}
      value={(rep[k] as string | null) ?? ''} onChange={e => setR(k, e.target.value || null)} />
  )

  function goToActivity(id: string) {
    setSelectedActivity(id)
    requestAnimationFrame(() => {
      const target = document.getElementById('cuoc-' + id)
      target?.focus({ preventScroll: true })
      target?.scrollIntoView({ block: 'start' })
    })
  }

  async function review(trang_thai: 'dat' | 'tra_lai' | null) {
    if (!ro || !rep.id) return
    if (trang_thai === 'tra_lai' && !String(rep.nhan_dinh ?? '').trim()) {
      setNoteError('Cần nhập nhận định trước khi trả lại đơn vị.')
      return
    }
    setBusy(true); setMsg(null)
    try {
      const { error: e1 } = await supabase.rpc('tdk_tham_dinh', { p_report: rep.id })
      if (e1) throw e1
      if (trang_thai) {
        const { data: u } = await supabase.auth.getUser()
        const { error } = await supabase.from('tdk_reports').update({
          trang_thai, nhan_dinh: rep.nhan_dinh, nguoi_duyet: u.user?.email ?? null, ngay_duyet: new Date().toISOString(),
        }).eq('id', rep.id)
        if (error) throw error
      }
      setMsg({ t: 'ok', s: trang_thai === 'dat' ? 'Đã xác nhận thẩm định đạt.' : trang_thai === 'tra_lai' ? 'Đã trả lại đơn vị.' : 'Đã chạy lại thẩm định.' })
      await load()
    } catch (e: unknown) { setMsg({ t: 'err', s: (e as { message?: string }).message ?? String(e) }) }
    setBusy(false)
  }

  const groups = useMemo(() => {
    const g: { chu_the: string; loai: 'kiem_tra' | 'giam_sat'; title: string; specific?: string }[] = []
    if (unit.bieu === 'A' || unit.bieu === 'B') {
      g.push({ chu_the: 'cap_uy', loai: 'kiem_tra', title: (unit.bieu === 'A' ? 'A3' : 'B3') + '. Kiểm tra của ' + (unit.bieu === 'A' ? 'chi bộ' : 'cấp ủy') })
      g.push({ chu_the: 'cap_uy', loai: 'giam_sat', title: (unit.bieu === 'A' ? 'A4' : 'B4') + '. Giám sát của ' + (unit.bieu === 'A' ? 'chi bộ' : 'cấp ủy') })
    }
    if (unit.bieu === 'B' && rep.co_ubkt === true) {
      g.push({ chu_the: 'ubkt', loai: 'kiem_tra', title: 'B6.1. Kiểm tra của ủy ban kiểm tra' })
      g.push({ chu_the: 'ubkt', loai: 'giam_sat', title: 'B6.2. Giám sát của ủy ban kiểm tra' })
    }
    if (unit.bieu === 'C') {
      g.push({ chu_the: 'tham_muu', loai: 'kiem_tra', title: 'C2. Kiểm tra' })
      g.push({ chu_the: 'tham_muu', loai: 'giam_sat', title: 'C3. Giám sát' })
    }
    if (unit.bieu === 'D') CHU_THE_D.forEach((specific, index) => {
      g.push({ chu_the: 'hdnd', loai: 'giam_sat', title: 'D' + (index + 1) + '. Giám sát của ' + specific, specific })
    })
    if (unit.bieu === 'E') g.push({ chu_the: 'mttq', loai: 'giam_sat', title: 'Các cuộc giám sát của MTTQ và các đoàn thể' })
    return g
  }, [unit.bieu, rep.co_ubkt])

  if (ro && loading) return <Skeleton />
  const soLoi = findings.filter(f => f.muc === 'loi').length
  const soCb = findings.filter(f => f.muc === 'canh_bao').length
  const ab = unit.bieu === 'A' || unit.bieu === 'B'

  return (
    <div className="report">
      {ro && <div className="review-header">
        {onBack && <button className="link back" title="Về danh sách đơn vị" aria-label="Về danh sách đơn vị" onClick={onBack}>←</button>}
        <div className="hero">
        <div>
          <div className="eyebrow">{BIEU_TEN[unit.bieu]}</div>
          <h2>{unit.ten}</h2>
          {parentName && <div className="sub">{parentName}</div>}
        </div>
        <div className="hero-right">
          {ro && <StatusPill status={rep.trang_thai} />}
          <div className="review-meta-line">{period.ten}{rep.ngay_nop && <> · nộp {fmtDate(rep.ngay_nop)} {new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' }).format(new Date(rep.ngay_nop))}</>}</div>
        </div>
        </div>
        <div className="review-switcher"><button disabled={!props.canNavigate?.previous} title="Đơn vị trước" aria-label="Đơn vị trước" onClick={() => props.onNavigate?.(-1)}>‹</button><button disabled={!props.canNavigate?.next} title="Đơn vị sau" aria-label="Đơn vị sau" onClick={() => props.onNavigate?.(1)}>›</button></div>
      </div>}
      {ro && rep.trang_thai === 'tra_lai' && rep.nhan_dinh && <div className="alert err"><b>Ủy ban Kiểm tra đề nghị bổ sung:</b> {rep.nhan_dinh}</div>}
      {ro && rep.trang_thai === 'dat' && rep.nhan_dinh && <div className="alert ok"><b>Ủy ban Kiểm tra:</b> {rep.nhan_dinh}</div>}

      {ro && rep.id && <Section title="Người nộp">
        <p className="review-sender-line">{[rep.nguoi_nop, rep.chuc_vu_nguoi_nop, rep.dien_thoai_nguoi_nop].filter(Boolean).join(' · ') || 'Chưa có thông tin người lập'}</p>
        {history.length ? <details className="review-history"><summary>Lịch sử nộp ({history.length})</summary><div className="table-scroll"><table className="tbl history-table">
          <thead><tr><th>Giờ nộp</th><th>Họ và tên</th><th>Chức vụ</th><th>Số điện thoại</th><th>Số cuộc</th></tr></thead>
          <tbody>{history.map(entry => <tr key={entry.id}>
            <td>{fmtDateTime(entry.ngay_nop)}</td><td>{entry.nguoi_nop}</td><td>{entry.chuc_vu || ''}</td>
            <td>{entry.dien_thoai || ''}</td><td>{entry.so_cuoc}</td>
          </tr>)}</tbody>
        </table></div></details> : null}
      </Section>}

      <div className={ro && rep.id ? "review-layout" : undefined}>
        <div>
          {show('plan') && ab && (
            <Section title={<> {unit.bieu}1. Đảng viên</>}>
              <div className="grid">
                {num("tong_dv", "Tổng số đảng viên")}
                {num("dv_chinh_thuc", "Chính thức")}
                {num("dv_du_bi", "Dự bị")}
                {num("dv_mien_sh", "Miễn sinh hoạt")}
                {num("so_cap_uy_vien", "Số cấp ủy viên")}
                {unit.bieu === 'B' && (
                  <Field label="Đảng ủy đã có ủy ban kiểm tra" required={!ro}>
                    <select disabled={ro} aria-invalid={validateNumbers && rep.co_ubkt == null ? true : undefined}
                      value={rep.co_ubkt == null ? '' : rep.co_ubkt ? '1' : '0'}
                      onChange={e => setR('co_ubkt', e.target.value === '' ? null : e.target.value === '1')}>
                      <option value="">-- chọn --</option><option value="1">Đã có</option><option value="0">Chưa có (mới thành lập)</option>
                    </select>
                  </Field>
                )}
                {unit.bieu === 'A' && (
                  <Field label="Có chi ủy">
                    <select disabled={ro} value={rep.co_chi_uy == null ? '' : rep.co_chi_uy ? '1' : '0'}
                      onChange={e => setR('co_chi_uy', e.target.value === '' ? null : e.target.value === '1')}>
                      <option value="">--</option><option value="1">Có</option><option value="0">Không</option>
                    </select>
                  </Field>
                )}
              </div>
            </Section>
          )}
          {show('plan') && (ab || unit.bieu === 'C') && (
            <Section title={(unit.bieu === 'C' ? 'C1' : unit.bieu + '2') + '. Chương trình, kế hoạch kiểm tra, giám sát'}>
              {ro ? <div className="table-scroll"><table className="tbl">
                <thead><tr><th>Loại</th><th>Số</th><th>Ngày ban hành</th><th>Trích yếu</th></tr></thead>
                <tbody>{documents.map((row, i) => <tr key={i}>
                  <td>{planDocumentTypes[row.loai ?? 'ke_hoach']}</td><td>{row.so}</td>
                  <td>{fmtDate(row.ngay)}</td><td>{row.trich_yeu}</td>
                </tr>)}</tbody>
              </table></div> : <>
                {documents.map((row, i) => <div className="card grid plan-document" key={i}>
                  <Field label="Loại văn bản"><select value={row.loai ?? ''} onChange={e => updateDocument(i, 'loai', e.target.value)}>
                    <option value="">-- chọn --</option>
                    {Object.entries(planDocumentTypes).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
                  </select></Field>
                  <Field label="Số" maxLength={100} value={row.so ?? ''} onChange={e => updateDocument(i, 'so', e.target.value)} />
                  <Field label="Ngày ban hành" type="date" value={row.ngay ?? ''} onChange={e => updateDocument(i, 'ngay', e.target.value)} />
                  <Field label="Trích yếu" className="span2" maxLength={500} value={row.trich_yeu ?? ''} onChange={e => updateDocument(i, 'trich_yeu', e.target.value)} />
                  <button className="link danger" onClick={() => setR('van_ban_kh', documents.filter((_row, j) => j !== i))}>Xóa văn bản</button>
                </div>)}
                <button className="add" disabled={documents.length >= 20}
                  onClick={() => setR('van_ban_kh', [...documents, { ...blankPlanDocument }])}>+ Thêm văn bản</button>
              </>}
            </Section>
          )}

          {groups.filter(g => show(g.chu_the === 'ubkt' ? 'commission' : g.loai === 'kiem_tra' ? 'inspection' : 'supervision')).map(g => {
            const list = acts.filter(a => a.chu_the === g.chu_the && a.loai_hd === g.loai
              && (!g.specific || (CHU_THE_D.includes(a.chu_the_cu_the ?? '') ? a.chu_the_cu_the : CHU_THE_D[0]) === g.specific))
            const sectionFindings = findings.filter(f => f.activity_id && list.some(a => a.id === f.activity_id))
            return (
              <Section key={g.specific ?? g.chu_the + g.loai} title={<>{g.title}{sectionFindings.some(f => f.muc === 'loi') && <span className="badge red">Lỗi</span>}{!sectionFindings.some(f => f.muc === 'loi') && sectionFindings.length > 0 && <span className="badge amber">Cảnh báo</span>}</>} count={list.length}>
                {list.map((a, i) => (
                  <ActivityCard key={a._key} a={a} index={i} catalog={catalog}
                    catCode={catalogCode(unit.bieu, a.chu_the)} readOnly={ro} validateNumbers={validateNumbers}
                    selected={Boolean(a.id && selectedActivity === a.id)}
                    findingLevel={a.id ? findings.find(f => f.activity_id === a.id && f.muc === 'loi')?.muc
                      ?? findings.find(f => f.activity_id === a.id)?.muc : undefined}
                    onChange={n => setActs(acts.map(x => (x._key === a._key ? n : x)))}
                    onRemove={() => setActs(acts.filter(x => x._key !== a._key))} />
                ))}
                {!ro && <button className="add" onClick={() => setActs([...acts, { ...emptyActivity(g.chu_the, g.loai), chu_the_cu_the: g.specific ?? null }])}>
                  + Thêm cuộc {g.loai === 'kiem_tra' ? 'kiểm tra' : 'giám sát'}</button>}
                {ro && list.length === 0 && <p className="empty">Không có cuộc nào.</p>}
              </Section>
            )
          })}

          {ro && unit.bieu === 'B' && rep.co_ubkt === false && (
            <Section title="B6. Ủy ban kiểm tra"><p className="empty">Đảng ủy chưa có ủy ban kiểm tra.</p></Section>
          )}

          {show('commission') && unit.bieu === 'B' && rep.co_ubkt === true && (
            <Section title="B6.3. Thi hành kỷ luật, giải quyết tố cáo, khiếu nại của ủy ban kiểm tra">
              <div className="grid">
                {ubktNumberFields.map(([key, label]) => <div key={key}>{num(key, label)}</div>)}
              </div>
            </Section>
          )}

          {show('discipline') && ab && (
            <Section title={<> {unit.bieu}5. Giải quyết tố cáo, thi hành kỷ luật</>}>
              <div className="grid">
                {num("so_to_cao", "Số tố cáo đã giải quyết")}
                {num("so_ky_luat", "Số đảng viên bị kỷ luật")}
                {txt("ky_luat_chi_tiet", "Hình thức kỷ luật (khiển trách, cảnh cáo…)", "span2")}
              </div>
            </Section>
          )}

          {msg && <div className={'alert ' + msg.t}>{msg.s}</div>}

          {ro && !msg && !rep.id && <p className="muted">Đơn vị chưa lập báo cáo kỳ này.</p>}
        </div>
        {ro && rep.id && (
          <aside className="review-panel">
            <Section title="Kết quả thẩm định tự động">
              <div className="review-totals"><span className="badge red">{soLoi}</span> Lỗi
                <span className="badge amber">{soCb}</span> Cảnh báo</div>
              {findings.length > 0 ? <ul className="findings">
                {findings.map(f => {
                  const canCu = rules[f.rule_ma]?.can_cu_nguyen_van || rules[f.rule_ma]?.can_cu
                  return <li key={f.id} className={f.muc}>
                    <div className="finding-top">
                      <span className="finding-code">{f.rule_ma} · {MUC[f.muc]}</span>
                      {f.activity_id && acts.some(a => a.id === f.activity_id) && <button type="button" className="link finding-link" onClick={() => goToActivity(f.activity_id!)}>Đến mục {unit.bieu === 'A' ? 'A3/A4' : unit.bieu === 'B' ? 'B3/B4/B6' : 'cuộc báo cáo'}</button>}
                    </div>
                    <p className="finding-text">{f.noi_dung}</p>
                    {canCu && <details className="cancu"><summary>Căn cứ</summary><div>{canCu}</div></details>}
                  </li>
                })}
              </ul> : <p className="review-empty">Không phát hiện lỗi</p>}
            </Section>
            <Section className="review" title="Nhận định của cán bộ UBKT">
              <textarea rows={4} value={rep.nhan_dinh ?? ''} onChange={e => setR('nhan_dinh', e.target.value || null)}
                placeholder="Nhận định, yêu cầu bổ sung (ghi rõ căn cứ khi kết luận chưa đúng)" />
              {noteError && <p className="review-note-error" role="alert">{noteError}</p>}
              <div className="actions">
                <button disabled={busy} onClick={() => review(null)}>Chạy lại thẩm định</button>
                <button disabled={busy} onClick={() => review('tra_lai')}>Trả lại đơn vị</button>
                <button className="primary" disabled={busy || soLoi > 0} onClick={() => review('dat')}>Xác nhận đạt</button>
              </div>
            </Section>
          </aside>
        )}
      </div>
    </div>
  )
}
