// CHE DO DEMO: bản sao JS của các hàm SQL báo cáo tháng (tdk_nop_thang, tdk_tk_xac_nhan, tdk_tk_luu_dau_ky, tdk_tk_luy_ke).
// Chỉ dùng xem thử giao diện; quy tắc thật nằm trong migration 20261231140000_so_lieu_ktgs_thang.sql.
import { LOAI, truong } from './thongKe/mau'

type Row = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
type Res = { data: unknown; error: { message: string } | null }

export function capTk(u: Row) {
  return u.bieu === 'X' ? 'F' : u.bieu === 'B' ? 'G' : u.bieu === 'A' ? (u.cap_tren ? 'J' : 'I') : null
}

export function khoiTaoThang(db: Record<string, Row[]>) {
  db.tdk_tk_bao_cao = []; db.tdk_tk_muc = []; db.tdk_tk_nhan_xet = []; db.tdk_tk_dau_ky = []
  for (const u of db.tdk_units) u.cap_tk = capTk(u)
  if (!db.tdk_periods.some(p => p.id === '2026-T12')) db.tdk_periods.push({
    id: '2026-T12', ten: 'Tháng 12 năm 2026', loai: 'thang', tu_ngay: '2026-12-01T00:00:00.000Z', den_ngay: '2026-12-31T00:00:00.000Z',
    han_nop: null, mo: true, han_nop_luc: null,
  })
}

let nxId = 1
function thamDinh(db: Record<string, Row[]>, id: string) {
  db.tdk_tk_nhan_xet = db.tdk_tk_nhan_xet.filter(x => x.bao_cao_id !== id)
  const thuTu: Record<string, number> = {}
  for (const m of db.tdk_tk_muc.filter(x => x.bao_cao_id === id).sort((a, b) => a.stt - b.stt)) {
    const l = LOAI[m.loai]
    const n = thuTu[m.loai] = (thuTu[m.loai] ?? 0) + 1
    const add = (noi_dung: string) => db.tdk_tk_nhan_xet.push({ id: nxId++, bao_cao_id: id, muc_id: m.id, noi_dung })
    const v = (k: string) => Number(m.so_lieu[k] ?? 0)
    const ten = (k: string) => truong(l, k)?.nhan ?? k
    if (!Object.values(m.so_lieu).some(x => Number(x) > 0)) { add(`${l.ten} (mục ${n}): chưa có số liệu.`); continue }
    for (const [con, cha] of l.le) if (v(con) > v(cha)) add(`${l.ten} (mục ${n}): "${ten(con)}" (${v(con)}) lớn hơn "${ten(cha)}" (${v(cha)}).`)
    for (const [cha, cs] of l.bang) {
      const tong = cs.reduce((s, k) => s + v(k), 0)
      if (tong !== v(cha)) add(`${l.ten} (mục ${n}): tổng ${cs.map(k => `"${ten(k)}"`).join(', ')} (${tong}) chưa bằng "${ten(cha)}" (${v(cha)}).`)
    }
  }
}

export function rpcThang(db: Record<string, Row[]>, admin: boolean, account: string, name: string, args: Row): Res | null {
  const err = (message: string) => ({ data: null, error: { message } })
  if (name === 'tdk_nop_thang') {
    const p = args.p ?? {}
    const per = db.tdk_periods.find(x => x.id === p.period_id)
    if (!per || per.loai !== 'thang' || !per.mo) return err('Kỳ báo cáo không mở.')
    const u = db.tdk_units.find(x => x.id === p.unit_id)
    if (!u || !['A', 'B', 'X'].includes(u.bieu) || (u.bieu === 'X' && !admin)) return err('Không tìm thấy đơn vị.')
    if ((p.nguoi_nop?.ho_ten ?? '').trim().length < 2) return err('Chưa nhập họ tên người nộp.')
    if ((p.nguoi_nop?.chuc_vu ?? '').trim().length < 2) return err('Chưa nhập chức vụ người nộp.')
    const phan = u.bieu === 'A' ? ['I'] : ['I', 'II']
    for (const e of p.muc ?? []) {
      const l = LOAI[e.loai]
      if (!l || !phan.includes(l.phan)) return err('Nội dung không thuộc phạm vi báo cáo của đơn vị.')
      for (const [k, x] of Object.entries(e.so_lieu ?? {})) {
        if (!truong(l, k)) return err('Mục khai không hợp lệ.')
        if (typeof x !== 'number' || x < 0 || (k !== 'so_tien' && !Number.isInteger(x))) return err('Số liệu không hợp lệ.')
      }
    }
    let bc = db.tdk_tk_bao_cao.find(x => x.unit_id === u.id && x.period_id === per.id)
    if (bc?.trang_thai === 'dat') return err('Báo cáo đã được Ủy ban Kiểm tra xác nhận. Muốn sửa, liên hệ Ủy ban Kiểm tra.')
    const fields = {
      trang_thai: 'da_nop', khong_phat_sinh: !(p.muc ?? []).length,
      ton: phan.includes('II') && typeof p.ton?.dv_phai_ke_khai === 'number' ? { dv_phai_ke_khai: p.ton.dv_phai_ke_khai } : {},
      nguoi_nop: p.nguoi_nop.ho_ten.trim(), chuc_vu_nguoi_nop: p.nguoi_nop.chuc_vu.trim(), dien_thoai_nguoi_nop: p.nguoi_nop.dien_thoai ?? null,
      ngay_nop: new Date().toISOString(), nguoi_duyet: null, ngay_duyet: null,
    }
    if (bc) Object.assign(bc, fields, { so_lan_nop: bc.so_lan_nop + 1 })
    else { bc = { id: crypto.randomUUID(), unit_id: u.id, period_id: per.id, so_lan_nop: 1, ly_do_tra_lai: null, ...fields }; db.tdk_tk_bao_cao.push(bc) }
    db.tdk_tk_muc = db.tdk_tk_muc.filter(x => x.bao_cao_id !== bc!.id)
    ;(p.muc ?? []).forEach((e: Row, i: number) => db.tdk_tk_muc.push({
      id: crypto.randomUUID(), bao_cao_id: bc!.id, loai: e.loai, mo_ta: e.mo_ta || null, so_vb: e.so_vb || null, ngay_vb: e.ngay_vb ?? null,
      so_lieu: Object.fromEntries(Object.entries(e.so_lieu ?? {}).filter(([, x]) => Number(x) > 0)), thong_tin: e.thong_tin ?? {}, stt: i + 1,
    }))
    thamDinh(db, bc.id)
    return { data: 'ok', error: null }
  }
  if (!['tdk_tk_xac_nhan', 'tdk_tk_luu_dau_ky', 'tdk_tk_luy_ke'].includes(name)) return null
  if (!admin) return err('Không có quyền.')
  if (name === 'tdk_tk_xac_nhan') {
    const bc = db.tdk_tk_bao_cao.find(x => x.id === args.p_id)
    if (!bc) return err('Không tìm thấy báo cáo.')
    if (!args.p_dat && (args.p_ly_do ?? '').trim().length < 3) return err('Chưa nhập lý do trả lại.')
    Object.assign(bc, { trang_thai: args.p_dat ? 'dat' : 'tra_lai', ly_do_tra_lai: args.p_dat ? null : args.p_ly_do.trim(),
      nguoi_duyet: account, ngay_duyet: new Date().toISOString() })
    return { data: 'ok', error: null }
  }
  if (name === 'tdk_tk_luu_dau_ky') {
    db.tdk_tk_dau_ky = db.tdk_tk_dau_ky.filter(x => x.nam !== args.p_nam)
    for (const r of args.p_rows) db.tdk_tk_dau_ky.push({ nam: args.p_nam, den_thang: args.p_den_thang, ...r })
    if (!args.p_rows.length) db.tdk_tk_dau_ky.push({ nam: args.p_nam, den_thang: args.p_den_thang, dong: 9, cot: 'F', gia_tri: 0 })
    return { data: args.p_rows.length, error: null }
  }
  // tdk_tk_luy_ke
  const dau = Math.max(0, ...db.tdk_tk_dau_ky.filter(x => x.nam === args.p_nam).map(x => x.den_thang))
  const out: Record<string, number> = {}
  const add = (dong: number, cot: string, v: number) => { const k = dong + '|' + cot; out[k] = (out[k] ?? 0) + v }
  const ton: Record<string, number> = {}
  const bcs = db.tdk_tk_bao_cao.filter(b => {
    const per = db.tdk_periods.find(x => x.id === b.period_id)
    const t = per ? Number(String(per.tu_ngay).slice(5, 7)) : 0
    return b.trang_thai === 'dat' && per?.loai === 'thang' && Number(String(per.tu_ngay).slice(0, 4)) === args.p_nam && t > dau && t <= args.p_thang
  })
  for (const b of bcs) {
    const cot = db.tdk_units.find(u => u.id === b.unit_id)?.cap_tk
    if (!cot) continue
    for (const m of db.tdk_tk_muc.filter(x => x.bao_cao_id === b.id)) for (const [k, v] of Object.entries(m.so_lieu)) {
      const t = truong(LOAI[m.loai], k)
      if (t) add(t.dong, cot, Number(v))
    }
    if (typeof b.ton?.dv_phai_ke_khai === 'number') ton[cot] = (ton[cot] ?? 0) + b.ton.dv_phai_ke_khai
  }
  for (const [cot, v] of Object.entries(ton)) add(199, cot, v)
  for (const k of db.tdk_tk_dau_ky.filter(x => x.nam === args.p_nam)) if (!(k.dong === 199 && ton[k.cot] !== undefined)) add(k.dong, k.cot, Number(k.gia_tri))
  return { data: Object.entries(out).map(([k, gia_tri]) => ({ dong: Number(k.split('|')[0]), cot: k.split('|')[1], gia_tri })), error: null }
}
