import type { InputHTMLAttributes, ReactNode } from 'react'
import { TRANG_THAI } from '../lib'

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: ReactNode; children?: ReactNode }

export function Field({ label, children, className, required, ...input }: FieldProps) {
  return <label className={className}><span>{label}{required && <span className="required-mark" aria-hidden="true"> *</span>}</span>{children ?? <input {...input} required={required} />}</label>
}

export function Section({ title, count, children, className }: {
  title?: ReactNode; count?: number; children: ReactNode; className?: string
}) {
  return <section className={className}>
    {title && <h3>{title}{count !== undefined && <span className="count">{count}</span>}</h3>}
    {children}
  </section>
}

export function StatusPill({ status }: { status: string }) {
  return <span className={'pill st-' + status}>{TRANG_THAI[status] ?? 'Chưa lập'}</span>
}

export function Kpi({ label, value, className = '', children, onClick, active }: {
  label: string; value: ReactNode; className?: string; children?: ReactNode; onClick?: () => void; active?: boolean
}) {
  const content = <><div className="kpi-label">{label}</div><div className="kpi-num">{value}</div>{children}</>
  const classes = ('kpi ' + className).trim()
  return onClick ? <button type="button" className={classes} aria-pressed={!!active} onClick={onClick}>{content}</button> : <div className={classes}>{content}</div>
}

export function Skeleton() {
  return <div className="skeleton" role="status" aria-label="Đang tải">
    <div /><div /><div />
  </div>
}
