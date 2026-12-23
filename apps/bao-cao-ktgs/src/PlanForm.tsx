import { useState } from 'react'
import type { FormEvent } from 'react'
import { supabase, type Unit } from './lib'
import './keHoach.css'

import { tenKeHoach, tinhTrang, ngayHopLe } from './planYear'

export function DateField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label>
      {label} <span aria-hidden="true">*</span>
      <input
        required
        placeholder="dd/mm/yyyy"
        value={value}
        maxLength={10}
        onChange={(e) => {
          e.target.setCustomValidity('')
          onChange(e.target.value)
        }}
        onBlur={(e) =>
          e.target.setCustomValidity(ngayHopLe(e.target.value) ? '' : 'Đề nghị nhập ngày hợp lệ theo dạng dd/mm/yyyy.')
        }
      />
    </label>
  )
}

const fields = {
  noi_dung: 'Nội dung',
  doi_tuong: 'Đối tượng theo chức danh hoặc tổ chức đảng',
  thoi_gian: 'Mốc thời gian',
  phuong_phap: 'Phương pháp tiến hành',
  phan_cong: 'Phân công theo chức danh',
}
const muc: Record<string, string> = {
  I_K30: 'Kiểm tra theo Điều 30 Điều lệ Đảng',
  I_KDH: 'Kiểm tra khi có dấu hiệu vi phạm',
  I_GSCD: 'Giám sát chuyên đề',
  II_KNV: 'Kiểm tra thực hiện nhiệm vụ kiểm tra, giám sát của tổ chức đảng và Ủy ban kiểm tra cấp dưới',
  II_KTHKL: 'Kiểm tra việc thi hành kỷ luật của tổ chức đảng cấp dưới',
  II_TCD: 'Kiểm tra tài chính đảng về thu chi ngân sách và sản xuất kinh doanh',
  II_DP: 'Kiểm tra tài chính đảng về việc thu, nộp, quản lý và sử dụng đảng phí',
  II_KDH: 'Kiểm tra khi có dấu hiệu vi phạm',
  II_GSCD: 'Giám sát chuyên đề',
}
export function mucBieu(bieu: string, loai: string): [string, string[]][] {
  const capUy = loai === 'kt' ? ['I_K30', 'I_KDH'] : loai === 'cd' ? ['I_GSCD'] : []
  const ubkt = loai === 'kt' ? ['II_KNV', 'II_KTHKL', 'II_TCD', 'II_DP', 'II_KDH'] : loai === 'cd' ? ['II_GSCD'] : []
  if (!capUy.length) return []
  return bieu === 'B'
    ? [
        ['Cấp ủy', capUy],
        ['Ủy ban kiểm tra', ubkt],
      ]
    : [['Cấp ủy', capUy]]
}
const thang = Array.from({ length: 12 }, (_, i) => String(i + 1))
const messages: Record<string, string> = {
  ma: 'Đề nghị nhập lại mã xác nhận.',
  ly_do: 'Đề nghị ghi lý do điều chỉnh kế hoạch đã ban hành.',
  lui: 'Kế hoạch đã ban hành. Đề nghị kiểm tra tình trạng đã chọn.',
  thieu: 'Đề nghị nhập đủ thông tin bắt buộc.',
  don_vi: 'Đề nghị chọn lại đơn vị.',
}
function YesNo({ name, label }: { name: string; label: string }) {
  return (
    <label>
      {label} <span aria-hidden="true">*</span>
      <select required name={name}>
        <option value="">Chọn</option>
        <option value="true">Có</option>
        <option value="false">Không</option>
      </select>
    </label>
  )
}
export function PlanForm({ units, close }: { units: Unit[]; close: () => void }) {
  const [id, select] = useState('')
  const unit = units.find((u) => u.id === id)
  const [status, setStatus] = useState('chua')
  const [date, setDate] = useState('')
  const [lines, setLines] = useState<number[]>([])
  const [kinds, setKinds] = useState<Record<number, string>>({})
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [code, setCode] = useState(false)
  const [reason, setReason] = useState(false)
  const [done, setDone] = useState(false)
  const [sent, setSent] = useState({ count: 0, number: '' })
  const [preview, setPreview] = useState<Record<number, Record<string, string>>>({})
  function updateLine(i: number, field: string, value: string) {
    setPreview((old) => ({ ...old, [i]: { ...old[i], [field]: value } }))
  }
  const issued = status === 'ban_hanh'
  function reset(value: string) {
    select(value)
    setStatus('chua')
    setDate('')
    setLines([])
    setKinds({})
    setPreview({})
    setNotice('')
    setCode(false)
    setReason(false)
    setDone(false)
  }
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    if (issued && !ngayHopLe(date)) return setNotice('Đề nghị nhập ngày hợp lệ theo dạng dd/mm/yyyy.')
    const data = new FormData(e.currentTarget)
    const get = (key: string) => String(data.get(key) ?? '').trim()
    const dong = lines.map((i) =>
      Object.fromEntries(
        ['loai', ...Object.keys(fields), 'tu_thang', 'den_thang', 'ma_bieu'].map((k) => [k, get(k + i)]),
      ),
    )
    const sai = lines.find(
      (i) => get('loai' + i) !== 'tx' && Number(get('den_thang' + i)) < Number(get('tu_thang' + i)),
    )
    if (sai !== undefined) return setNotice('Đề nghị chọn tháng kết thúc không trước tháng bắt đầu.')
    const p = {
      nam: 2027,
      don_vi: id,
      chi_uy: get('chi_uy') === 'true',
      dang_vien: Number(get('dang_vien')),
      to_dang: get('to_dang') === 'true',
      trang_thai: status,
      so: get('so'),
      ngay: issued ? ngayHopLe(date) : null,
      trich_yeu: get('trich_yeu'),
      dong,
      ma_nop: get('ma_nop'),
      ly_do: get('ly_do'),
    }
    setBusy(true)
    setNotice('')
    try {
      const result = await supabase.rpc('tdk_kh_nop', { p })
      if (result.error) throw Error()
      if (result.data === 'ok') {
        setSent({ count: dong.length, number: issued ? p.so : '' })
        return setDone(true)
      }
      if (result.data === 'ma') setCode(true)
      if (result.data === 'ly_do') setReason(true)
      setNotice(messages[result.data] ?? 'Chưa gửi được thông tin. Đề nghị kiểm tra và thử lại.')
    } catch {
      setNotice('Chưa gửi được thông tin. Đề nghị thử lại.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <main className="kh kh-form">
      <header>
        <h1>{tenKeHoach}</h1>
        <button disabled={busy} onClick={close}>
          Báo cáo theo kỳ
        </button>
      </header>
      {done ? (
        <section role="status">
          <h2>Đã tiếp nhận thông tin</h2>
          <p>{unit?.ten}</p>
          <p>
            Kế hoạch kiểm tra, giám sát năm 2027{sent.number && `, số ${sent.number}`}, gồm {sent.count} nội dung.
          </p>
          <button onClick={() => reset('')}>Khai cho đơn vị khác</button>
        </section>
      ) : (
        <form
          onSubmit={send}
          onInvalid={(event) => {
            const input = event.target as HTMLInputElement
            input.setCustomValidity(
              input.validity.valueMissing
                ? 'Đề nghị nhập hoặc chọn thông tin bắt buộc.'
                : input.type === 'number'
                  ? 'Đề nghị nhập số nguyên không âm.'
                  : 'Đề nghị nhập ngày hợp lệ theo dạng dd/mm/yyyy.',
            )
          }}
          onInput={(event) => (event.target as HTMLInputElement).setCustomValidity('')}
        >
          <section>
            <label>
              Đơn vị <span aria-hidden="true">*</span>
              <select disabled={busy} required value={id} onChange={(e) => reset(e.target.value)}>
                <option value="">Chọn đơn vị</option>
                {units
                  .filter((u) => ['A', 'B'].includes(u.bieu) && !u.cap_tren && u.hieu_luc !== false)
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.ten}
                    </option>
                  ))}
              </select>
            </label>
          </section>
          {unit && (
            <fieldset key={id} disabled={busy}>
              <section>
                <h2>Đặc điểm tổ chức</h2>
                <div className="kh-cols">
                  {unit.bieu === 'A' && <YesNo name="chi_uy" label="Có chi ủy" />}
                  <label>
                    Số đảng viên <span aria-hidden="true">*</span>
                    <input required type="number" inputMode="numeric" name="dang_vien" min="0" step="1" />
                  </label>
                  <YesNo name="to_dang" label="Có tổ đảng trực thuộc" />
                </div>
              </section>
              <section>
                <h2>Tình trạng kế hoạch</h2>
                <div className="kh-cols">
                  <label>
                    Tình trạng <span aria-hidden="true">*</span>
                    <select
                      value={status}
                      onChange={(e) => {
                        setStatus(e.target.value)
                        if (e.target.value === 'chua') setLines([])
                        setDate('')
                        setReason(false)
                        setNotice('')
                      }}
                    >
                      {Object.entries(tinhTrang)
                        .slice(1)
                        .map(([k, t]) => (
                          <option key={k} value={k}>
                            {t}
                          </option>
                        ))}
                    </select>
                  </label>
                  {issued && (
                    <>
                      <label>
                        Số văn bản <span aria-hidden="true">*</span>
                        <input name="so" required />
                      </label>
                      <DateField label="Ngày ban hành" value={date} onChange={setDate} />
                    </>
                  )}
                </div>
                {issued && (
                  <label>
                    Trích yếu <span aria-hidden="true">*</span>
                    <input name="trich_yeu" required />
                  </label>
                )}
              </section>
              {status !== 'chua' && (
                <section>
                  <header>
                    <h2>Nội dung kế hoạch ({lines.length})</h2>
                    <button
                      type="button"
                      onClick={() => {
                        const next = (lines.at(-1) ?? 0) + 1
                        setPreview({ ...preview, [next]: {} })
                        setKinds({ ...kinds, [next]: 'kt' })
                        setLines([...lines, next])
                      }}
                    >
                      Thêm nội dung
                    </button>
                  </header>
                  {lines.map((i, index) => (
                    <div
                      className="kh-line"
                      key={i}
                      onChange={(event) => {
                        const field = event.target as HTMLInputElement | HTMLSelectElement
                        const key = field.name.slice(0, -String(i).length)
                        if (key === 'loai') {
                          setPreview({
                            ...preview,
                            [i]: {
                              ...preview[i],
                              ma_bieu: '',
                              ...(field.value === 'tx' ? { tu_thang: '', den_thang: '' } : {}),
                            },
                          })
                        } else if (['noi_dung', 'thoi_gian', 'ma_bieu', 'tu_thang', 'den_thang'].includes(key)) {
                          updateLine(i, key, field.value)
                        }
                      }}
                    >
                      <header>
                        <strong>Nội dung {index + 1}</strong>
                        <button type="button" onClick={() => setLines(lines.filter((n) => n !== i))}>
                          Bỏ dòng
                        </button>
                      </header>
                      <div className="kh-cols">
                        <label>
                          Loại hoạt động
                          <select
                            name={'loai' + i}
                            value={kinds[i] ?? 'kt'}
                            onChange={(e) => setKinds({ ...kinds, [i]: e.target.value })}
                          >
                            <option value="kt">Kiểm tra</option>
                            <option value="tx">Giám sát thường xuyên</option>
                            <option value="cd">Giám sát chuyên đề</option>
                          </select>
                        </label>
                        {(kinds[i] ?? 'kt') !== 'tx' && (
                          <>
                            <label>
                              Thuộc mục của Biểu thống kê <span aria-hidden="true">*</span>
                              <select required name={'ma_bieu' + i} key={(kinds[i] ?? 'kt') + unit.bieu}>
                                {mucBieu(unit.bieu, kinds[i] ?? 'kt').map(([nhom, ds]) => (
                                  <optgroup key={nhom} label={nhom}>
                                    {ds.map((m) => (
                                      <option key={m} value={m}>
                                        {muc[m]}
                                      </option>
                                    ))}
                                  </optgroup>
                                ))}
                              </select>
                            </label>
                            <label>
                              Từ tháng <span aria-hidden="true">*</span>
                              <select required name={'tu_thang' + i} defaultValue="">
                                <option value="">Chọn</option>
                                {thang.map((m) => (
                                  <option key={m} value={m}>
                                    Tháng {m}
                                  </option>
                                ))}
                              </select>
                            </label>
                            <label>
                              Đến tháng <span aria-hidden="true">*</span>
                              <select required name={'den_thang' + i} defaultValue="">
                                <option value="">Chọn</option>
                                {thang.map((m) => (
                                  <option key={m} value={m}>
                                    Tháng {m}
                                  </option>
                                ))}
                              </select>
                            </label>
                          </>
                        )}
                        {Object.entries(fields).map(([k, t]) => (
                          <label key={k}>
                            {k === 'thoi_gian' && (kinds[i] ?? 'kt') !== 'tx' ? 'Mốc cụ thể (nếu có)' : t}
                            <input name={k + i} />
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </section>
              )}
              {reason && (
                <label>
                  Lý do điều chỉnh <span aria-hidden="true">*</span>
                  <input required name="ly_do" />
                </label>
              )}
              {code && (
                <label>
                  Mã xác nhận <span aria-hidden="true">*</span>
                  <input required type="password" autoComplete="off" name="ma_nop" />
                </label>
              )}
              {lines.length > 0 && (
                <section className="kh-preview">
                  <h2>Tóm tắt nội dung kế hoạch</h2>
                  <table>
                    <thead>
                      <tr>
                        <th>Số thứ tự</th>
                        <th>Loại hoạt động</th>
                        <th>Tháng</th>
                        <th>Mục của Biểu thống kê</th>
                        <th>Nội dung</th>
                        <th>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lines.map((i, index) => {
                        const row = preview[i] ?? {}
                        const kind = kinds[i] ?? 'kt'
                        const item = row.ma_bieu || mucBieu(unit.bieu, kind)[0]?.[1][0]
                        const months = !row.tu_thang
                          ? ''
                          : row.tu_thang === row.den_thang || !row.den_thang
                            ? `Tháng ${row.tu_thang}`
                            : `Tháng ${row.tu_thang} đến tháng ${row.den_thang}`
                        return (
                          <tr key={i}>
                            <td data-label="Số thứ tự ">{index + 1}</td>
                            <td data-label="Loại">
                              {kind === 'tx'
                                ? 'Giám sát thường xuyên'
                                : kind === 'cd'
                                  ? 'Giám sát chuyên đề'
                                  : 'Kiểm tra'}
                            </td>
                            <td data-label="Tháng">{(kind === 'tx' ? row.thoi_gian : months) || '—'}</td>
                            <td data-label="Mục của Biểu thống kê">{kind === 'tx' ? 'Không áp dụng' : muc[item]}</td>
                            <td data-label="Nội dung">{row.noi_dung || '—'}</td>
                            <td data-label="Thao tác">
                              <button
                                type="button"
                                onClick={(event) => {
                                  const target = event.currentTarget.form?.elements.namedItem('loai' + i)
                                  if (target instanceof HTMLSelectElement) {
                                    target.scrollIntoView({ block: 'center' })
                                    target.focus({ preventScroll: true })
                                  }
                                }}
                              >
                                Sửa
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </section>
              )}
              {notice && <p role="alert">{notice}</p>}
              <footer>
                <button className="primary" type="submit">
                  {busy ? 'Đang gửi…' : 'Gửi thông tin'}
                </button>
              </footer>
            </fieldset>
          )}
        </form>
      )}
    </main>
  )
}
