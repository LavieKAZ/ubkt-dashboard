import { useEffect, useState } from 'react'
import { supabase } from './lib'
import { DateField } from './PlanForm'
import { hienNgay, ngayHopLe, tinhTrang } from './planYear'

type Row = {
  id: string
  ten: string
  trang_thai: keyof typeof tinhTrang
  dieu_kien: string
  han: string
  can_bo: { id: string; ten: string }[] | null
  ho_so: { so: string; ngay: string; trich_yeu: string; nhom: string; do_mat: string | null } | null
}
type Board = {
  admin: boolean
  rows: Row[] | null
  han: Record<string, string> | null
  lich_su: { bieu: string; cu: string; han: string; ly_do: string }[] | null
}
const groups: Record<string, string> = { A: 'Chi bộ trực thuộc', B: 'Đảng bộ trực thuộc' }
function Deadline({ data, reload }: { data: Board; reload: () => void }) {
  const [group, setGroup] = useState('B')
  const [date, setDate] = useState('')
  const [reason, setReason] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  async function save() {
    if (!ngayHopLe(date) || !reason.trim()) return setNotice('Đề nghị nhập ngày hợp lệ và lý do.')
    if (busy) return
    setBusy(true)
    try {
      const result = await supabase.rpc('tdk_kh_dat_han', {
        p: { nam: 2027, bieu: group, han: ngayHopLe(date), cu: data.han?.[group] ?? null, ly_do: reason.trim() },
      })
      if (result.data === 'doi') return setNotice('Thời hạn đã thay đổi. Đề nghị tải lại trang.')
      if (result.data !== 'ok') throw Error()
      reload()
    } catch {
      setNotice('Chưa lưu được thời hạn. Đề nghị thử lại.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <section>
      <h2>Hạn ban hành năm 2027</h2>
      <div className="kh-cols">
        <label>
          Loại đơn vị
          <select
            value={group}
            onChange={(e) => {
              setGroup(e.target.value)
              setDate('')
              setReason('')
              setNotice('')
            }}
          >
            {Object.entries(groups).map(([k, t]) => (
              <option key={k} value={k}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label>
          Hạn hiện hành<output>{hienNgay(data.han?.[group])}</output>
        </label>
        <DateField label="Ngày hạn mới" value={date} onChange={setDate} />
      </div>
      <label>
        Lý do <span aria-hidden="true">*</span>
        <input value={reason} onChange={(e) => setReason(e.target.value)} />
      </label>
      {notice && <p role="alert">{notice}</p>}
      <footer>
        <button className="primary" disabled={busy} onClick={save}>
          Lưu thời hạn
        </button>
      </footer>
      <h2>Lịch sử thay đổi</h2>
      {data.lich_su?.map((h, i) => (
        <p key={i}>
          {groups[h.bieu]} · {hienNgay(h.cu)} → {hienNgay(h.han)} · {h.ly_do}
        </p>
      )) ?? 'Chưa có thay đổi.'}
    </section>
  )
}

const missing = (r: Row) => !['Đạt', 'Chưa xét'].includes(r.dieu_kien)
function Reminders({ rows }: { rows: Row[] }) {
  const lists: [string, Row[]][] = [
    ['Chưa khai', rows.filter((r) => r.trang_thai === 'trong')],
    ['Chưa ban hành', rows.filter((r) => ['chua', 'du_thao'].includes(r.trang_thai))],
    ['Cần bổ sung', rows.filter(missing)],
  ]
  return (
    <section className="kh-cols">
      {lists.map(([label, list]) => (
        <div key={label}>
          <h2>
            {label} ({list.length})
          </h2>
          {list.length ? (
            <ul>
              {list.map((r) => (
                <li key={r.id}>
                  {r.ten}
                  {missing(r) && ' · ' + r.dieu_kien}
                </li>
              ))}
            </ul>
          ) : (
            'Không có đơn vị.'
          )}
        </div>
      ))}
    </section>
  )
}
function Dossier({ row }: { row: Row }) {
  const m = row.ho_so
  return (
    <section>
      <h2>Hồ sơ địa bàn · {row.ten}</h2>
      {m ? (
        <>
          <p>
            {m.nhom} · Số {m.so} · Ngày {hienNgay(m.ngay)}
          </p>
          <strong>{m.trich_yeu}</strong>
          <p>Độ mật: {m.do_mat === 'khong_mat' ? 'Không mật' : (m.do_mat ?? 'Chưa xác định')}</p>
        </>
      ) : (
        'Chưa có kế hoạch đã ban hành trong năm đã chọn.'
      )}
    </section>
  )
}

export default function PlanBoard({ close }: { close: () => void }) {
  const [data, setData] = useState<Board | null>(null)
  const [error, setError] = useState(false)
  const [version, setVersion] = useState(0)
  const [tab, setTab] = useState('grid')
  const [status, setStatus] = useState('')
  const [officer, setOfficer] = useState('')
  const [selected, select] = useState('')
  useEffect(() => {
    let active = true
    async function load() {
      try {
        const result = await supabase.rpc('tdk_kh_xem', { p: { nam: 2027 } })
        if (!result.data || result.error) throw Error()
        if (active) setData(result.data)
      } catch {
        if (active) setError(true)
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [version])
  function reload() {
    setError(false)
    setData(null)
    setVersion((v) => v + 1)
    setTab('grid')
    select('')
  }
  const rows = data?.rows ?? []
  const officers = new Map(rows.flatMap((r) => (r.can_bo ?? []).map((a) => [a.id, a.ten] as const)))
  const filtered = rows.filter(
    (r) =>
      (!status || r.trang_thai === status) &&
      (!officer || (officer === 'none' ? !r.can_bo?.length : r.can_bo?.some((a) => a.id === officer))),
  )
  const current = filtered.find((r) => r.id === selected)
  return (
    <main className="kh">
      <header>
        <h1>Theo dõi kế hoạch năm 2027</h1>
        <button onClick={close}>Báo cáo theo kỳ</button>
      </header>
      {error ? (
        <p role="alert">
          Chưa tải được tiến độ. <button onClick={reload}>Thử lại</button>
        </p>
      ) : !data ? (
        <p>Đang tổng hợp tiến độ…</p>
      ) : (
        <>
          <div className="kh-tools">
            <button aria-pressed={tab === 'grid'} onClick={() => setTab('grid')}>
              Tiến độ ({rows.length})
            </button>
            <button aria-pressed={tab === 'list'} onClick={() => setTab('list')}>
              Danh sách nhắc
            </button>
            {data.admin && (
              <button aria-pressed={tab === 'dates'} onClick={() => setTab('dates')}>
                Đặt thời hạn
              </button>
            )}
            {tab !== 'dates' && (
              <>
                <select
                  aria-label="Cán bộ theo dõi"
                  value={officer}
                  onChange={(e) => {
                    setOfficer(e.target.value)
                    select('')
                  }}
                >
                  <option value="">Tất cả cán bộ theo dõi</option>
                  <option value="none">Chưa phân công</option>
                  {Array.from(officers, ([id, t]) => (
                    <option key={id} value={id}>
                      {t}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Tình trạng ban hành"
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value)
                    select('')
                  }}
                >
                  <option value="">Tất cả tình trạng</option>
                  {Object.entries(tinhTrang).map(([k, t]) => (
                    <option key={k} value={k}>
                      {t}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>
          {tab === 'dates' && data.admin ? (
            <Deadline data={data} reload={reload} />
          ) : (
            <>
              <p className="kh-summary">
                Hạn đảng bộ · {hienNgay(data.han?.B)}　 Hạn chi bộ · {hienNgay(data.han?.A)}
              </p>
              {!filtered.length ? (
                <section>Không có đơn vị phù hợp. Đề nghị đổi điều kiện lọc.</section>
              ) : tab === 'list' ? (
                <Reminders rows={filtered} />
              ) : (
                <>
                  {current && <Dossier row={current} />}
                  <table>
                    <thead>
                      <tr>
                        <th>Đơn vị</th>
                        <th>Ban hành</th>
                        <th>Điều kiện</th>
                        <th>Hạn</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((r) => (
                        <tr key={r.id} data-unit={r.id} className={r.han === 'Quá hạn' ? 'kh-late' : ''}>
                          <td>
                            <button
                              aria-expanded={selected === r.id}
                              onClick={() => {
                                select(selected === r.id ? '' : r.id)
                                window.scrollTo(0, 0)
                              }}
                            >
                              {r.ten}
                            </button>
                          </td>
                          <td data-label="Ban hành">{tinhTrang[r.trang_thai]}</td>
                          <td
                            data-label="Điều kiện"
                            className={missing(r) ? 'kh-bad' : r.dieu_kien === 'Đạt' ? 'kh-good' : ''}
                          >
                            {missing(r) ? 'Chưa đạt · ' + r.dieu_kien : r.dieu_kien}
                          </td>
                          <td
                            data-label="Hạn"
                            className={['Quá hạn', 'Ban hành muộn'].includes(r.han) ? 'kh-bad' : ''}
                          >
                            {r.han}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              )}
            </>
          )}
        </>
      )}
    </main>
  )
}
