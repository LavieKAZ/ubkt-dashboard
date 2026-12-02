import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { demoClient } from './demo'

// VITE_DEMO=1: chay bang du lieu mau trong trinh duyet, khong can Supabase.
export const DEMO = import.meta.env.VITE_DEMO === '1'

declare global {
  interface Window {
    UBKT_SUPABASE_URL?: string
    UBKT_SUPABASE_ANON_KEY?: string
  }
}

// Dùng storageKey mặc định của Supabase theo URL dự án, giống Dashboard.
export const supabase: SupabaseClient = DEMO
  ? (demoClient as unknown as SupabaseClient)
  : createClient(window.UBKT_SUPABASE_URL?.trim() ?? '', window.UBKT_SUPABASE_ANON_KEY?.trim() ?? '')

export type Unit = {
  id: string; ten: string; nhom: string; bieu: 'A' | 'B' | 'C' | 'D' | 'E' | 'X'
  cap_tren: string | null; linh_vuc: string[]; tai_khoan: string | null; stt: number | null
}
export type Period = { id: string; ten: string; loai: 'nam' | '6_thang'; tu_ngay: string; den_ngay: string; han_nop: string | null; mo: boolean }
export type CatalogItem = {
  ma: string; ten: string; loai_hd: string; hinh_thuc: string | null; dung_cho: string[]
  linh_vuc: string | null; thuoc_ubkt: boolean; cap_tren_giao: boolean; chi_ubkt_cap_tren: boolean; stt: number
}
export type Rule = { ma: string; mo_ta: string; muc: string; ap_dung: string; can_cu: string; can_cu_nguyen_van: string | null; bat: boolean }
export type Report = {
  id?: string; unit_id: string; period_id: string; trang_thai: string
  tong_dv: number | null; dv_chinh_thuc: number | null; dv_du_bi: number | null; dv_mien_sh: number | null
  so_cap_uy_vien: number | null; co_chi_uy: boolean | null
  kh_so: string | null; kh_ngay: string | null; kh_so_kt: number | null; kh_so_gs: number | null
  co_ubkt: boolean; so_to_cao: number; so_ky_luat: number; ky_luat_chi_tiet: string | null
  nguoi_lap: string | null; ngay_nop: string | null; nhan_dinh: string | null
  nguoi_duyet: string | null; ngay_duyet: string | null
  nguoi_nop?: string | null; chuc_vu_nguoi_nop?: string | null; dien_thoai_nguoi_nop?: string | null
}
export type Submission = {
  id: number; nguoi_nop: string; chuc_vu: string | null; dien_thoai: string | null; so_cuoc: number; ngay_nop: string
}
export type Activity = {
  id?: string; _key: string; report_id?: string
  chu_the: string; loai_hd: 'kiem_tra' | 'giam_sat'; hinh_thuc: string | null; vai_tro: string | null
  chu_the_cu_the: string | null; so_vb: string | null; ngay_vb: string | null; van_ban_giao: string | null
  noi_dung_ma: string | null; noi_dung_mo_ta: string | null
  doi_tuong_loai: string | null; doi_tuong_mo_ta: string | null
  so_dv: number; so_cap_uy_vien: number; so_to_chuc: number
  tu_ngay: string | null; den_ngay: string | null
  kq_tot: number; kq_han_che: number; kq_vi_pham: number; so_xem_xet_kl: number
  tb_so: string | null; tb_ngay: string | null
  so_dau_hieu: number; so_chuyen_kt: number
  so_kien_nghi: number; so_kn_da_th: number; so_tt_to_chuc_dang: number
  stt: number | null
}
export type ReportStage = 'plan' | 'inspection' | 'supervision' | 'commission' | 'discipline'
export type ReportDraft = { report: Report; activities: Activity[] }
export type Finding = { id: number; report_id: string; activity_id: string | null; rule_ma: string; muc: string; noi_dung: string }

export const TRANG_THAI: Record<string, string> = {
  nhap: 'Đang nhập', da_nop: 'Đã nộp, chờ thẩm định', tra_lai: 'Trả lại, cần bổ sung', dat: 'Đã thẩm định',
}
export const MUC: Record<string, string> = { loi: 'Lỗi', canh_bao: 'Cảnh báo', tam_hoan: 'Tạm hoãn' }

export const HINH_THUC: Record<string, Record<string, Record<string, string>>> = {
  cap_uy: {
    kiem_tra: { chap_hanh: 'Kiểm tra chấp hành, chuyên đề', dau_hieu: 'Kiểm tra khi có dấu hiệu vi phạm' },
    giam_sat: { chuyen_de: 'Giám sát chuyên đề', thuong_xuyen: 'Giám sát thường xuyên' },
  },
  ubkt: {
    kiem_tra: {
      dau_hieu: 'Kiểm tra khi có dấu hiệu vi phạm',
      nhiem_vu_ktgs: 'Kiểm tra việc thực hiện nhiệm vụ kiểm tra, giám sát và thi hành kỷ luật đảng',
      tai_chinh: 'Kiểm tra tài chính đảng',
    },
    giam_sat: { chuyen_de: 'Giám sát chuyên đề', thuong_xuyen: 'Giám sát thường xuyên' },
  },
  tham_muu: {
    kiem_tra: { theo_chuc_nang: 'Kiểm tra theo chức năng, nhiệm vụ' },
    giam_sat: { chuyen_de: 'Giám sát chuyên đề', thuong_xuyen: 'Giám sát thường xuyên' },
  },
  hdnd: {
    giam_sat: {
      chuyen_de: 'Giám sát chuyên đề', chat_van: 'Chất vấn', xem_xet_bao_cao: 'Xem xét báo cáo',
      kien_nghi_cu_tri: 'Giám sát việc giải quyết kiến nghị cử tri', thuong_xuyen: 'Giám sát thường xuyên',
    },
  },
  mttq: {
    giam_sat: {
      chuyen_de: 'Giám sát chuyên đề', thuong_xuyen: 'Giám sát thường xuyên',
      ttnd: 'Giám sát qua Ban Thanh tra nhân dân', dau_tu_cong_dong: 'Giám sát đầu tư của cộng đồng',
    },
  },
}

export const DOI_TUONG: Record<string, string> = {
  dang_vien: 'Đảng viên', to_chuc_dang: 'Tổ chức đảng', ngoai_dang: 'Cơ quan, đơn vị, người ngoài Đảng',
}

export const CHU_THE_D = ['Thường trực HĐND', 'Ban Kinh tế - Ngân sách', 'Ban Văn hóa - Xã hội', 'Ban Pháp chế', 'Tổ đại biểu HĐND', 'Đại biểu HĐND']
export const CHU_THE_E = ['Ủy ban MTTQ phường', 'Công đoàn', 'Hội Nông dân', 'Hội Liên hiệp Phụ nữ', 'Đoàn Thanh niên', 'Hội Cựu chiến binh', 'Ban Thanh tra nhân dân', 'Ban Giám sát đầu tư của cộng đồng']

export function emptyActivity(chu_the: string, loai_hd: 'kiem_tra' | 'giam_sat'): Activity {
  return {
    _key: crypto.randomUUID(), chu_the, loai_hd, hinh_thuc: null, vai_tro: null, chu_the_cu_the: null,
    so_vb: null, ngay_vb: null, van_ban_giao: null, noi_dung_ma: null, noi_dung_mo_ta: null,
    doi_tuong_loai: chu_the === 'hdnd' || chu_the === 'mttq' ? null : 'dang_vien', doi_tuong_mo_ta: null,
    so_dv: 0, so_cap_uy_vien: 0, so_to_chuc: 0, tu_ngay: null, den_ngay: null,
    kq_tot: 0, kq_han_che: 0, kq_vi_pham: 0, so_xem_xet_kl: 0, tb_so: null, tb_ngay: null,
    so_dau_hieu: 0, so_chuyen_kt: 0, so_kien_nghi: 0, so_kn_da_th: 0, so_tt_to_chuc_dang: 0, stt: null,
  }
}

export function emptyReport(unit_id: string, period_id: string): Report {
  return {
    unit_id, period_id, trang_thai: 'nhap', tong_dv: null, dv_chinh_thuc: null, dv_du_bi: null, dv_mien_sh: null,
    so_cap_uy_vien: null, co_chi_uy: null, kh_so: null, kh_ngay: null, kh_so_kt: null, kh_so_gs: null,
    co_ubkt: false, so_to_cao: 0, so_ky_luat: 0, ky_luat_chi_tiet: null, nguoi_lap: null, ngay_nop: null,
    nhan_dinh: null, nguoi_duyet: null, ngay_duyet: null,
  }
}

// ma danh muc dung cho chu the nao
export function catalogCode(bieu: string, chu_the: string) {
  if (chu_the === 'ubkt') return 'ubkt'
  if (chu_the === 'tham_muu') return 'tm'
  return bieu === 'A' ? 'cb' : 'cu'
}

export const fmtDate = (d: string | null) => (d ? d.slice(0, 10).split('-').reverse().join('/') : '')

const dateTime = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh', timeStyle: 'medium', dateStyle: 'short',
})
export const fmtDateTime = (value: string | null) => value ? dateTime.format(new Date(value)) : ''
