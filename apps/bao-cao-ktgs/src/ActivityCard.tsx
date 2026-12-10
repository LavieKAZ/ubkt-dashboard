import { useState } from 'react'
import { invalidNumber, requiredActivityNumbers, UBKT_INSPECTION_TARGET } from './numbers'
import { Field } from './ui'
import type { Activity, CatalogItem } from './lib'
import { HINH_THUC, DOI_TUONG, DOI_TUONG_GIAM_SAT_UBKT, CHU_THE_E, fmtDate } from './lib'

type Props = {
  a: Activity
  index: number
  catalog: CatalogItem[]
  catCode: string
  findingLevel?: string
  selected: boolean
  readOnly: boolean
  validateNumbers?: boolean
  onChange: (a: Activity) => void
  onRemove: () => void
}

export default function ActivityCard({ a, index, catalog, catCode, findingLevel, selected, readOnly, validateNumbers, onChange, onRemove }: Props) {
  const set = (k: keyof Activity, v: unknown) => onChange({ ...a, [k]: v } as Activity)
  const num = (k: keyof Activity, label: string, className?: string) => readOnly
    ? <label className={className}><span>{label}</span><span className="number-display" title={findingLevel ? 'Số liệu có liên quan đến kết quả thẩm định.' : undefined}>{(a[k] as number | null) ?? 'Chưa có số liệu'}</span></label>
    : <Field label={label} className={className} type="number" min={0} disabled={readOnly} required={!readOnly} aria-invalid={validateNumbers && invalidNumber(a[k]) ? true : undefined} value={(a[k] as number | null) ?? ''}
      onChange={e => set(k, e.target.value === '' ? null : Number(e.target.value))} />
  const txt = (k: keyof Activity, label: string, className?: string) => (
    <Field label={label} className={className} type="text" disabled={readOnly} value={(a[k] as string) ?? ''}
      onChange={e => set(k, e.target.value || null)} />
  )
  const date = (k: keyof Activity, label: string) => (
    <Field label={label} type="date" disabled={readOnly} value={(a[k] as string) ?? ''}
      onChange={e => set(k, e.target.value || null)} />
  )
  const hinhThuc = HINH_THUC[a.chu_the]?.[a.loai_hd] ?? {}
  const ubkt = a.chu_the === 'ubkt'
  const ubktSupervision = ubkt && a.loai_hd === 'giam_sat'
  const changeForm = (value: string) => onChange({
    ...a, hinh_thuc: value || null, noi_dung_ma: null,
    doi_tuong_loai: ubkt && !ubktSupervision ? UBKT_INSPECTION_TARGET[value] ?? null : a.doi_tuong_loai,
  })
  const laHdndMttq = a.chu_the === 'hdnd' || a.chu_the === 'mttq'

  const specialized = !laHdndMttq && (a.loai_hd === 'kiem_tra' || a.hinh_thuc === 'chuyen_de')
  const showDocuments = specialized && (a.chu_the !== 'tham_muu' || a.vai_tro === 'chu_tri')
  const showNotice = !specialized || showDocuments
  const numbersMissing = validateNumbers && requiredActivityNumbers(a).some(key => invalidNumber(a[key]))
  const options = catalog.filter(c => {
    if (!c.dung_cho.includes(catCode)) return false
    if (ubkt) return Boolean(hinhThuc[a.hinh_thuc ?? '']) && c.loai_hd === a.loai_hd
      && (a.loai_hd === 'giam_sat' ? c.hinh_thuc === null : c.hinh_thuc === a.hinh_thuc)
    if (a.hinh_thuc === 'dau_hieu') return c.hinh_thuc === 'dau_hieu'
    if (c.hinh_thuc === 'dau_hieu') return false
    if (a.loai_hd === 'giam_sat' && c.loai_hd === 'kiem_tra') return false
    return true
  })

  const tieuDe = (a.loai_hd === 'kiem_tra' ? 'Cuộc kiểm tra ' : 'Cuộc giám sát ') + (index + 1)

  const [expanded, setExpanded] = useState(false)
  const complete = Boolean(a.hinh_thuc && a.tu_ngay && (laHdndMttq
    ? a.chu_the_cu_the && a.noi_dung_mo_ta && a.doi_tuong_mo_ta
    : a.noi_dung_ma && a.doi_tuong_loai && (a.chu_the !== 'tham_muu' || a.vai_tro)))
  const showFields = expanded || selected || !complete || numbersMissing
  const form = hinhThuc[a.hinh_thuc ?? ''] ?? a.hinh_thuc
  const content = a.noi_dung_mo_ta || catalog.find(c => c.ma === a.noi_dung_ma)?.ten || a.noi_dung_ma
  const target = a.doi_tuong_mo_ta || DOI_TUONG[a.doi_tuong_loai ?? '']
  const time = a.tu_ngay && [fmtDate(a.tu_ngay), a.den_ngay && fmtDate(a.den_ngay)].filter(Boolean).join(' – ')
  const summary = [tieuDe, form, content, target, time].filter(Boolean).join(' · ')

  return (
    <div id={a.id ? 'cuoc-' + a.id : undefined} tabIndex={a.id ? -1 : undefined}
      className={'card activity' + (findingLevel === 'loi' ? ' card-loi' : findingLevel ? ' card-cb' : '') + (selected ? ' selected' : '')}>
      <div className={'card-head' + (showFields ? '' : ' compact')}>
        <span className="card-no">{index + 1}</span>
        {showFields ? <><strong>{tieuDe.replace(/ \d+$/, '')}</strong>{form && <span className="chip">{form}</span>}</>
          : <strong className="activity-summary" title={summary}>{summary}</strong>}
        <span className="grow" />
        {!showFields && <button className="link" onClick={() => setExpanded(true)}>{readOnly ? 'Xem' : 'Sửa'}</button>}
        {showFields && complete && !selected && !numbersMissing && <button className="link" onClick={() => setExpanded(false)}>Thu gọn</button>}
        {showFields && !readOnly && <button className="link danger" onClick={onRemove}>Xóa cuộc này</button>}
      </div>
      {showFields && <div className="grid">
        {a.chu_the === 'mttq' && (
          <Field label="Chủ thể giám sát">
            <select disabled={readOnly} value={a.chu_the_cu_the ?? ''} onChange={e => set('chu_the_cu_the', e.target.value || null)}>
              <option value="">-- chọn --</option>
              {CHU_THE_E.map(x => <option key={x}>{x}</option>)}
            </select>
          </Field>
        )}
        <Field label={!ubkt && a.loai_hd === 'kiem_tra' ? 'Loại kiểm tra' : 'Hình thức'}>
          <select disabled={readOnly} value={a.hinh_thuc ?? ''}
            onChange={e => changeForm(e.target.value)}>
            <option value="">-- chọn --</option>
            {readOnly && a.hinh_thuc && !hinhThuc[a.hinh_thuc] && <option>{a.hinh_thuc}</option>}
            {Object.entries(hinhThuc).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Field>
        {a.chu_the === 'tham_muu' && (
          <Field label="Vai trò">
            <select disabled={readOnly} value={a.vai_tro ?? ''} onChange={e => set('vai_tro', e.target.value || null)}>
              <option value="">-- chọn --</option>
              <option value="chu_tri">Chủ trì</option>
              <option value="tham_gia">Tham gia</option>
            </select>
          </Field>
        )}
        {txt("so_vb", "Số quyết định / kế hoạch")}
        {date("ngay_vb", "Ngày ban hành")}
        {showDocuments && <>
          {txt("qd_ten", "Tên văn bản, tài liệu", "span2")}
          {txt("qd_so", "Số quyết định KTGS")}
          {date("qd_ngay_ky", "Ngày kí ban hành")}
        </>}
        {!laHdndMttq && (
          <Field className="span2" label="Nội dung">
            <select disabled={readOnly} value={a.noi_dung_ma ?? ''} onChange={e => set('noi_dung_ma', e.target.value || null)}>
              <option value="">-- chọn --</option>
              {ubkt && a.noi_dung_ma && !options.some(c => c.ma === a.noi_dung_ma) &&
                <option value={a.noi_dung_ma} disabled>{a.noi_dung_ma} – {content}</option>}
              {options.map(c => <option key={c.ma} value={c.ma}>{c.ma} – {c.ten}</option>)}
            </select>
          </Field>
        )}
        {txt('noi_dung_mo_ta', laHdndMttq ? 'Nội dung giám sát' : 'Mô tả cụ thể', 'span2')}
        {a.chu_the === 'tham_muu' && (
          txt("van_ban_giao", "Văn bản Đảng ủy giao", "span2")
        )}
        {ubktSupervision ? (
          <Field label="Đối tượng">
            <select disabled={readOnly} value={a.doi_tuong_mo_ta ?? ''} onChange={e => onChange({
              ...a, doi_tuong_mo_ta: e.target.value || null, doi_tuong_loai: DOI_TUONG_GIAM_SAT_UBKT[e.target.value] ?? null,
            })}>
              <option value="">-- chọn --</option>
              {readOnly && a.doi_tuong_mo_ta && !DOI_TUONG_GIAM_SAT_UBKT[a.doi_tuong_mo_ta] && <option>{a.doi_tuong_mo_ta}</option>}
              {Object.keys(DOI_TUONG_GIAM_SAT_UBKT).map(label => <option key={label}>{label}</option>)}
            </select>
          </Field>
        ) : !laHdndMttq && (
          <Field label="Loại đối tượng">
            <select disabled={readOnly || ubkt} value={a.doi_tuong_loai ?? ''} onChange={e => set('doi_tuong_loai', e.target.value || null)}>
              <option value="">-- chọn --</option>
              {Object.entries(DOI_TUONG).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </Field>
        )}
        {!ubktSupervision && txt('doi_tuong_mo_ta', 'Đối tượng (chức danh)', laHdndMttq ? 'span2' : undefined)}
        {!laHdndMttq && <>
          {num("so_dv", "Số đảng viên")}
          {num("so_cap_uy_vien", "Trong đó cấp ủy viên")}
          {num("so_to_chuc", "Số tổ chức đảng")}
        </>}
        {date("tu_ngay", specialized ? "Ngày bắt đầu" : "Từ ngày")}
        {date("den_ngay", "Đến ngày")}
        {!laHdndMttq && a.loai_hd === 'kiem_tra' && <>
          {num("kq_tot", "Kết quả: thực hiện tốt")}
          {num("kq_han_che", "Có hạn chế, khuyết điểm")}
          {num("kq_vi_pham", "Có vi phạm")}
          {((a.kq_vi_pham ?? 0) > 0 || (readOnly && (a.so_xem_xet_kl ?? 0) > 0)) && num("so_xem_xet_kl", "Số phải xem xét kỷ luật")}
          {showDocuments && txt("tb_ten", "Tên thông báo kết luận kiểm tra, giám sát", "span2")}
          {showNotice && <>
            {txt("tb_so", "Số thông báo kết luận")}
            {date("tb_ngay", "Ngày thông báo")}
          </>}
        </>}
        {!laHdndMttq && a.loai_hd === 'giam_sat' && <>
          {num("kq_tot", "Kết quả: thực hiện tốt")}
          {num("kq_han_che", "Có hạn chế, khuyết điểm")}
          {num("so_dau_hieu", "Phát hiện dấu hiệu vi phạm")}
          {num("so_chuyen_kt", "Đã chuyển kiểm tra")}
          {showDocuments && txt("tb_ten", "Tên thông báo kết luận kiểm tra, giám sát", "span2")}
          {showNotice && <>
            {txt("tb_so", specialized ? "Số thông báo kết luận" : "Số thông báo kết quả")}
            {date("tb_ngay", "Ngày thông báo")}
          </>}
        </>}
        {laHdndMttq && <>
          {num("so_kien_nghi", "Số kiến nghị")}
          {num("so_kn_da_th", "Kiến nghị đã được thực hiện")}
          {num("so_tt_to_chuc_dang", "Số trường hợp liên quan đảng viên đã thông tin cho tổ chức đảng", "span2")}
        </>}
      </div>}
    </div>
  )
}
