// Khai các cuộc kiểm tra, giám sát và vụ việc phát sinh trong tháng (dùng chung cho đơn vị và UBKT).
import { Field } from '../ui'
import type { Loai, Muc } from './mau'
import { KIEU_CHON, LOAI, loaiCuaDonVi, luaChon, luaChonPhu, mucMoi, nhomHienThi, quySoLieu } from './mau'

type Props = {
  bieu: string
  phan: 'I' | 'II'
  muc: Muc[]
  readOnly?: boolean
  onChange?: (muc: Muc[]) => void
  nhanXet?: Record<string, string[]>   // chỉ UBKT xem
}

const DOI_TUONG: Record<string, string> = { to_chuc_dang: 'Tổ chức đảng', dang_vien: 'Đảng viên' }

export default function MucThang({ bieu, phan, muc, readOnly, onChange, nhanXet }: Props) {
  const ds = loaiCuaDonVi(bieu, phan)
  const sua = (key: string, next: Muc) => onChange?.(muc.map(m => m._key === key ? next : m))
  const xoa = (key: string) => onChange?.(muc.filter(m => m._key !== key))
  const them = (loai: string) => onChange?.([...muc, mucMoi(loai, bieu)])

  return <div className="tk-loai-list">
    {ds.map(l => {
      const cua = muc.filter(m => m.loai === l.ma)
      if (readOnly && !cua.length) return null
      return <section className="tk-loai" key={l.ma} aria-label={l.ten}>
        <div className="tk-loai-head">
          <h3>{l.ten}{cua.length > 0 && <span className="count">{cua.length}</span>}</h3>
          {!readOnly && <button type="button" onClick={() => them(l.ma)}>
            {l.kieu === 'vu_viec' ? 'Thêm vụ việc' : 'Thêm cuộc'}</button>}
        </div>
        {cua.map((m, i) => <MucCard key={m._key} loai={l} m={m} stt={i + 1} bieu={bieu} readOnly={readOnly}
          nhanXet={nhanXet?.[m._key]} onChange={next => sua(m._key, next)} onRemove={() => xoa(m._key)} />)}
      </section>
    })}
    {readOnly && !muc.some(m => LOAI[m.loai]?.phan === phan) && <p className="empty">Không phát sinh.</p>}
  </div>
}

function MucCard({ loai, m, stt, bieu, readOnly, nhanXet, onChange, onRemove }: {
  loai: Loai; m: Muc; stt: number; bieu: string; readOnly?: boolean; nhanXet?: string[]
  onChange: (m: Muc) => void; onRemove: () => void
}) {
  const setTT = (k: string, v: string | number | boolean) => onChange({ ...m, thong_tin: { ...m.thong_tin, [k]: v } })
  const setSo = (k: string, v: string) => {
    const so_lieu = { ...m.so_lieu }
    if (v === '') delete so_lieu[k]
    else so_lieu[k] = Math.max(0, k === 'so_tien' ? Number(v) : Math.trunc(Number(v)))
    onChange({ ...m, so_lieu })
  }
  const chon = KIEU_CHON.has(loai.ma)
  const quy = quySoLieu(m)
  const nhom = nhomHienThi(loai, bieu)
  const doiTuongs = nhom.map(n => n.doi_tuong).filter(d => d !== 'vu_viec')
  const dt = m.thong_tin.doi_tuong as string
  const opts = luaChon(loai, dt)
  const phu = luaChonPhu(loai, dt, m.thong_tin.chon)
  const tcOrKn = loai.ma.endsWith('_TC') || loai.ma.endsWith('_KN')
  const laKN = loai.ma.endsWith('_KN')

  return <div className={'card tk-muc' + (nhanXet?.length ? ' card-cb' : '')}>
    <div className="card-head">
      <span className="card-no">{stt}</span>
      <strong className="grow">{loai.kieu === 'vu_viec' ? 'Vụ việc ' : 'Cuộc '}{stt}</strong>
      {!readOnly && <button type="button" className="link danger" onClick={onRemove}>Xóa</button>}
    </div>
    {nhanXet?.length ? <ul className="tk-nhan-xet">{nhanXet.map((x, i) => <li key={i}>{x}</li>)}</ul> : null}
    {readOnly ? <dl className="facts tk-facts">
      <div><dt>Nội dung, đối tượng</dt><dd>{m.mo_ta || 'Chưa ghi'}</dd></div>
      {(m.so_vb || m.ngay_vb) && <div><dt>Văn bản kết luận, quyết định</dt><dd>{[m.so_vb, m.ngay_vb].filter(Boolean).join(', ')}</dd></div>}
    </dl> : <div className="grid">
      <Field className="span2" label="Nội dung, đối tượng (ghi chức danh, tên tổ chức đảng)" maxLength={500}
        disabled={readOnly} value={m.mo_ta} onChange={e => onChange({ ...m, mo_ta: e.target.value })} />
      <Field label="Số văn bản kết luận, quyết định" maxLength={100} disabled={readOnly} value={m.so_vb}
        onChange={e => onChange({ ...m, so_vb: e.target.value })} />
      <Field label="Ngày văn bản" placeholder="dd/mm/yyyy" inputMode="numeric" maxLength={10} disabled={readOnly}
        value={m.ngay_vb} onChange={e => onChange({ ...m, ngay_vb: e.target.value })} />
    </div>}

    {chon ? <div className="tk-chon">
      {doiTuongs.length > 1 && <fieldset disabled={readOnly}>
        <legend>Đối tượng</legend>
        {doiTuongs.map(d => <label key={d} className="check"><input type="radio" name={m._key + 'dt'} checked={dt === d}
          onChange={() => onChange({ ...m, thong_tin: { doi_tuong: d, so_luong: m.thong_tin.so_luong ?? 1 } })} />{DOI_TUONG[d]}</label>)}
      </fieldset>}
      {dt && !tcOrKn && <div className="grid">
        <Field label={dt === 'to_chuc_dang' ? 'Số tổ chức đảng' : 'Số đảng viên'} type="number" min={1} disabled={readOnly}
          value={String(m.thong_tin.so_luong ?? '')} onChange={e => setTT('so_luong', e.target.value === '' ? '' : Math.max(0, Math.trunc(Number(e.target.value))))} />
        {dt === 'dang_vien' && loai.ma.endsWith('_KL') && <Field label="Trong đó: là cấp ủy viên các cấp" type="number" min={0} disabled={readOnly}
          value={String(m.thong_tin.so_cuv ?? '')} onChange={e => setTT('so_cuv', e.target.value === '' ? '' : Math.max(0, Math.trunc(Number(e.target.value))))} />}
      </div>}
      {dt && <fieldset disabled={readOnly}>
        <legend>{loai.ma.endsWith('_KL') ? 'Hình thức kỷ luật' : loai.ma.endsWith('_XLK') ? 'Hình thức xử lý' : laKN ? 'Kết quả' : 'Kết luận'}</legend>
        {opts.map(o => <label key={o.khoa} className="check"><input type="radio" name={m._key + 'chon'} checked={m.thong_tin.chon === o.khoa}
          onChange={() => onChange({ ...m, thong_tin: { doi_tuong: dt, so_luong: m.thong_tin.so_luong ?? 1, so_cuv: m.thong_tin.so_cuv ?? '', chon: o.khoa } })} />{o.nhan}</label>)}
      </fieldset>}
      {phu.length > 0 && <fieldset disabled={readOnly}>
        <legend>{laKN ? 'Thay đổi mức kỷ luật' : 'Trong đó'}</legend>
        {phu.map(o => laKN
          ? <label key={o.khoa} className="check"><input type="radio" name={m._key + 'phu'} checked={m.thong_tin.phu === o.khoa}
            onChange={() => setTT('phu', o.khoa)} />{o.nhan}</label>
          : <label key={o.khoa} className="check"><input type="checkbox" checked={Boolean(m.thong_tin[o.khoa])}
            onChange={e => setTT(o.khoa, e.target.checked)} />{o.nhan}</label>)}
      </fieldset>}
    </div> : nhom.filter(n => !readOnly || n.truong.some(t => (quy[t.khoa] ?? 0) > 0)).map(n => <div className="tk-nhom" key={n.ten}>
      <div className="tk-nhom-ten">{n.ten}</div>
      <div className="tk-truong">
        {n.truong.filter(t => !readOnly || (quy[t.khoa] ?? 0) > 0).map(t => <label key={t.khoa} className={'tk-o cap-' + Math.min(t.cap, 3)}>
          <span>{t.nhan}</span>
          {readOnly ? <span className="number-display">{quy[t.khoa] ?? 0}</span>
            : <input type="number" min={0} step={t.khoa === 'so_tien' ? 'any' : 1} inputMode="numeric"
              value={m.so_lieu[t.khoa] ?? ''} onChange={e => setSo(t.khoa, e.target.value)} />}
        </label>)}
      </div>
    </div>)}
  </div>
}
