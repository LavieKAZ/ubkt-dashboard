import { Kpi, Section, Skeleton, StatusPill } from './ui'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as XLSX from 'xlsx'
import type { CatalogItem, Period, Rule, Unit } from './lib'
import { supabase, TRANG_THAI, MUC, HINH_THUC, DOI_TUONG, fmtDate } from './lib'
import { ubktNumberFields } from './numbers'
import ReportForm from './ReportForm'
import Reminders from './Reminders'
import { Icon, Identity } from './Identity'

type Props = {
  units: Unit[]; period: Period; periods: Period[]; catalog: CatalogItem[]; rules: Record<string, Rule>
  account: string; onPeriodChange: (id: string) => void; onLogout: () => void
}
const navigation = [
  { id: 'nhac_nho', group: 'Tổng hợp', title: 'Tổng hợp nhắc nhở', icon: 'summary' },
  { id: 'tong_hop', group: 'Thẩm định', title: 'Danh sách đơn vị', icon: 'list' },
  { id: 'quy_tac', group: 'Cài đặt', title: 'Quy tắc và căn cứ', icon: 'settings' },
] as const
type Tab = (typeof navigation)[number]['id']
type Row = { unit: Unit; parent?: string; trang_thai: string; kt: number; gs: number; loi: number; cb: number; report_id?: string; ngay_nop?: string | null }

export default function Review({ units, period, periods, catalog, rules, account, onPeriodChange, onLogout }: Props) {
  const [tab, setTab] = useState<Tab>('nhac_nho')
  const [drawer, setDrawer] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const [exportTarget, setExportTarget] = useState<HTMLDivElement | null>(null)
  const [submissionCount, setSubmissionCount] = useState<{ periodId: string; count: number } | null>(null)
  const [rows, setRows] = useState<Row[]>([])
  const [open, setOpen] = useState<Unit | null>(null)
  const [fBieu, setFBieu] = useState('')
  const [fTT, setFTT] = useState('')
  const [onlyErrors, setOnlyErrors] = useState(false)
  const [loadedPeriod, setLoadedPeriod] = useState('')
  const [q, setQ] = useState('')
  const [ruleEdit, setRuleEdit] = useState<Record<string, Rule>>(rules)
  const [msg, setMsg] = useState('')

  const reportingUnits = useMemo(() => units.filter(u => u.bieu !== 'X'), [units])
  useEffect(() => {
    let current = true
    const ids = new Set(reportingUnits.map(unit => unit.id))
    void (async () => {
      const { data, error } = await supabase.from('tdk_reports').select('unit_id,trang_thai').eq('period_id', period.id)
      if (!current) return
      if (error) { setSubmissionCount(null); return }
      const count = new Set((data ?? []).filter(row => ids.has(row.unit_id)
        && ['da_nop', 'tra_lai', 'dat'].includes(row.trang_thai)).map(row => row.unit_id)).size
      setSubmissionCount({ periodId: period.id, count })
    })()
    return () => { current = false }
  }, [period.id, reportingUnits, open])
  useEffect(() => {
    if (!drawer) return
    closeButton.current?.focus()
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setDrawer(false); menuButton.current?.focus() }
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [drawer])

  const byId = useMemo(() => Object.fromEntries(units.map(u => [u.id, u])), [units])

  async function load() {
    const { data: reps } = await supabase.from('tdk_reports').select('id,unit_id,trang_thai,ngay_nop').eq('period_id', period.id)
    const ids = (reps ?? []).map(r => r.id)
    const acts = ids.length ? (await supabase.from('tdk_activities').select('report_id,loai_hd').in('report_id', ids)).data ?? [] : []
    const fs = ids.length ? (await supabase.from('tdk_findings').select('report_id,muc').in('report_id', ids)).data ?? [] : []
    const repByUnit = Object.fromEntries((reps ?? []).map(r => [r.unit_id, r]))
    setRows(reportingUnits.map(u => {
      const r = repByUnit[u.id]
      return {
        unit: u, parent: u.cap_tren ? byId[u.cap_tren]?.ten : undefined,
        trang_thai: r?.trang_thai ?? 'chua_lap', report_id: r?.id, ngay_nop: r?.ngay_nop ?? null,
        kt: acts.filter(a => a.report_id === r?.id && a.loai_hd === 'kiem_tra').length,
        gs: acts.filter(a => a.report_id === r?.id && a.loai_hd === 'giam_sat').length,
        loi: fs.filter(f => f.report_id === r?.id && f.muc === 'loi').length,
        cb: fs.filter(f => f.report_id === r?.id && f.muc === 'canh_bao').length,
      }
    }))
    setLoadedPeriod(period.id)
  }
  useEffect(() => { if (!open && tab === 'tong_hop') load() }, [period.id, open, tab]) // eslint-disable-line

  const UU_TIEN: Record<string, number> = { da_nop: 0, tra_lai: 1, nhap: 2, dat: 3, chua_lap: 4 }
  const priority = (row: Row) => row.trang_thai === 'da_nop' ? 0 : row.loi > 0 ? 1 : row.trang_thai === 'tra_lai' ? 2
    : row.trang_thai === 'nhap' ? 3 : row.trang_thai === 'dat' ? 4 : 5
  const shown = rows.filter(r =>
    (!onlyErrors || r.loi > 0) && (!fBieu || r.unit.bieu === fBieu) && (!fTT || r.trang_thai === fTT) &&
    (!q || (r.unit.ten + ' ' + (r.parent ?? '') + ' ' + r.unit.id).toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => priority(a) - priority(b) || UU_TIEN[a.trang_thai] - UU_TIEN[b.trang_thai] || (a.unit.stt ?? 0) - (b.unit.stt ?? 0))

  const groups = new Map<string | null, Row[]>()
  for (const row of shown) {
    const parent = row.unit.cap_tren ?? null
    const group = groups.get(parent)
    if (group) group.push(row)
    else groups.set(parent, [row])
  }
  const submitted = (row: Row) => ['da_nop', 'tra_lai', 'dat'].includes(row.trang_thai)
  const dem = (tt: string) => rows.filter(r => r.trang_thai === tt).length
  const returned = dem('tra_lai')

  async function exportExcel() {
    const ids = rows.filter(r => r.report_id).map(r => r.report_id!)
    const acts = ids.length ? (await supabase.from('tdk_activities').select('*').in('report_id', ids).order('stt')).data ?? [] : []
    const fs = ids.length ? (await supabase.from('tdk_findings').select('*').in('report_id', ids).order('id')).data ?? [] : []
    const bIds = rows.filter(r => r.unit.bieu === 'B' && r.report_id).map(r => r.report_id!)
    const bReports = bIds.length ? (await supabase.from('tdk_reports').select('*').in('id', bIds)).data ?? [] : []
    const bById = Object.fromEntries(bReports.map(r => [r.id, r]))
    const unitByRep = Object.fromEntries(rows.filter(r => r.report_id).map(r => [r.report_id!, r]))
    const cat = Object.fromEntries(catalog.map(c => [c.ma, c.ten]))
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows.map((r, i) => ({
      'STT': i + 1, 'Đơn vị': r.unit.ten, 'Cấp trên trực tiếp': r.parent ?? 'Đảng ủy phường', 'Biểu': r.unit.bieu,
      'Trạng thái': TRANG_THAI[r.trang_thai] ?? 'Chưa lập', 'Số cuộc kiểm tra': r.kt, 'Số cuộc giám sát': r.gs,
      'Số lỗi': r.loi, 'Số cảnh báo': r.cb,
      ...Object.fromEntries(ubktNumberFields.map(([key, label]) => [label, bById[r.report_id ?? '']?.[key] ?? null])),
    }))), 'Tổng hợp')
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(acts.map((a, i) => {
      const r = unitByRep[a.report_id]
      return {
        'STT': i + 1, 'Đơn vị': r?.unit.ten, 'Loại': a.loai_hd === 'kiem_tra' ? 'Kiểm tra' : 'Giám sát',
        'Hình thức': HINH_THUC[a.chu_the]?.[a.loai_hd]?.[a.hinh_thuc] ?? a.hinh_thuc,
        'Chủ thể': a.chu_the_cu_the ?? ({ cap_uy: 'Cấp ủy', ubkt: 'Ủy ban kiểm tra', tham_muu: 'Cơ quan tham mưu' } as Record<string, string>)[a.chu_the] ?? a.chu_the,
        'Nội dung': (a.noi_dung_ma ? cat[a.noi_dung_ma] + '. ' : '') + (a.noi_dung_mo_ta ?? ''),
        'Đối tượng': (DOI_TUONG[a.doi_tuong_loai] ?? '') + (a.doi_tuong_mo_ta ? ': ' + a.doi_tuong_mo_ta : ''),
        'Số đảng viên': a.so_dv, 'Số tổ chức đảng': a.so_to_chuc, 'Từ ngày': fmtDate(a.tu_ngay), 'Đến ngày': fmtDate(a.den_ngay),
        'Tốt': a.kq_tot, 'Hạn chế': a.kq_han_che, 'Vi phạm': a.kq_vi_pham, 'Xem xét kỷ luật': a.so_xem_xet_kl,
        'Thông báo số': a.tb_so, 'Kiến nghị': a.so_kien_nghi, 'Kiến nghị đã thực hiện': a.so_kn_da_th,
      }
    })), 'Chi tiết các cuộc')
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(fs.map((f, i) => ({
      'STT': i + 1, 'Đơn vị': unitByRep[f.report_id]?.unit.ten, 'Mã': f.rule_ma, 'Mức': MUC[f.muc], 'Nội dung': f.noi_dung,
      'Căn cứ': rules[f.rule_ma]?.can_cu_nguyen_van || rules[f.rule_ma]?.can_cu,
    }))), 'Lỗi, cảnh báo')
    XLSX.writeFile(wb, `Tong hop KTGS ${period.ten}.xlsx`)
  }

  async function saveRule(ma: string) {
    const r = ruleEdit[ma]
    const { error } = await supabase.from('tdk_rules').update({ can_cu_nguyen_van: r.can_cu_nguyen_van, bat: r.bat }).eq('ma', ma)
    setMsg(error ? error.message : 'Đã lưu ' + ma)
  }

  const sectionTitle = navigation.find(item => item.id === tab)?.title ?? navigation[0].title
  const title = open?.ten ?? sectionTitle
  const adjacent = (delta: number) => {
    if (!open) return
    const index = shown.findIndex(row => row.unit.id === open.id)
    const next = shown[index + delta]
    if (next) setOpen(next.unit)
  }
  return (
    <div className="dashboard">
      {drawer && <button className="drawer-backdrop" aria-label="Đóng thanh điều hướng" onClick={() => { setDrawer(false); menuButton.current?.focus() }} />}
      <aside className={'dashboard-sidebar' + (drawer ? ' open' : '')} id="dashboard-navigation">
        <div className="sidebar-heading">
          <Identity small />
          <button ref={closeButton} className="sidebar-close" aria-label="Đóng thanh điều hướng" onClick={() => { setDrawer(false); menuButton.current?.focus() }}><Icon name="close" /></button>
        </div>
        <nav aria-label="Điều hướng UBKT">
          <a className="dashboard-return" href="/"><Icon name="back" />Về Dashboard</a>
          {navigation.map(item => <div className="nav-group" key={item.id}>
            <div className="nav-label">{item.group}</div>
            <button aria-current={item.id === tab ? 'page' : undefined} onClick={() => {
              setTab(item.id)
              setOpen(null)
              setDrawer(false)
              window.scrollTo(0, 0)
            }}><span className="nav-icon"><Icon name={item.icon} /></span>{item.title}</button>
          </div>)}
        </nav>
        <div className="sidebar-account"><span>{account}</span>
          <button onClick={onLogout}><Icon name="logout" />Đăng xuất</button>
        </div>
      </aside>
      <div className="dashboard-workspace">
        <header className="dashboard-header">
          <button ref={menuButton} className="dashboard-menu" aria-label="Mở thanh điều hướng" aria-expanded={drawer}
            aria-controls="dashboard-navigation" onClick={() => setDrawer(v => !v)}><Icon name="menu" /></button>
          <div className="dashboard-title">
            <div className="breadcrumb">UBKT Tân Mỹ / {sectionTitle}</div>
            <h1>{title}</h1>
          </div>
          <div className="dashboard-tools">
            <select aria-label="Kỳ báo cáo" value={period.id} onChange={e => { setOpen(null); onPeriodChange(e.target.value) }}>
              {periods.map(p => <option key={p.id} value={p.id}>{p.ten}</option>)}
            </select>
            {submissionCount?.periodId === period.id && <span className="pill st-dat">Đã nộp {submissionCount.count}/{reportingUnits.length}</span>}
            {!open && tab === 'nhac_nho' && <div ref={setExportTarget} />}
            {!open && tab === 'tong_hop' && <button className="primary" disabled={loadedPeriod !== period.id} onClick={exportExcel}>
              <Icon name="export" />Xuất Excel
            </button>}
          </div>
        </header>
        <main className="dashboard-main">
          {open ? <ReportForm key={open.id + period.id} unit={open} period={period} catalog={catalog} rules={rules} mode="review"
            parentName={open.cap_tren ? byId[open.cap_tren]?.ten : undefined} onBack={() => setOpen(null)}
            onNavigate={delta => adjacent(delta)} canNavigate={{ previous: shown.findIndex(row => row.unit.id === open.id) > 0, next: shown.findIndex(row => row.unit.id === open.id) >= 0 && shown.findIndex(row => row.unit.id === open.id) < shown.length - 1 }} /> : <>
            {tab === 'nhac_nho' && <Reminders units={units} period={period} exportTarget={exportTarget} />}
            {tab === 'tong_hop' && (loadedPeriod !== period.id ? <Skeleton /> : <>
              {(() => {
                const tong = rows.length, nop = rows.filter(submitted).length
                const loi = rows.reduce((x, r) => x + r.loi, 0), cb = rows.reduce((x, r) => x + r.cb, 0)
                const coLoi = rows.filter(r => r.loi > 0).length
                const pct = (n: number) => (tong ? (n / tong) * 100 : 0)
                return (
                  <div className="board">
                    <Kpi className="big" label="Đã nộp" value={<>{nop}<small>/{tong}</small></>}>
                      <div className="bar"><i className="b-dat" style={{ width: pct(dem('dat')) + '%' }} /><i className="b-da_nop" style={{ width: pct(dem('da_nop')) + '%' }} /><i className="b-tra_lai" style={{ width: pct(dem('tra_lai')) + '%' }} /><i className="b-nhap" style={{ width: pct(dem('nhap')) + '%' }} /></div>
                    </Kpi>
                    <Kpi label="Chờ thẩm định" value={dem('da_nop')} active={fTT === 'da_nop'} onClick={() => setFTT(fTT === 'da_nop' ? '' : 'da_nop')} />
                    <Kpi className="danger" label="Trả lại" value={returned} active={fTT === 'tra_lai'} onClick={() => setFTT(fTT === 'tra_lai' ? '' : 'tra_lai')} />
                    <Kpi className="danger" label="Có lỗi" value={loi} active={onlyErrors} onClick={() => setOnlyErrors(!onlyErrors)}><div className="kpi-sub">ở {coLoi} đơn vị</div></Kpi>
                    <Kpi className="warn" label="Có cảnh báo" value={cb} />
                  </div>
                )
              })()}
              <Section title="Theo biểu">
                <div className="by-form">
                  {['A', 'B', 'C', 'D', 'E'].map(bieu => {
                    const entries = rows.filter(r => r.unit.bieu === bieu)
                    return <div key={bieu}>
                      <strong>Biểu {bieu}</strong>
                      <div>{entries.length} đơn vị</div>
                      <div className="mini-progress"><i style={{ width: (entries.length ? entries.filter(submitted).length / entries.length * 100 : 0) + '%' }} /></div>
                      <div>{entries.filter(submitted).length}/{entries.length} đã nộp{entries.filter(r => r.loi > 0).length ? <span className="badge red">{entries.filter(r => r.loi > 0).length} lỗi</span> : null}</div>
                    </div>
                  })}
                </div>
              </Section>
              <div className="filters">
                <input aria-label="Tìm đơn vị" placeholder="⌕  Tìm đơn vị" value={q} onChange={e => setQ(e.target.value)} />
                <select value={fBieu} onChange={e => setFBieu(e.target.value)}>
                  <option value="">Tất cả biểu</option>
                  <option value="A">A – Chi bộ</option><option value="B">B – Đảng ủy trực thuộc</option>
                  <option value="C">C – Cơ quan tham mưu</option><option value="D">D – HĐND</option><option value="E">E – MTTQ</option>
                </select>
                <select value={fTT} onChange={e => setFTT(e.target.value)}>
                  <option value="">Tất cả trạng thái</option><option value="chua_lap">Chưa lập</option>
                  {Object.entries(TRANG_THAI).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
                <label className="check">
                  <input type="checkbox" checked={onlyErrors} onChange={e => setOnlyErrors(e.target.checked)} />
                  Chỉ đơn vị có lỗi
                </label>
                <span className="sub filter-count">{shown.length} kết quả</span>
              </div>
              {shown.length === 0 && <p className="empty">Không có đơn vị phù hợp.</p>}
              {Array.from(groups, ([parent, group]) => (
                <details className="unit-group" key={parent ?? ''} open={shown.length < 30 || !parent || group.some(submitted)}>
                  <summary>{group[0]?.parent ?? 'Đảng ủy phường'} <span className="count">{group.length}</span></summary>
                  <div className="table-scroll">
              <table className="tbl">
                <thead><tr><th>STT</th><th>Đơn vị</th><th>Biểu</th><th>Trạng thái</th><th className="num">Kiểm tra</th><th className="num">Giám sát</th><th className="num">Lỗi</th><th className="num">Cảnh báo</th><th>Ngày nộp</th><th></th></tr></thead>
                <tbody>
                  {group.map(r => (
                    <tr key={r.unit.id} className="clickable" onClick={() => setOpen(r.unit)}>
                      <td>{shown.indexOf(r) + 1}</td>
                      <td><div className="uname">{r.unit.ten}</div>{r.parent && <div className="sub">{r.parent}</div>}</td>
                      <td><span className="bieu">{r.unit.bieu}</span></td>
                      <td><StatusPill status={r.trang_thai} /></td>
                      <td className="num">{r.kt}</td><td className="num">{r.gs}</td>
                      <td className="num">{r.loi ? <span className="badge red">{r.loi}</span> : <span className="zero">0</span>}</td>
                      <td className="num">{r.cb ? <span className="badge amber">{r.cb}</span> : <span className="zero">0</span>}</td>
                      <td>{r.ngay_nop ? fmtDate(r.ngay_nop) : <span className="zero">Chưa nộp</span>}</td>
                      <td className="go"><button className="link" aria-label={'Xem báo cáo của ' + r.unit.ten} onClick={e => { e.stopPropagation(); setOpen(r.unit) }}>›</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
                  </div>
                </details>
              ))}
            </>)}
            {tab === 'quy_tac' && (
              <section aria-label="Danh sách quy tắc và căn cứ">
                <h2 className="section-title">Quy tắc và căn cứ</h2>
                <p className="muted">Dán nguyên văn Điều, Khoản, Điểm vào ô "Căn cứ nguyên văn". Bảng điều hành của UBKT sẽ hiển thị nguyên văn thay cho căn cứ tóm tắt.</p>
                {msg && <div className="alert ok">{msg}</div>}
                {Object.values(ruleEdit).map(r => (
                  <div className="card rule-card" key={r.ma}>
                    <div className="card-head"><strong className="rule-badge">{r.ma}</strong><strong>{r.mo_ta}</strong><span className="muted">{MUC[r.muc]} · Áp dụng: {r.ap_dung}</span></div>
                    <p className="small">Căn cứ tóm tắt: {r.can_cu}</p>
                    <textarea rows={3} value={r.can_cu_nguyen_van ?? ''} placeholder="Căn cứ nguyên văn"
                      onChange={e => setRuleEdit({ ...ruleEdit, [r.ma]: { ...r, can_cu_nguyen_van: e.target.value || null } })} />
                    <label className="check"><input type="checkbox" checked={r.bat}
                      onChange={e => setRuleEdit({ ...ruleEdit, [r.ma]: { ...r, bat: e.target.checked } })} /> Đang áp dụng</label>
                    <button onClick={() => saveRule(r.ma)}>Lưu</button>
                  </div>
                ))}
              </section>
            )}
          </>}
        </main>
      </div>
    </div>
  )
}
