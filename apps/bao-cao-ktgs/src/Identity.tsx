import type { ReactNode } from 'react'

const paths = {
  menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  summary: <><rect x="4" y="3" width="16" height="18" rx="3" /><path d="M8 16v-3m4 3V8m4 8v-5" /></>,
  list: <><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M4 9h16M4 14h16M9 9v11" /></>,
  settings: <><path d="M4 6h16M4 12h16M4 18h16" /><path d="M8 4v4m8 2v4m-5 2v4" /></>,
  export: <><path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4" /></>,
  logout: <path d="M10 4H5v16h5m2-8h9m-4-4 4 4-4 4" />,
  eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" /><circle cx="12" cy="12" r="2.5" /></>,
  eyeOff: <><path d="m3 3 18 18M10 6c.7-.1 1.3-.2 2-.2 6.5 0 10 6.2 10 6.2a16 16 0 0 1-3.5 3.8M6.1 7.9A17 17 0 0 0 2 12s3.5 6 10 6c1.1 0 2.4-.2 3.3-.5m-5.1-7.4a2.5 2.5 0 0 0 3.6 3.6" /></>,
  next: <path d="m9 5 7 7-7 7" />,
  back: <path d="m15 5-7 7 7 7" />,
  check: <path d="m5 12 4 4L19 6" />,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V4H4v12h4" /></>,
  login: <path d="M14 4h5v16h-5M3 12h12m-4-4 4 4-4 4" />,
} satisfies Record<string, ReactNode>

export function Icon({ name }: { name: keyof typeof paths }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75"
    strokeLinecap="round" strokeLinejoin="round" className="icon">{paths[name]}</svg>
}

export function Identity({ small = false }: { small?: boolean }) {
  return <div className={small ? 'identity identity-small' : 'identity'}>
    <img src={import.meta.env.BASE_URL + 'ubkt-logo.png'} alt="Huy hiệu Ủy ban Kiểm tra Đảng" />
    <div><strong>{small ? 'UBKT TÂN MỸ' : 'ỦY BAN KIỂM TRA'}</strong>
      <span>{small ? 'Thẩm định báo cáo KT-GS' : 'ĐẢNG ỦY PHƯỜNG TÂN MỸ'}</span></div>
  </div>
}
