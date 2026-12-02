import type { Activity, ReportStage } from './lib'

export const memberNumbers = ['tong_dv','dv_chinh_thuc','dv_du_bi','dv_mien_sh','so_cap_uy_vien'] as const
export const planNumbers = ['kh_so_kt','kh_so_gs'] as const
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

export function requiredReportNumbers(form: string, stage?: ReportStage) {
  const party = form === 'A' || form === 'B'
  return [
    ...(!stage || stage === 'plan' ? [...(party ? memberNumbers : []), ...(party || form === 'C' ? planNumbers : [])] : []),
    ...((!stage || stage === 'discipline') && party ? disciplineNumbers : []),
  ]
}

export function invalidNumber(value: unknown) {
  return typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 2147483647
}
