import type { Activity, ReportStage } from './lib'

export const memberNumbers = ['tong_dv','dv_chinh_thuc','dv_du_bi','dv_mien_sh','so_cap_uy_vien'] as const
export const ubktNumberFields = [
  ['ubkt_xem_xet_kl', 'Số trường hợp xem xét, kết luận vi phạm kỷ luật'],
  ['ubkt_kl_quyet_dinh', 'Số trường hợp ủy ban kiểm tra quyết định thi hành kỷ luật'],
  ['ubkt_kl_de_nghi', 'Số trường hợp đề nghị cấp ủy thi hành kỷ luật'],
  ['ubkt_to_cao', 'Số tố cáo đối với tổ chức đảng, đảng viên đã giải quyết'],
  ['ubkt_khieu_nai', 'Số khiếu nại về kỷ luật Đảng đã giải quyết'],
] as const
export const ubktNumbers = ubktNumberFields.map(([key]) => key)

export const UBKT_INSPECTION_TARGET: Readonly<Partial<Record<string, string>>> = {
  dau_hieu: 'dang_vien',
  dau_hieu_tc: 'to_chuc_dang',
  nhiem_vu_ktgs: 'to_chuc_dang',
  tai_chinh: 'to_chuc_dang',
}
export const DOI_TUONG_GIAM_SAT_UBKT: Readonly<Partial<Record<string, string>>> = {
  'Cấp ủy viên cùng cấp': 'dang_vien',
  'Cán bộ diện cấp ủy cùng cấp quản lý': 'dang_vien',
  'Tổ chức đảng cấp dưới': 'to_chuc_dang',
}

export const disciplineNumbers = ['so_to_cao','so_ky_luat'] as const
export const commonActivityNumbers = ['so_dv','so_cap_uy_vien','so_to_chuc','kq_tot','kq_han_che'] as const
export const inspectionNumbers = ['kq_vi_pham','so_xem_xet_kl'] as const
export const supervisionNumbers = ['so_dau_hieu','so_chuyen_kt'] as const
export const civicNumbers = ['so_kien_nghi','so_kn_da_th','so_tt_to_chuc_dang'] as const
export const CHU_THE_D = ['Thường trực HĐND','Ban Kinh tế - Ngân sách','Ban Văn hóa - Xã hội']

export function activityStage(activity: Pick<Activity, 'chu_the' | 'loai_hd'>): ReportStage {
  return activity.chu_the === 'ubkt' ? 'commission' : activity.loai_hd === 'kiem_tra' ? 'inspection' : 'supervision'
}

export function requiredActivityNumbers(a: Pick<Activity, 'chu_the' | 'loai_hd' | 'kq_vi_pham'>) {
  if (a.chu_the === 'hdnd' || a.chu_the === 'mttq') return civicNumbers
  if (a.loai_hd === 'giam_sat') return [...commonActivityNumbers, ...supervisionNumbers]
  return [...commonActivityNumbers, 'kq_vi_pham' as const, ...((a.kq_vi_pham ?? 0) > 0 ? ['so_xem_xet_kl' as const] : [])]
}

export function requiredReportNumbers(form: string, stage?: ReportStage, coUbkt?: boolean | null) {
  const party = form === 'A' || form === 'B'
  return [
    ...(!stage || stage === 'plan' ? party ? memberNumbers : [] : []),
    ...((!stage || stage === 'commission') && form === 'B' && coUbkt === true ? ubktNumbers : []),
    ...((!stage || stage === 'discipline') && party ? disciplineNumbers : []),
  ]
}

export function invalidNumber(value: unknown) {
  return typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 2147483647
}
