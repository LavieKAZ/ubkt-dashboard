// Khung số liệu kiểm tra, giám sát hằng tháng theo mẫu thống kê của UBKT Thành ủy.
// mau.json sinh bằng scripts/gen_thong_ke.py từ public/mau/mau-thong-ke-ktgs.xlsx; không sửa tay.
import data from './mau.json'

export type Truong = { khoa: string; dong: number; nhan: string; cap: number }
export type Nhom = { ten: string; doi_tuong: 'to_chuc_dang' | 'dang_vien' | 'vu_viec'; truong: Truong[] }
export type Loai = { ma: string; phan: 'I' | 'II'; ten: string; kieu: 'cuoc' | 'vu_viec'; nhom: Nhom[]; le: [string, string][]; bang: [string, string[]][] }
export type Dong = { dong: number; tt: string; noi_dung: string; du_lieu: boolean; ton: boolean }
export type SoLieu = Record<string, number>
export type ThongTin = Record<string, string | number | boolean>
export type Muc = { _key: string; loai: string; mo_ta: string; so_vb: string; ngay_vb: string; so_lieu: SoLieu; thong_tin: ThongTin }
export type BanNhap = { muc: Muc[]; dv_phai_ke_khai: number | null; v: 1 }

export const MAU = data as unknown as { nguon: string; cot: Record<string, string>; dong: Dong[]; loai: Loai[] }
export const LOAI = Object.fromEntries(MAU.loai.map(l => [l.ma, l])) as Record<string, Loai>
export const COT_SO = ['D', 'E', 'F', 'G', 'H', 'I', 'J'] as const
export const PHAN: Record<'I' | 'II', string> = {
  I: 'Kiểm tra, giám sát của cấp ủy các cấp và chi bộ',
  II: 'Kiểm tra, giám sát của UBKT các cấp',
}
export const TEN_DONG = Object.fromEntries(MAU.dong.map(d => [d.dong, d.noi_dung.trim()])) as Record<number, string>

// Vụ việc khai bằng lựa chọn; hệ thống tự quy ra số liệu theo mẫu.
export const KIEU_CHON = new Set(['I_KL', 'II_KL', 'I_XLK', 'II_XLK', 'I_TC', 'II_TC', 'I_KN', 'II_KN'])

export const truong = (loai: Loai, khoa: string) => loai.nhom.flatMap(n => n.truong).find(t => t.khoa === khoa)
export const nhan = (loai: Loai, khoa: string) => truong(loai, khoa)?.nhan ?? khoa

// Chi bộ không có tổ chức đảng cấp dưới: ẩn nhóm "tổ chức đảng".
export function nhomHienThi(loai: Loai, bieu: string) {
  return loai.nhom.filter(n => bieu !== 'A' || n.doi_tuong !== 'to_chuc_dang')
}
export function loaiCuaDonVi(bieu: string, phan: 'I' | 'II') {
  if (phan === 'II' && bieu === 'A') return []
  return MAU.loai.filter(l => l.phan === phan && nhomHienThi(l, bieu).length)
}

export function mucMoi(loai: string, bieu: string): Muc {
  const thong_tin: ThongTin = {}
  if (KIEU_CHON.has(loai)) {
    const l = LOAI[loai]
    if (l.nhom.some(n => n.doi_tuong === 'to_chuc_dang') && bieu !== 'A') thong_tin.doi_tuong = ''
    else thong_tin.doi_tuong = 'dang_vien'
    thong_tin.so_luong = 1
  }
  return { _key: crypto.randomUUID(), loai, mo_ta: '', so_vb: '', ngay_vb: '', so_lieu: {}, thong_tin }
}

const tienTo = (doiTuong: unknown) => doiTuong === 'to_chuc_dang' ? 'tc' : 'dv'

// Các lựa chọn của vụ việc (tên lấy nguyên văn dòng mẫu).
export function luaChon(loai: Loai, doiTuong: unknown) {
  const p = tienTo(doiTuong)
  const pick = (keys: string[]) => keys.filter(k => truong(loai, k)).map(k => ({ khoa: k, nhan: nhan(loai, k) }))
  if (loai.ma.endsWith('_KL')) return pick(p === 'tc' ? ['tc_khien_trach', 'tc_canh_cao', 'tc_giai_tan'] : ['dv_khien_trach', 'dv_canh_cao', 'dv_cach_chuc', 'dv_khai_tru'])
  if (loai.ma.endsWith('_XLK')) return pick(['dinh_chi_dang', 'dinh_chi_cap_uy', 'xoa_ten'])
  if (loai.ma.endsWith('_TC')) return pick([p + '_rut_don', p + '_chua_co_so', p + '_to_sai', p + '_to_dung'])
  if (loai.ma.endsWith('_KN')) return pick([p + '_rut_don', p + '_giu_nguyen', p + '_thay_doi'])
  return []
}
export function luaChonPhu(loai: Loai, doiTuong: unknown, chon: unknown) {
  const p = tienTo(doiTuong)
  const pick = (keys: string[]) => keys.filter(k => truong(loai, k)).map(k => ({ khoa: k, nhan: nhan(loai, k) }))
  if (loai.ma.endsWith('_TC') && chon === p + '_to_dung') return pick([p + '_dung_vp', p + '_phai_kl', p + '_da_kl'])
  if (loai.ma.endsWith('_KN') && chon === p + '_thay_doi') return pick([p + '_tang', p + '_giam', p + '_xoa'])
  return []
}

// Quy lựa chọn thành số liệu theo dòng mẫu.
export function quySoLieu(m: Muc): SoLieu {
  const l = LOAI[m.loai]
  if (!l || !KIEU_CHON.has(m.loai)) return m.so_lieu
  const t = m.thong_tin
  const dt = t.doi_tuong
  if (!dt) return {}
  const p = tienTo(dt)
  const n = Math.max(0, Math.trunc(Number(t.so_luong) || 0))
  const chon = String(t.chon ?? '')
  const out: SoLieu = {}
  const add = (k: string, v: number) => { if (v > 0 && truong(l, k)) out[k] = (out[k] ?? 0) + v }
  if (l.ma.endsWith('_KL')) {
    add(p + '_kl', n)
    if (p === 'dv') add('dv_cuv', Math.min(n, Math.max(0, Math.trunc(Number(t.so_cuv) || 0))))
    if (chon) add(chon, n)
  } else if (l.ma.endsWith('_XLK')) {
    add('xlk', n)
    if (chon) add(chon, n)
  } else if (l.ma.endsWith('_TC') || l.ma.endsWith('_KN')) {
    add(p + '_so', 1)
    if (chon) add(chon, 1)
    if (l.ma.endsWith('_TC')) {
      if (chon === p + '_to_dung') for (const k of ['_dung_vp', '_phai_kl', '_da_kl']) if (t[p + k]) add(p + k, 1)
    } else if (chon === p + '_thay_doi' && t.phu) add(String(t.phu), 1)
  }
  return out
}

export function coSoLieu(m: Muc) {
  return Object.values(quySoLieu(m)).some(v => v > 0)
}

// Đổi ngày dd/mm/yyyy <-> yyyy-mm-dd
export function ngayISO(v: string) {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(v.trim())
  if (!m) return null
  const iso = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`
  const d = new Date(iso + 'T00:00:00Z')
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== iso ? null : iso
}

// Bảng lũy kế: { 'dong|cot': giá trị }
export type BangSo = Record<string, number>
export const o = (dong: number, cot: string) => dong + '|' + cot
export function tongCong(b: BangSo, dong: number) {
  return COT_SO.reduce((s, c) => s + (b[o(dong, c)] ?? 0), 0)
}
