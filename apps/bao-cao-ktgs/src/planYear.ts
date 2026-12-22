export const tenKeHoach = 'Kế hoạch kiểm tra, giám sát năm 2027'
export const tinhTrang = {
  trong: 'Chưa khai',
  chua: 'Chưa xây dựng',
  du_thao: 'Đang dự thảo',
  ban_hanh: 'Đã ban hành',
}
export const hienNgay = (value?: string) => (value ? value.split('-').reverse().join('/') : 'Chưa đặt hạn')

export function ngayHopLe(s: string) {
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(s)) return null
  const iso = s.split('/').reverse().join('-')
  const day = new Date(iso)
  return !isNaN(day.getTime()) && day.toISOString().slice(0, 10) === iso ? iso : null
}
