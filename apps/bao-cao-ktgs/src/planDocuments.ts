import type { PlanDocument, Report } from './lib'

export const blankPlanDocument: PlanDocument = { loai: null, so: null, ngay: null, trich_yeu: null }
export const planDocumentTypes = { chuong_trinh: 'Chương trình', ke_hoach: 'Kế hoạch' }

export function hasPlanDocument(row: PlanDocument) {
  return Boolean(row.loai || row.so?.trim() || row.ngay || row.trich_yeu?.trim())
}

export function normalizeDraftReport(old: Report & {
  kh_so?: string | null; kh_ngay?: string | null; ten_chuong_trinh?: unknown; kh_so_kt?: unknown; kh_so_gs?: unknown
}): Report {
  const { kh_so, kh_ngay, ten_chuong_trinh, kh_so_kt, kh_so_gs, ...report } = old
  void ten_chuong_trinh; void kh_so_kt; void kh_so_gs
  return {
    ...report,
    van_ban_kh: report.van_ban_kh ?? (kh_so || kh_ngay
      ? [{ loai: 'ke_hoach', so: kh_so ?? null, ngay: kh_ngay ?? null, trich_yeu: null }] : []),
  }
}
