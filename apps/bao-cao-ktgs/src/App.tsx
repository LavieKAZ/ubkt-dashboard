import PlanBoard from './PlanBoard'
import '@fontsource-variable/inter'
import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, DEMO } from './lib'
import type { CatalogItem, Period, Rule, Unit } from './lib'
import PublicSubmission from './PublicSubmission'
import Review from './Review'
import MonthlyReview from './thongKe/MonthlyReview'
import { Skeleton } from './ui'
import { Icon, Identity } from './Identity'

function AccessNotice({ denied }: { denied: boolean }) {
  return <div className="login-page"><main className="login">
    <Identity />
    <div className="identity-divider" />
    <h1>{denied ? 'Chưa có quyền truy cập' : 'Cần đăng nhập'}</h1>
    <p className="sub">Vui lòng đăng nhập bằng tài khoản UBKT đã được phê duyệt trên Dashboard.</p>
    <a className="button primary" href="/"><Icon name="login" />Đăng nhập tại Dashboard</a>
    {DEMO && !denied && <button className="demo-login" onClick={() => {
      void supabase.auth.signInWithPassword({ email: 'ubkt@tdk-tanmy.local', password: 'demo' })
    }}>Vào bảng điều hành UBKT (demo)</button>}
  </main></div>
}

function Dashboard({ userId, account, onLogout }: { userId: string; account: string; onLogout: () => void }) {
  const [units, setUnits] = useState<Unit[]>([])
  const [periods, setPeriods] = useState<Period[]>([])
  const [catalog, setCatalog] = useState<CatalogItem[]>([])
  const [rules, setRules] = useState<Record<string, Rule>>({})
  const [periodId, setPeriodId] = useState('')
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)
  const [plans, setPlans] = useState(false)
  const [denied, setDenied] = useState(false)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const permission = await supabase.rpc('tdk_is_ubkt')
        if (!active) return
        if (permission.error || permission.data !== true) {
          setDenied(true)
          return
        }
        const [un, pe, ca, ru] = await Promise.all([
          supabase.from('tdk_units').select('*').order('stt'),
          supabase.from('tdk_periods').select('*').order('tu_ngay', { ascending: false }),
          supabase.from('tdk_catalog').select('*').order('stt'),
          supabase.from('tdk_rules').select('*').order('ma'),
        ])
        if (!active) return
        if (un.error || pe.error || ca.error || ru.error) throw new Error()
        const ps = (pe.data ?? []) as Period[]
        setUnits(((un.data ?? []) as Unit[]).filter(u => u.hieu_luc !== false))
        setPeriods(ps)
        setPeriodId(ps.find(p => p.mo)?.id ?? ps[0]?.id ?? '')
        setCatalog((ca.data ?? []) as CatalogItem[])
        setRules(Object.fromEntries(((ru.data ?? []) as Rule[]).map(r => [r.ma, r])))
        setReady(true)
      } catch {
        if (active) setError('Chưa tải được bảng điều hành. Vui lòng tải lại trang.')
      }
    }
    void load()
    return () => { active = false }
  }, [userId])

  const period = periods.find(p => p.id === periodId)
  if (denied) return <AccessNotice denied />
  if (ready && plans) return <PlanBoard close={()=>setPlans(false)} />
  const openPlans = <div className="kh-entry"><button onClick={()=>setPlans(true)}>Theo dõi kế hoạch năm 2027</button></div>
  if (ready && period?.loai === 'thang') return <>{openPlans}<MonthlyReview units={units} period={period} periods={periods}
    account={account} onPeriodChange={setPeriodId} onLogout={onLogout} /></>
  if (ready && period) return <>{openPlans}<Review units={units} period={period} periods={periods} catalog={catalog} rules={rules}
    account={account} onPeriodChange={setPeriodId} onLogout={onLogout} /></>
  return <main>
    {ready && openPlans}{error ? <p className="alert err" role="alert">{error}</p>
      : ready ? <p className="empty">Chưa có kỳ báo cáo.</p> : <Skeleton />}
    <button onClick={onLogout}><Icon name="logout" />Đăng xuất</button>
  </main>
}

function AdminRoute() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, current) => {
      setSession(current)
      setReady(true)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  if (!ready) return <main><Skeleton /></main>
  if (!session) return <AccessNotice denied={false} />
  return <Dashboard key={session.user.id} userId={session.user.id} account={session.user.email || 'UBKT'} onLogout={() => {
    void supabase.auth.signOut()
  }} />
}

export default function App() {
  const [admin, setAdmin] = useState(() => window.location.hash === '#ubkt')
  useEffect(() => {
    const onHash = () => setAdmin(window.location.hash === '#ubkt')
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  return admin ? <AdminRoute /> : <PublicSubmission />
}
