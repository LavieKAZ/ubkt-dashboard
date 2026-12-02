import { CHU_THE_D, invalidNumber } from './numbers'
import { Field, Section, Skeleton, StatusPill } from './ui'
import { useEffect, useMemo, useState } from 'react'
import ActivityCard from './ActivityCard'
import type { Activity, CatalogItem, Finding, Period, Report, ReportDraft, ReportStage, Rule, Submission, Unit } from './lib'
import { supabase, emptyActivity, emptyReport, catalogCode, MUC, fmtDate, fmtDateTime } from './lib'

type Props = {
  unit: Unit; period: Period; catalog: CatalogItem[]; parentName?: string; onBack?: () => void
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
    const next = { report: { ...rep, [k]: value }, activities: acts }
    if (props.mode === 'public') props.onDraftChange(next)
    else setSaved(next)
  }
  function setActs(activities: Activity[]) {
    if (props.mode === 'public') props.onDraftChange({ report: rep, activities })
  }
  const num = (k: keyof Report, label: string) => (
    <Field label={label} type="number" min={0} disabled={ro} required={!ro} aria-invalid={validateNumbers && invalidNumber(rep[k]) ? true : undefined} value={(rep[k] as number | null) ?? ''}
      onChange={e => setR(k, e.target.value === '' ? null : Number(e.target.value))} />
  )
  const txt = (k: keyof Report, label: string, className?: string, placeholder?: string) => (
    <Field label={label} type="text" className={className} disabled={ro} placeholder={ro ? placeholder : undefined}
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
    if (unit.bieu === 'B' && rep.co_ubkt) {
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
      {onBack && <button className="link back" onClick={onBack}>← Quay lại</button>}
      {ro && <div className="hero">
        <div>
          <div className="eyebrow">{BIEU_TEN[unit.bieu]}</div>
          <h2>{unit.ten}</h2>
          {parentName && <div className="sub">{parentName}</div>}
        </div>
        <div className="hero-right">
          {ro && <StatusPill status={rep.trang_thai} />}
          <div className="sub">{period.ten}{rep.ngay_nop && <> · nộp {fmtDate(rep.ngay_nop)}</>}</div>
        </div>
      </div>}
      {ro && rep.trang_thai === 'tra_lai' && rep.nhan_dinh && <div className="alert err"><b>Ủy ban Kiểm tra đề nghị bổ sung:</b> {rep.nhan_dinh}</div>}
      {ro && rep.trang_thai === 'dat' && rep.nhan_dinh && <div className="alert ok"><b>Ủy ban Kiểm tra:</b> {rep.nhan_dinh}</div>}

      {ro && rep.id && <Section title="Người nộp">
        <dl className="facts">
          <div><dt>Họ và tên</dt><dd>{rep.nguoi_nop || '—'}</dd></div>
          <div><dt>Chức vụ</dt><dd>{rep.chuc_vu_nguoi_nop || '—'}</dd></div>
          <div><dt>Số điện thoại</dt><dd>{rep.dien_thoai_nguoi_nop || '—'}</dd></div>
          <div><dt>Giờ nộp</dt><dd>{fmtDateTime(rep.ngay_nop) || '—'}</dd></div>
        </dl>
        <h3>Lịch sử nộp</h3>
        {history.length ? <div className="table-scroll"><table className="tbl history-table">
          <thead><tr><th>Giờ nộp</th><th>Họ và tên</th><th>Chức vụ</th><th>Số điện thoại</th><th>Số cuộc</th></tr></thead>
          <tbody>{history.map(entry => <tr key={entry.id}>
            <td>{fmtDateTime(entry.ngay_nop)}</td><td>{entry.nguoi_nop}</td><td>{entry.chuc_vu || '—'}</td>
            <td>{entry.dien_thoai || '—'}</td><td>{entry.so_cuoc}</td>
          </tr>)}</tbody>
        </table></div> : <p className="empty">Chưa có lịch sử nộp.</p>}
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
            <Section title={<> {unit.bieu === 'C' ? 'C1' : unit.bieu + '2'}. Kế hoạch kiểm tra, giám sát năm</>}>
              <div className="grid">
                {txt("ten_chuong_trinh", "Tên chương trình", "span2")}
                {txt("kh_so", "Số kế hoạch", undefined, "vd: 01-KH/CB")}
                <Field label="Ngày kế hoạch" type="date" disabled={ro} value={rep.kh_ngay ?? ''} onChange={e => setR('kh_ngay', e.target.value || null)} />
                {num("kh_so_kt", "Số cuộc kiểm tra dự kiến")}
                {num("kh_so_gs", "Số cuộc giám sát dự kiến")}
              </div>
            </Section>
          )}

          {groups.filter(g => show(g.chu_the === 'ubkt' ? 'commission' : g.loai === 'kiem_tra' ? 'inspection' : 'supervision')).map(g => {
            const list = acts.filter(a => a.chu_the === g.chu_the && a.loai_hd === g.loai
              && (!g.specific || (CHU_THE_D.includes(a.chu_the_cu_the ?? '') ? a.chu_the_cu_the : CHU_THE_D[0]) === g.specific))
            return (
              <Section key={g.specific ?? g.chu_the + g.loai} title={g.title} count={list.length}>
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

          {show('plan') && unit.bieu === 'B' && (
            <Section title={<> B6. Ủy ban kiểm tra của đảng ủy</>}>
              <label className="check"><input type="checkbox" disabled={ro} checked={rep.co_ubkt}
                onChange={e => setR('co_ubkt', e.target.checked)} /> Đảng ủy có ủy ban kiểm tra</label>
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
          {show(ab || unit.bieu === 'C' ? 'plan' : 'supervision') && <Section>
            <div className="grid">{txt("nguoi_lap", "Người lập báo cáo (chức danh)", "span2")}</div>
          </Section>}

          {msg && <div className={'alert ' + msg.t}>{msg.s}</div>}

          {ro && !msg && !rep.id && <p className="muted">Đơn vị chưa lập báo cáo kỳ này.</p>}
        </div>
        {ro && rep.id && (
          <aside className="review-panel">
            <Section title="Kết quả thẩm định tự động">
              <div className="review-totals"><span className="badge red">{soLoi}</span> Lỗi
                <span className="badge amber">{soCb}</span> Cảnh báo</div>
              {findings.length > 0 && <ul className="findings">
                {findings.map(f => {
                  const title = <b>{f.rule_ma} – {MUC[f.muc]}:</b>
                  return <li key={f.id} className={f.muc}>
                    {f.activity_id && acts.some(a => a.id === f.activity_id)
                      ? <button className="link finding-link" onClick={() => goToActivity(f.activity_id!)}>{title} {f.noi_dung}</button>
                      : <>{title} {f.noi_dung}</>}
                    {rules[f.rule_ma] && <div className="cancu">Căn cứ: {rules[f.rule_ma].can_cu_nguyen_van || rules[f.rule_ma].can_cu}</div>}
                  </li>
                })}
              </ul>}
            </Section>
            <Section className="review" title="Nhận định của cán bộ UBKT">
              <textarea rows={4} value={rep.nhan_dinh ?? ''} onChange={e => setR('nhan_dinh', e.target.value || null)}
                placeholder="Nhận định, yêu cầu bổ sung (ghi rõ căn cứ khi kết luận chưa đúng)" />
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
