// Xuất tệp nộp UBKT Thành ủy đúng mẫu (giữ nguyên định dạng mẫu, chỉ ghi số và tên đơn vị),
// và đọc tệp đã nộp tháng trước làm số liệu đầu kỳ.
import * as XLSX from 'xlsx'
import type { BangSo } from './mau'
import { COT_SO, MAU, o, tongCong } from './mau'

export const TEN_DON_VI_THANH_UY = 'Đảng ủy phường Tân Mỹ'
const MAU_URL = import.meta.env.BASE_URL + 'mau/mau-thong-ke-ktgs.xlsx'

function ghiO(xml: string, ref: string, so: number) {
  const v = Number.isInteger(so) ? String(so) : String(Math.round(so * 100) / 100)
  // Ô có sẵn trong mẫu ở dạng <c r="D9" s="6"/>
  const re = new RegExp(`<c r="${ref}"( s="\\d+")?\\s*/>`)
  if (re.test(xml)) return xml.replace(re, (_m, s) => `<c r="${ref}"${s ?? ''}><v>${v}</v></c>`)
  const re2 = new RegExp(`<c r="${ref}"([^>]*?)>.*?</c>`)
  if (re2.test(xml)) return xml.replace(re2, (_m, attrs: string) => `<c r="${ref}"${/ s="\d+"/.exec(attrs)?.[0] ?? ''}><v>${v}</v></c>`)
  throw new Error('Mẫu không có ô ' + ref)
}

export async function taoTepNop(bang: BangSo): Promise<Blob> {
  const res = await fetch(MAU_URL)
  if (!res.ok) throw new Error('Chưa tải được mẫu thống kê.')
  const cfb = XLSX.CFB.read(new Uint8Array(await res.arrayBuffer()), { type: 'array' })
  const entry = XLSX.CFB.find(cfb, '/xl/worksheets/sheet1.xml')
  if (!entry?.content) throw new Error('Mẫu thống kê không đúng.')
  let xml = new TextDecoder().decode(entry.content as Uint8Array)
  for (const d of MAU.dong) {
    if (!d.du_lieu) continue
    for (const c of COT_SO) xml = ghiO(xml, c + d.dong, bang[o(d.dong, c)] ?? 0)
    xml = ghiO(xml, 'C' + d.dong, tongCong(bang, d.dong))
  }
  // Ô K1: tên đơn vị đúng theo sheet "Danh sach don vi".
  xml = xml.replace(/<c r="K1"([^>]*?)(\/>|>.*?<\/c>)/, (_m, attrs: string) => {
    const style = / s="\d+"/.exec(attrs)?.[0] ?? ''
    return `<c r="K1"${style} t="inlineStr"><is><t>${TEN_DON_VI_THANH_UY}</t></is></c>`
  })
  entry.content = new TextEncoder().encode(xml)
  const out = XLSX.CFB.write(cfb, { fileType: 'zip', type: 'array', compression: true }) as ArrayBuffer | number[]
  return new Blob([out instanceof ArrayBuffer ? out : new Uint8Array(out)],
    { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}

export type DauKy = { dong: number; cot: string; gia_tri: number }

// Đọc tệp đã nộp UBKT Thành ủy: sheet "Tong hop", cột D–J của các dòng có số liệu.
export async function docTepDauKy(file: File): Promise<DauKy[]> {
  const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' })
  const ws = wb.Sheets['Tong hop']
  if (!ws) throw new Error('Tệp không có sheet "Tong hop".')
  const tt = ws['A3']?.v
  if (String(tt ?? '').trim() !== 'TT') throw new Error('Tệp không đúng mẫu thống kê (thiếu cột "TT").')
  const out: DauKy[] = []
  for (const d of MAU.dong) {
    if (!d.du_lieu) continue
    const noiDung = String(ws['B' + d.dong]?.v ?? '').trim()
    if (noiDung !== d.noi_dung.trim()) throw new Error(`Dòng ${d.dong} của tệp không khớp mẫu thống kê.`)
    for (const c of COT_SO) {
      const v = ws[c + d.dong]?.v
      if (v === undefined || v === null || v === '') continue
      const n = Number(v)
      if (!Number.isFinite(n) || n < 0) throw new Error(`Ô ${c}${d.dong} không phải số hợp lệ.`)
      if (n > 0) out.push({ dong: d.dong, cot: c, gia_tri: n })
    }
  }
  return out
}

export function taiVe(blob: Blob, ten: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = ten
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
