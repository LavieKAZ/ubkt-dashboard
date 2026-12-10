import { useEffect, useRef, useState } from 'react'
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
  const tables = useRef<HTMLDivElement>(null)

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
    if (!groups || !tables.current) return
    const fallback = groups.map(g => [g.title, headers.join('\t'), ...rows(g).map(row => row.join('\t')), ...(g.missing ?? []).flatMap(group => [group.title, ...group.names])].join('\n')).join('\n\n')
    try {
      const html = tables.current.cloneNode(true) as HTMLElement
      html.querySelectorAll('table').forEach(table => {
        table.style.borderCollapse = 'collapse'
        table.querySelectorAll('th, td').forEach(cell => {
          const element = cell as HTMLElement
          element.style.border = '1px solid black'
          element.style.padding = '4px'
        })
      })
      try {
        await navigator.clipboard.write([new ClipboardItem({
          'text/html': new Blob([html.innerHTML], { type: 'text/html' }),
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
  return <div className="reminders">
    {exportTarget && createPortal(<button className="primary" onClick={exportExcel}><Icon name="export" />Xuất Excel</button>, exportTarget)}
    <div className="reminders-head"><div><h2>Tổng hợp nhắc nhở</h2><p className="sub">Theo kỳ báo cáo đang chọn</p></div><div className="copy-toolbar"><button onClick={copy}><Icon name="copy" />Sao chép bảng</button></div></div>
    {message && <p className="sub" role="status">{message}</p>}
    <div ref={tables}>
      {groups.map(g => <section key={g.title}>
        <h3>{g.title}</h3>
        <table className="tbl reminder-table">
          <thead><tr>{headers.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
          <tbody>{g.entries.map((r, i) => <tr key={r.rule_ma || g.title}>
            <td>{i + 1}</td><td>{r.mo_ta}</td><td className="reminder-count">{r.so_don_vi}</td><td>{g.missing ? <div>{g.missing.map(group => <details className="missing-group" key={group.title}><summary>{group.title}<span className="count">{group.names.length}</span></summary><div className="missing-group-list">{group.names.map(name => <span key={name}>{name}</span>)}</div></details>)}</div> : r.don_vi.split(';').filter(Boolean).slice(0, 6).map(name => <span className="unit-tag" key={name}>{name}</span>)}</td>
          </tr>)}</tbody>
        </table>
      </section>)}
    </div>
  </div>
}
