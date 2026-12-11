import { useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { APP_NAME, APP_SHORT } from '../config/app'
import { loadShop, unloadShop } from '../data/store'
import { supabase } from '../data/supabase'

export function AuthGate({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [ready, setReady] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (!session) { setReady(false); unloadShop(); return }
    ;(async () => {
      try {
        const { data, error } = await supabase.from('shop_members').select('shop_id, shops(name)').eq('user_id', session.user.id).limit(1)
        if (error) throw error
        if (!data?.length) throw new Error('Tài khoản chưa được gắn với cửa hàng nào.')
        await loadShop(data[0].shop_id, (data[0] as any).shops?.name)
        setReady(true)
      } catch (e: any) { setErr(e.message) }
    })()
  }, [session?.user.id])
  if (session === undefined) return <Splash text="Đang tải..." />
  if (!session) return <Login />
  if (err) return <Splash text={'Lỗi: ' + err} action={<button className="btn mt-3" onClick={() => supabase.auth.signOut()}>Đăng xuất</button>} />
  if (!ready) return <Splash text="Đang tải dữ liệu cửa hàng..." />
  return <>{children}</>
}

function Splash({ text, action }: { text: string; action?: ReactNode }) {
  return <div className="h-full flex flex-col items-center justify-center text-slate-600"><span className="w-12 h-12 rounded-xl bg-brand text-white text-2xl font-bold flex items-center justify-center mb-3">{APP_SHORT}</span>{text}{action}</div>
}

function Login() {
  const [mode, setMode] = useState<'in' | 'up' | 'reset'>('in')
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [shop, setShop] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg('')
    const redirect = location.origin
    const r = mode === 'in' ? await supabase.auth.signInWithPassword({ email, password: pw })
      : mode === 'up' ? await supabase.auth.signUp({ email, password: pw, options: { data: { shop_name: shop || 'Cửa hàng của tôi' }, emailRedirectTo: redirect } })
        : await supabase.auth.resetPasswordForEmail(email, { redirectTo: redirect })
    setBusy(false)
    if (r.error) return setMsg(r.error.message === 'Invalid login credentials' ? 'Sai email hoặc mật khẩu.' : r.error.message)
    if (mode === 'up' && !(r.data as any).session) setMsg('Đã gửi email xác nhận. Anh mở email, bấm vào liên kết rồi đăng nhập.')
    if (mode === 'reset') setMsg('Đã gửi email đặt lại mật khẩu.')
  }
  return (
    <div className="h-full flex items-center justify-center bg-gradient-to-br from-brand to-indigo-800">
      <form onSubmit={submit} className="card w-[400px] p-8 shadow-2xl">
        <div className="flex items-center gap-2 text-2xl font-bold text-brand mb-1"><span className="w-10 h-10 rounded-lg bg-brand text-white flex items-center justify-center">{APP_SHORT}</span>{APP_NAME}</div>
        <div className="text-slate-500 mb-6">Phần mềm quản lý bán hàng</div>
        <div className="text-lg font-semibold mb-4">{mode === 'in' ? 'Đăng nhập' : mode === 'up' ? 'Đăng ký cửa hàng mới' : 'Quên mật khẩu'}</div>
        {mode === 'up' && <input className="input mb-3" placeholder="Tên cửa hàng" value={shop} onChange={(e) => setShop(e.target.value)} />}
        <input className="input mb-3" type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        {mode !== 'reset' && <input className="input mb-3" type="password" required minLength={6} placeholder="Mật khẩu (ít nhất 6 ký tự)" value={pw} onChange={(e) => setPw(e.target.value)} />}
        {msg && <div className="mb-3 text-sm p-2 rounded bg-amber-50 text-amber-800">{msg}</div>}
        <button disabled={busy} className="btn btn-primary w-full justify-center h-10">{busy ? 'Đang xử lý...' : mode === 'in' ? 'Đăng nhập' : mode === 'up' ? 'Đăng ký' : 'Gửi email'}</button>
        <div className="flex justify-between mt-4 text-sm">
          {mode !== 'in' ? <button type="button" className="text-brand" onClick={() => setMode('in')}>Đăng nhập</button> : <button type="button" className="text-brand" onClick={() => setMode('up')}>Đăng ký cửa hàng mới</button>}
          {mode === 'in' && <button type="button" className="text-slate-500" onClick={() => setMode('reset')}>Quên mật khẩu?</button>}
        </div>
      </form>
    </div>
  )
}
