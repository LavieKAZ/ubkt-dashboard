// Bảng điều hành UBKT cho kỳ tháng: tình hình nhập liệu, thẩm định, số liệu lũy kế, xuất tệp nộp UBKT Thành ủy.
import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase, fmtDate, fmtDateTime } from '../lib'
import type { Period, Unit } from '../lib'
import { Kpi, Section, Skeleton } from '../ui'
import { Icon, Identity } from '../Identity'
import MucThang from './MucThang'
import type { BangSo, Muc } from './mau'
import { COT_SO, MAU, ngayISO, o, quySoLieu, tongCong } from './mau'
import { docTepDauKy, taiVe, taoTepNop, TEN_DON_VI_THANH_UY } from './xuatTep'
import type { DauKy } from './xuatTep'

type Props = { units: Unit[]; period: Period; periods: Period[]; account: string; onPeriodChange: (id: string) => void; onLogout: () => void }
type BaoCao = {
  id: string; unit_id: string; trang_thai: 'da_nop' | 'tra_lai' | 'dat'; khong_phat_sinh: boolean; ton: Record<string, number>
  nguoi_nop: string | null; chuc_vu_nguoi_nop: string | null; dien_thoai_nguoi_nop: string | null; ngay_nop: string
  so_lan_nop: number; ly_do_tra_lai: string | null; nguoi_duyet: string | null; ngay_duyet: string | null
}
type MucDb = { id: string; bao_cao_id: string; loai: string; mo_ta: string | null; so_vb: string | null; ngay_vb: string | null; so_lieu: Record<string, number>; thong_tin: Record<string, string | number | boolean>; stt: number }
type Row = { unit: Unit; parent?: string; bc?: BaoCao; so_muc: number; so_nx: number }

const TRANG_THAI: Record<string, string> = { chua_nop: 'Chưa nộp', da_nop: 'Đã nộp, chờ thẩm định', tra_lai: 'Trả lại, cần bổ sung', dat: 'Đã thẩm định' }
const navigation = [
  { id: 'nhap_lieu', group: 'Thẩm định', title: 'Tình hình nhập liệu', icon: 'list' },
  { id: 'dang_uy', group: 'Thẩm định', title: 'Báo cáo của Đảng ủy phường', icon: 'summary' },
  { id: 'luy_ke', group: 'Tổng hợp', title: 'Số liệu nộp UBKT Thành ủy', icon: 'export' },
] as const
type Tab = (typeof navigation)[number]['id']

const veMuc = (m: MucDb): Muc => ({
  _key: m.id, loai: m.loai, mo_ta: m.mo_ta ?? '', so_vb: m.so_vb ?? '', ngay_vb: fmtDate(m.ngay_vb),
  so_lieu: m.so_lieu ?? {}, thong_tin: m.thong_tin ?? {},
})

export default function MonthlyReview({ units, period, periods, account, onPeriodChange, onLogout }: Props) {
  const [tab, setTab] = useState<Tab>('nhap_lieu')
  const [drawer, setDrawer] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  const [rows, setRows] = useState<Row[] | null>(null)
  const [open, setOpen] = useState<Unit | null>(null)
  const [fTT, setFTT] = useState('')
  const [q, setQ] = useState('')
  const [tick, setTick] = useState(0)
  const nam = Number(period.tu_ngay.slice(0, 4))
  const thang = Number(period.tu_ngay.slice(5, 7))
  const byId = useMemo(() => Object.fromEntries(units.map(u => [u.id, u])), [units])
  const donVi = useMemo(() => units.filter(u => ['A', 'B', 'X'].includes(u.bieu)), [units])

  useEffect(() => {
    let active = true
    setRows(null)
    void (async () => {
      const { data: bcs } = await supabase.from('tdk_tk_bao_cao').select('*').eq('period_id', period.id)
      const ids = (bcs ?? []).map(b => b.id)
      const mucs = ids.length ? (await supabase.from('tdk_tk_muc').select('bao_cao_id').in('bao_cao_id', ids)).data ?? [] : []
      const nxs = ids.length ? (await supabase.from('tdk_tk_nhan_xet').select('bao_cao_id').in('bao_cao_id', ids)).data ?? [] : []
      if (!active) return
      const byUnit = Object.fromEntries(((bcs ?? []) as BaoCao[]).map(b => [b.unit_id, b]))
      setRows(donVi.map(u => {
        const bc = byUnit[u.id]
        return { unit: u, parent: u.cap_tren ? byId[u.cap_tren]?.ten : undefined, bc,
          so_muc: mucs.filter(m => m.bao_cao_id === bc?.id).length, so_nx: nxs.filter(n => n.bao_cao_id === bc?.id).length }
      }))
    })()
    return () => { active = false }
  }, [period.id, donVi, byId, tick])

  const tt = (r: Row) => r.bc?.trang_thai ?? 'chua_nop'
  const dem = (s: string) => (rows ?? []).filter(r => tt(r) === s).length
  const shown = (rows ?? []).filter(r => r.unit.bieu !== 'X' && (!fTT || tt(r) === fTT)
    && (!q || (r.unit.ten + ' ' + (r.parent ?? '')).toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => ['da_nop', 'tra_lai', 'chua_nop', 'dat'].indexOf(tt(a)) - ['da_nop', 'tra_lai', 'chua_nop', 'dat'].indexOf(tt(b)) || (a.unit.stt ?? 0) - (b.unit.stt ?? 0))
  const nhom = [
    { ten: 'Chi bộ trực thuộc Đảng ủy phường', ds: shown.filter(r => r.unit.bieu === 'A' && !r.unit.cap_tren) },
    { ten: 'Đảng bộ cơ sở trực thuộc', ds: shown.filter(r => r.unit.bieu === 'B') },
    { ten: 'Chi bộ trực thuộc đảng ủy cơ sở', ds: shown.filter(r => r.unit.bieu === 'A' && r.unit.cap_tren) },
  ].filter(g => g.ds.length)
  const tong = (rows ?? []).filter(r => r.unit.bieu !== 'X').length
  const daNop = (rows ?? []).filter(r => r.unit.bieu !== 'X' && r.bc).length

  const sectionTitle = navigation.find(n => n.id === tab)!.title
  const adjacent = (delta: number) => {
    if (!open) return
    const i = shown.findIndex(r => r.unit.id === open.id)
    if (shown[i + delta]) setOpen(shown[i + delta].unit)
  }

  return <div className="dashboard">
    {drawer && <button className="drawer-backdrop" aria-label="Đóng thanh điều hướng" onClick={() => setDrawer(false)} />}
    <aside className={'dashboard-sidebar' + (drawer ? ' open' : '')} id="dashboard-navigation">
      <div className="sidebar-heading"><Identity small />
        <button className="sidebar-close" aria-label="Đóng thanh điều hướng" onClick={() => setDrawer(false)}><Icon name="close" /></button></div>
      <nav aria-label="Điều hướng UBKT">
        <a className="dashboard-return" href="/"><Icon name="back" />Về Dashboard</a>
        {navigation.map((item, i) => <div className="nav-group" key={item.id}>
          {(i === 0 || navigation[i - 1].group !== item.group) && <div className="nav-label">{item.group}</div>}
          <button aria-current={item.id === tab ? 'page' : undefined} onClick={() => { setTab(item.id); setOpen(null); setDrawer(false); window.scrollTo(0, 0) }}>
            <span className="nav-icon"><Icon name={item.icon} /></span>{item.title}</button>
        </div>)}
      </nav>
      <div className="sidebar-account"><span>{account}</span><button onClick={onLogout}><Icon name="logout" />Đăng xuất</button></div>
    </aside>
    <div className="dashboard-workspace">
      <header className="dashboard-header">
        <button ref={menuButton} className="dashboard-menu" aria-label="Mở thanh điều hướng" aria-expanded={drawer}
          aria-controls="dashboard-navigation" onClick={() => setDrawer(v => !v)}><Icon name="menu" /></button>
        <div className="dashboard-title">
          <div className="breadcrumb">UBKT Tân Mỹ / {sectionTitle}</div>
          <h1>{open ? open.ten : sectionTitle}</h1>
        </div>
        <div className="dashboard-tools">
          <select aria-label="Kỳ báo cáo" value={period.id} onChange={e => { setOpen(null); onPeriodChange(e.target.value) }}>
            {periods.map(p => <option key={p.id} value={p.id}>{p.ten}</option>)}
          </select>
          {rows && <span className="pill st-dat">Đã nộp {daNop}/{tong}</span>}
        </div>
      </header>
      <main className="dashboard-main">
        {open ? <ChiTiet key={open.id} unit={open} parent={open.cap_tren ? byId[open.cap_tren]?.ten : undefined} period={period}
          onBack={() => { setOpen(null); setTick(t => t + 1) }} onNavigate={adjacent}
          canNavigate={{ previous: shown.findIndex(r => r.unit.id === open.id) > 0, next: shown.findIndex(r => r.unit.id === open.id) < shown.length - 1 }} />
          : tab === 'nhap_lieu' ? (!rows ? <Skeleton /> : <>
            <div className="board">
              <Kpi className="big" label="Đã nộp" value={<>{daNop}<small>/{tong}</small></>} />
              <Kpi label="Chờ thẩm định" value={dem('da_nop')} active={fTT === 'da_nop'} onClick={() => setFTT(fTT === 'da_nop' ? '' : 'da_nop')} />
              <Kpi className="danger" label="Trả lại" value={dem('tra_lai')} active={fTT === 'tra_lai'} onClick={() => setFTT(fTT === 'tra_lai' ? '' : 'tra_lai')} />
              <Kpi label="Đã thẩm định" value={dem('dat')} active={fTT === 'dat'} onClick={() => setFTT(fTT === 'dat' ? '' : 'dat')} />
              <Kpi className="warn" label="Chưa nộp" value={(rows ?? []).filter(r => r.unit.bieu !== 'X' && !r.bc).length}
                active={fTT === 'chua_nop'} onClick={() => setFTT(fTT === 'chua_nop' ? '' : 'chua_nop')} />
            </div>
            <div className="filters">
              <input aria-label="Tìm đơn vị" placeholder="⌕  Tìm đơn vị" value={q} onChange={e => setQ(e.target.value)} />
              <select aria-label="Trạng thái" value={fTT} onChange={e => setFTT(e.target.value)}>
                <option value="">Tất cả trạng thái</option>
                {Object.entries(TRANG_THAI).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <span className="sub filter-count">{shown.length} đơn vị</span>
            </div>
            {nhom.map(g => <details className="unit-group" key={g.ten} open>
              <summary>{g.ten} <span className="count">{g.ds.length}</span></summary>
              <div className="table-scroll"><table className="tbl">
                <thead><tr><th>STT</th><th>Đơn vị</th><th>Trạng thái</th><th className="num">Số mục khai</th><th className="num">Cần xem xét</th><th>Ngày nộp</th><th></th></tr></thead>
                <tbody>{g.ds.map((r, i) => <tr key={r.unit.id} className="clickable" onClick={() => setOpen(r.unit)}>
                  <td>{i + 1}</td>
                  <td><div className="uname">{r.unit.ten}</div>{r.parent && <div className="sub">{r.parent}</div>}</td>
                  <td><span className={'pill st-' + (r.bc ? r.bc.trang_thai : 'chua_lap')}>{TRANG_THAI[tt(r)]}</span></td>
                  <td className="num">{r.bc ? (r.bc.khong_phat_sinh ? 'Không phát sinh' : r.so_muc) : ''}</td>
                  <td className="num">{r.so_nx ? <span className="badge amber">{r.so_nx}</span> : <span className="zero">0</span>}</td>
                  <td>{r.bc ? fmtDate(r.bc.ngay_nop) : <span className="zero">Chưa nộp</span>}</td>
                  <td className="go"><button className="link" aria-label={'Xem báo cáo của ' + r.unit.ten}
                    onClick={e => { e.stopPropagation(); setOpen(r.unit) }}>›</button></td>
                </tr>)}</tbody>
              </table></div>
            </details>)}
            {!nhom.length && <p className="empty">Không có đơn vị phù hợp.</p>}
          </>)
          : tab === 'dang_uy' ? <BaoCaoDangUy units={units} period={period} account={account}
            bc={rows?.find(r => r.unit.bieu === 'X')?.bc} onSaved={() => setTick(t => t + 1)} />
          : <LuyKe nam={nam} thang={thang} period={period} rows={rows} />}
      </main>
    </div>
  </div>
}

function ChiTiet({ unit, parent, period, onBack, onNavigate, canNavigate }: {
  unit: Unit; parent?: string; period: Period; onBack: () => void; onNavigate: (d: number) => void; canNavigate: { previous: boolean; next: boolean }
}) {
  const [bc, setBc] = useState<BaoCao | null | undefined>(undefined)
  const [muc, setMuc] = useState<Muc[]>([])
  const [nx, setNx] = useState<{ muc_id: string | null; noi_dung: string }[]>([])
  const [lyDo, setLyDo] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function load() {
    const { data } = await supabase.from('tdk_tk_bao_cao').select('*').eq('period_id', period.id).eq('unit_id', unit.id).maybeSingle()
    const b = data as BaoCao | null
    setBc(b)
    setLyDo(b?.ly_do_tra_lai ?? '')
    if (!b) return
    const [m, n] = await Promise.all([
      supabase.from('tdk_tk_muc').select('*').eq('bao_cao_id', b.id).order('stt'),
      supabase.from('tdk_tk_nhan_xet').select('muc_id,noi_dung').eq('bao_cao_id', b.id).order('id'),
    ])
    setMuc(((m.data ?? []) as MucDb[]).map(veMuc))
    setNx((n.data ?? []) as { muc_id: string | null; noi_dung: string }[])
  }
  useEffect(() => { void load() }, [unit.id, period.id]) // eslint-disable-line

  async function xacNhan(dat: boolean) {
    if (!bc || busy) return
    if (!dat && lyDo.trim().length < 3) { setMsg('Vui lòng nhập lý do trả lại.'); return }
    setBusy(true); setMsg('')
    const { error } = await supabase.rpc('tdk_tk_xac_nhan', { p_id: bc.id, p_dat: dat, p_ly_do: dat ? null : lyDo.trim() })
    setBusy(false)
    if (error) { setMsg(error.message); return }
    setMsg(dat ? 'Đã xác nhận báo cáo.' : 'Đã trả lại đơn vị.')
    await load()
  }

  const nhanXet: Record<string, string[]> = {}
  for (const x of nx) if (x.muc_id) (nhanXet[x.muc_id] ??= []).push(x.noi_dung)
  const chung = nx.filter(x => !x.muc_id)

  return <div className="review tk-chi-tiet">
    <div className="review-header">
      <button className="link back" title="Về danh sách đơn vị" aria-label="Về danh sách đơn vị" onClick={onBack}>←</button>
      <div className="review-switcher">
        <button disabled={!canNavigate.previous} onClick={() => onNavigate(-1)}>Đơn vị trước</button>
        <button disabled={!canNavigate.next} onClick={() => onNavigate(1)}>Đơn vị sau</button>
      </div>
    </div>
    {parent && <p className="sub">{parent}</p>}
    {bc === undefined ? <Skeleton /> : !bc ? <p className="empty">Đơn vị chưa nộp báo cáo tháng này.</p> : <>
      <dl className="facts">
        <div><dt>Trạng thái</dt><dd><span className={'pill st-' + bc.trang_thai}>{TRANG_THAI[bc.trang_thai]}</span></dd></div>
        <div><dt>Người nộp</dt><dd>{bc.nguoi_nop}{bc.chuc_vu_nguoi_nop ? ', ' + bc.chuc_vu_nguoi_nop : ''}{bc.dien_thoai_nguoi_nop ? ' · ' + bc.dien_thoai_nguoi_nop : ''}</dd></div>
        <div><dt>Giờ nộp</dt><dd>{fmtDateTime(bc.ngay_nop)}{bc.so_lan_nop > 1 ? ` (lần ${bc.so_lan_nop})` : ''}</dd></div>
        {bc.nguoi_duyet && <div><dt>Người thẩm định</dt><dd>{bc.nguoi_duyet} · {fmtDateTime(bc.ngay_duyet)}</dd></div>}
      </dl>
      {chung.length > 0 && <ul className="tk-nhan-xet">{chung.map((x, i) => <li key={i}>{x.noi_dung}</li>)}</ul>}
      {bc.khong_phat_sinh ? <p className="empty">Đơn vị báo cáo không phát sinh trong tháng.</p> : <>
        <Section title={'I. ' + 'Kiểm tra, giám sát của cấp ủy các cấp và chi bộ'}>
          <MucThang bieu={unit.bieu} phan="I" muc={muc} readOnly nhanXet={nhanXet} />
        </Section>
        {unit.bieu !== 'A' && <Section title={'II. ' + 'Kiểm tra, giám sát của UBKT các cấp'}>
          <MucThang bieu={unit.bieu} phan="II" muc={muc} readOnly nhanXet={nhanXet} />
          {bc.ton?.dv_phai_ke_khai != null && <dl className="facts"><div><dt>{MAU.dong.find(d => d.dong === 199)?.noi_dung.trim()}</dt><dd>{bc.ton.dv_phai_ke_khai}</dd></div></dl>}
        </Section>}
      </>}
      <Section title="Thẩm định">
        <label className="tk-ly-do"><span>Lý do trả lại</span>
          <textarea rows={3} maxLength={1000} value={lyDo} disabled={busy} onChange={e => { setLyDo(e.target.value); setMsg('') }} /></label>
        {msg && <p className={'alert ' + (/Đã/.test(msg) ? 'ok' : 'err')} role="status">{msg}</p>}
        <div className="actions">
          <button className="primary" disabled={busy || bc.trang_thai === 'dat'} onClick={() => xacNhan(true)}><Icon name="check" />Xác nhận đạt</button>
          <button disabled={busy} onClick={() => xacNhan(false)}>Trả lại đơn vị</button>
        </div>
      </Section>
    </>}
  </div>
}

function BaoCaoDangUy({ units, period, account, bc, onSaved }: { units: Unit[]; period: Period; account: string; bc?: BaoCao; onSaved: () => void }) {
  const unit = units.find(u => u.bieu === 'X')
  const [muc, setMuc] = useState<Muc[] | null>(null)
  const [keKhai, setKeKhai] = useState<number | null>(null)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let active = true
    void (async () => {
      if (!bc) { setMuc([]); setKeKhai(null); return }
      const { data } = await supabase.from('tdk_tk_muc').select('*').eq('bao_cao_id', bc.id).order('stt')
      if (!active) return
      setMuc(((data ?? []) as MucDb[]).map(veMuc))
      setKeKhai(bc.ton?.dv_phai_ke_khai ?? null)
    })()
    return () => { active = false }
  }, [bc?.id]) // eslint-disable-line
  if (!unit) return <p className="empty">Chưa có đơn vị Ủy ban Kiểm tra trong danh mục.</p>
  if (!muc) return <Skeleton />
  const khoa = bc?.trang_thai === 'dat'

  async function luu() {
    if (busy || !unit || !muc) return
    const sai = muc.find(m => m.ngay_vb.trim() && !ngayISO(m.ngay_vb))
    if (sai) { setMsg('Ngày văn bản ghi theo dạng dd/mm/yyyy.'); return }
    setBusy(true); setMsg('')
    const { error } = await supabase.rpc('tdk_nop_thang', { p: {
      period_id: period.id, unit_id: unit.id, nguoi_nop: { ho_ten: account, chuc_vu: 'Cán bộ Ủy ban Kiểm tra' },
      ton: keKhai == null ? {} : { dv_phai_ke_khai: keKhai },
      muc: muc.filter(m => Object.values(quySoLieu(m)).some(v => v > 0)).map(m => ({
        loai: m.loai, mo_ta: m.mo_ta, so_vb: m.so_vb, ngay_vb: ngayISO(m.ngay_vb), so_lieu: quySoLieu(m), thong_tin: m.thong_tin,
      })),
    } })
    setBusy(false)
    if (error) { setMsg(error.message); return }
    setMsg('Đã lưu báo cáo. Vào Tình hình nhập liệu để xác nhận.')
    onSaved()
  }

  return <div className="tk-dang-uy">
    <Section title={'I. Kiểm tra, giám sát của cấp ủy các cấp và chi bộ'}>
      <MucThang bieu="X" phan="I" muc={muc} readOnly={khoa} onChange={setMuc} />
    </Section>
    <Section title={'II. Kiểm tra, giám sát của UBKT các cấp'}>
      <MucThang bieu="X" phan="II" muc={muc} readOnly={khoa} onChange={setMuc} />
      <label className="tk-o"><span>{MAU.dong.find(d => d.dong === 199)?.noi_dung.trim()}</span>
        <input type="number" min={0} disabled={khoa} value={keKhai ?? ''} onChange={e => setKeKhai(e.target.value === '' ? null : Math.max(0, Math.trunc(Number(e.target.value))))} /></label>
    </Section>
    {msg && <p className={'alert ' + (/Đã lưu/.test(msg) ? 'ok' : 'err')} role="status">{msg}</p>}
    {!khoa && <div className="actions"><button className="primary" disabled={busy} onClick={luu}><Icon name="check" />Lưu báo cáo</button></div>}
  </div>
}

function LuyKe({ nam, thang, period, rows }: { nam: number; thang: number; period: Period; rows: Row[] | null }) {
  const [bang, setBang] = useState<BangSo | null>(null)
  const [dauKy, setDauKy] = useState<{ den_thang: number; so: number } | null>(null)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [doc, setDoc] = useState<{ ten: string; rows: DauKy[] } | null>(null)
  const [denThang, setDenThang] = useState(Math.max(0, thang - 1))
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let active = true
    setBang(null)
    void (async () => {
      const [lk, dk] = await Promise.all([
        supabase.rpc('tdk_tk_luy_ke', { p_nam: nam, p_thang: thang }),
        supabase.from('tdk_tk_dau_ky').select('den_thang,gia_tri').eq('nam', nam),
      ])
      if (!active) return
      if (lk.error) { setMsg('Chưa tải được số liệu. Vui lòng tải lại trang.'); return }
      const b: BangSo = {}
      for (const r of (lk.data ?? []) as { dong: number; cot: string; gia_tri: number }[]) b[o(r.dong, r.cot)] = Number(r.gia_tri)
      setBang(b)
      const d = (dk.data ?? []) as { den_thang: number; gia_tri: number }[]
      setDauKy(d.length ? { den_thang: d[0].den_thang, so: d.filter(x => Number(x.gia_tri) > 0).length } : null)
    })()
    return () => { active = false }
  }, [nam, thang, tick])

  const chuaDuyet = (rows ?? []).filter(r => r.bc && r.bc.trang_thai !== 'dat').length
  const dauKyCu = dauKy && dauKy.den_thang >= thang

  // Đối chiếu số tổng hợp theo từng cột: "trong đó" không lớn hơn số tổng.
  const doiChieu = useMemo(() => {
    if (!bang) return []
    const out: string[] = []
    for (const l of MAU.loai) {
      const dong = (k: string) => l.nhom.flatMap(n => n.truong).find(t => t.khoa === k)!.dong
      for (const [con, cha] of l.le) for (const c of ['F', 'G', 'H', 'I', 'J']) {
        const a = bang[o(dong(con), c)] ?? 0, b = bang[o(dong(cha), c)] ?? 0
        if (a > b) out.push(`Cột ${c}, dòng ${dong(con)} (${l.ten}): "${MAU.dong.find(d => d.dong === dong(con))!.noi_dung.trim()}" (${a}) lớn hơn dòng ${dong(cha)} (${b}).`)
      }
    }
    return out
  }, [bang])

  async function xuat() {
    if (!bang || busy) return
    setBusy(true); setMsg('')
    try {
      const blob = await taoTepNop(bang)
      taiVe(blob, `UBKT ${TEN_DON_VI_THANH_UY} - Thang ${String(thang).padStart(2, '0')}-${nam}.xlsx`)
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Chưa xuất được tệp.')
    } finally { setBusy(false) }
  }
  async function chonTep(file: File | undefined) {
    if (!file) return
    setMsg('')
    try { setDoc({ ten: file.name, rows: await docTepDauKy(file) }) }
    catch (e) { setDoc(null); setMsg(e instanceof Error ? e.message : 'Chưa đọc được tệp.') }
  }
  async function luuDauKy() {
    if (!doc || busy) return
    setBusy(true); setMsg('')
    const { error } = await supabase.rpc('tdk_tk_luu_dau_ky', { p_nam: nam, p_den_thang: denThang, p_rows: doc.rows })
    setBusy(false)
    if (error) { setMsg(error.message); return }
    setDoc(null)
    setMsg('Đã lưu số liệu đầu kỳ.')
    setTick(t => t + 1)
  }

  return <div className="tk-luy-ke">
    <div className="board">
      <Kpi className="big" label="Đã thẩm định" value={<>{(rows ?? []).filter(r => r.unit.bieu !== 'X' && r.bc?.trang_thai === 'dat').length}<small>/{(rows ?? []).filter(r => r.unit.bieu !== 'X').length}</small></>} />
      <Kpi label="Báo cáo chưa thẩm định" value={chuaDuyet} className={chuaDuyet ? 'warn' : ''} />
      <Kpi label="Số liệu đầu kỳ" value={dauKy ? (dauKy.den_thang ? 'Tháng ' + dauKy.den_thang : 'Từ tháng 1') : 'Chưa nhập'} className={dauKy ? '' : 'warn'} />
      <Kpi label="Cần đối chiếu" value={doiChieu.length} className={doiChieu.length ? 'danger' : ''} />
    </div>
    <Section title="Xuất tệp nộp UBKT Thành ủy">
      <div className="actions">
        <button className="primary" disabled={!bang || busy || Boolean(dauKyCu)} onClick={xuat}><Icon name="export" />Xuất tệp nộp UBKT Thành ủy</button>
      </div>
      {dauKyCu && <p className="alert err">Số liệu đầu kỳ đã tính đến tháng {dauKy!.den_thang}; chọn kỳ sau tháng này để xuất.</p>}
    </Section>
    <Section title="Số liệu đầu kỳ">
      <div className="tk-dau-ky">
        <label className="tk-o"><span>Tệp đã nộp UBKT Thành ủy (tháng trước)</span>
          <input type="file" accept=".xlsx,.xls" onChange={e => { void chonTep(e.target.files?.[0]); e.target.value = '' }} /></label>
        <label className="tk-o"><span>Số liệu lũy kế đến hết tháng</span>
          <select value={denThang} onChange={e => setDenThang(Number(e.target.value))}>
            {Array.from({ length: thang }, (_, i) => i).map(i => <option key={i} value={i}>{i === 0 ? 'Chưa có (bắt đầu từ tháng 1)' : 'Tháng ' + i}</option>)}
          </select></label>
      </div>
      {doc && <div className="actions">
        <span className="sub">{doc.ten}: {doc.rows.length} ô có số liệu.</span>
        <button className="primary" disabled={busy} onClick={luuDauKy}>Lưu số liệu đầu kỳ</button>
        <button disabled={busy} onClick={() => setDoc(null)}>Hủy</button>
      </div>}
      {!doc && denThang === 0 && !dauKy && <div className="actions">
        <button disabled={busy} onClick={() => { setDoc({ ten: 'Không có số liệu đầu kỳ', rows: [] }) }}>Bắt đầu từ tháng 1</button></div>}
    </Section>
    {msg && <p className={'alert ' + (/^Đã/.test(msg) ? 'ok' : 'err')} role="status">{msg}</p>}
    {doiChieu.length > 0 && <Section title="Cần đối chiếu"><ul className="tk-nhan-xet">{doiChieu.map((x, i) => <li key={i}>{x}</li>)}</ul></Section>}
    <Section title={'Biểu thống kê (lũy kế đến hết ' + period.ten.toLowerCase() + ')'}>
      {!bang ? <Skeleton /> : <div className="table-scroll"><table className="tbl tk-bieu">
        <thead>
          <tr><th rowSpan={2}>TT</th><th rowSpan={2}>Nội dung</th><th rowSpan={2} className="num">Tổng cộng</th>
            <th rowSpan={2} className="num">Cấp trung ương</th><th rowSpan={2} className="num">Cấp tỉnh và tương đương</th>
            <th rowSpan={2} className="num">{MAU.cot.F}</th><th colSpan={4}>Cấp cơ sở</th></tr>
          <tr>{(['G', 'H', 'I', 'J'] as const).map(c => <th key={c} className="num">{MAU.cot[c]}</th>)}</tr>
        </thead>
        <tbody>{MAU.dong.map(d => <tr key={d.dong} className={d.du_lieu ? '' : 'tk-tieu-de'}>
          <td>{d.tt}</td><td className="tk-nd">{d.noi_dung}</td>
          {d.du_lieu ? <><td className="num"><strong>{fmt(tongCong(bang, d.dong))}</strong></td>
            {COT_SO.map(c => <td key={c} className="num">{fmt(bang[o(d.dong, c)] ?? 0)}</td>)}</>
            : <td colSpan={8} />}
        </tr>)}</tbody>
      </table></div>}
    </Section>
  </div>
}

const fmt = (n: number) => (n ? n.toLocaleString('vi-VN') : '0')
