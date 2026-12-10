import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './Identity'
import * as XLSX from 'xlsx'
import type { Period, Unit } from './lib'
import { supabase } from './lib'
import { Skeleton } from './ui'

type Reminder = { rule_ma: string; mo_ta: string; muc: string; so_don_vi: number; don_vi: string }
type MissingGroup = { title: string; names: string[] }
type Group = { title: string; sheet: string; entries: Reminder[]; missing?: MissingGroup[] }
const headers = ['STT', 'Nội dung', 'Số đơn vị', 'Đơn vị']

export default function Reminders({ units, period, exportTarget }: { units: Unit[]; period: Period; exportTarget: HTMLDivElement | null }) {
  const [groups, setGroups] = useState<Group[] | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true
    setGroups(null)
    setError('')
    setMessage('')
    async function load() {
      try {
        const [list, reports] = await Promise.all([
          supabase.from('tdk_tong_hop_nhac_nho').select('rule_ma,mo_ta,muc,so_don_vi,don_vi').eq('period_id', period.id).order('rule_ma'),
          supabase.from('tdk_reports').select('unit_id,trang_thai').eq('period_id', period.id),
        ])
        if (list.error || reports.error) throw new Error()
        if (!active) return
        const entries = (list.data ?? []) as Reminder[]
        const submitted = new Set((reports.data ?? []).filter(r => ['da_nop', 'tra_lai', 'dat'].includes(r.trang_thai)).map(r => r.unit_id))
        const names = new Map(units.map(u => [u.id, u.ten]))
        const pendingUnits = units.filter(u => u.bieu !== 'X' && !submitted.has(u.id))
        const missing = new Map<string, string[]>()
        pendingUnits.forEach(u => {
          const title = u.cap_tren && names.has(u.cap_tren) ? names.get(u.cap_tren)! : 'Đảng ủy phường'
          const name = u.cap_tren && names.has(u.cap_tren) ? u.ten : u.ten
          missing.set(title, [...(missing.get(title) ?? []), name].sort((a, b) => a.localeCompare(b, 'vi')))
        })
        setGroups([
          { title: 'I. Nội dung chưa bảo đảm đúng quy định', sheet: 'I. Chưa bảo đảm đúng quy định',
            entries: entries.filter(r => r.muc === 'loi') },
          { title: 'II. Nội dung cần bổ sung', sheet: 'II. Cần bổ sung', entries: entries.filter(r => r.muc === 'canh_bao') },
          { title: 'III. Đơn vị chưa nộp báo cáo', sheet: 'III. Chưa nộp báo cáo', entries: pendingUnits.length
            ? [{ rule_ma: '', mo_ta: 'Chưa nộp báo cáo', muc: '', so_don_vi: pendingUnits.length, don_vi: '' }]
            : [], missing: Array.from(missing, ([title, names]) => ({ title, names })) },
        ])
      } catch {
        if (active) setError('Chưa tải được bảng tổng hợp nhắc nhở. Vui lòng tải lại trang.')
      }
    }
    void load()
    return () => { active = false }
  }, [units, period.id])

  const rows = (group: Group) => group.entries.map((r, i) => [
    i + 1,
    r.mo_ta,
    r.so_don_vi,
    group.missing?.flatMap(missing => missing.names).join('; ') || r.don_vi,
  ])

  async function copy() {
    if (!groups) return
    const fallback = groups.map(g => [g.title, headers.join('\t'), ...rows(g).map(row => row.join('\t'))].join('\n')).join('\n\n')
    const esc = (value: unknown) => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    const cell = 'border:1px solid black;padding:4px;vertical-align:top'
    const html = groups.map(g => `<p><b>${esc(g.title)}</b></p><table style="border-collapse:collapse"><tr>${headers.map(h => `<th style="${cell}">${esc(h)}</th>`).join('')}</tr>${rows(g).map(row => `<tr>${row.map(v => `<td style="${cell}">${esc(v)}</td>`).join('')}</tr>`).join('')}</table>`).join('')
    try {
      try {
        await navigator.clipboard.write([new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([fallback], { type: 'text/plain' }),
        })])
      } catch {
        await navigator.clipboard.writeText(fallback)
      }
      setMessage('Đã sao chép bảng.')
    } catch {
      setMessage('Chưa sao chép được bảng.')
    }
  }

  function exportExcel() {
    if (!groups) return
    const book = XLSX.utils.book_new()
    for (const group of groups) {
      const sheet = XLSX.utils.aoa_to_sheet([[group.title], headers, ...rows(group)])
      sheet['!cols'] = [{ wch: 8 }, { wch: 58 }, { wch: 12 }, { wch: 85 }]
      XLSX.utils.book_append_sheet(book, sheet, group.sheet)
    }
    XLSX.writeFile(book, 'Tong hop nhac nho ' + period.id + '.xlsx')
  }

  if (error) return <p role="alert" className="alert err">{error}</p>
  if (!groups) return <Skeleton />
  const missingTotal = groups.find(g => g.missing)?.missing?.reduce((sum, group) => sum + group.names.length, 0) ?? 0
  return <div className="reminders">
    {exportTarget && createPortal(<><button onClick={copy}><Icon name="copy" />Sao chép bảng</button><button className="primary" onClick={exportExcel}><Icon name="export" />Xuất Excel</button></>, exportTarget)}
    {message && <p className="alert ok-note" role="status">{message}</p>}
    {groups.map(g => <section key={g.title} className="reminder-section">
      <div className="reminder-head"><h3>{g.title}</h3><span className="count">{g.missing ? missingTotal + ' đơn vị' : g.entries.length + ' nội dung'}</span></div>
      {g.missing ? (g.missing.length ? <div className="missing-groups">{g.missing.map(group => <details className="missing-group" key={group.title}>
        <summary><span className="missing-title">{group.title}</span><span className="count">{group.names.length}</span></summary>
        <ul className="missing-group-list">{group.names.map(name => <li key={name}>{name}</li>)}</ul>
      </details>)}</div> : <p className="empty">Tất cả đơn vị đã nộp báo cáo.</p>)
      : g.entries.length ? <table className="tbl reminder-table">
        <thead><tr>{headers.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{g.entries.map((r, i) => <tr key={r.rule_ma || i}>
          <td>{i + 1}</td><td>{r.mo_ta}</td><td className="reminder-count">{r.so_don_vi}</td><td><UnitTags names={r.don_vi.split(';').map(x => x.trim()).filter(Boolean)} /></td>
        </tr>)}</tbody>
      </table> : <p className="empty">Không có nội dung.</p>}
    </section>)}
  </div>
}

function UnitTags({ names }: { names: string[] }) {
  const [all, setAll] = useState(false)
  const shown = all ? names : names.slice(0, 6)
  return <div className="unit-tags">
    {shown.map(name => <span className="unit-tag" key={name}>{name}</span>)}
    {names.length > 6 && <button type="button" className="link unit-more" onClick={() => setAll(!all)}>{all ? 'Thu gọn' : '+' + (names.length - 6) + ' đơn vị'}</button>}
  </div>
}
