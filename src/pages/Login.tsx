import { useState } from 'react'
import { motion } from 'framer-motion'
import { FiLock, FiLogIn, FiMail, FiPhone, FiUser, FiUserPlus, FiZap } from 'react-icons/fi'
import { useAuth } from '../auth'
import { Alert, Button, Field, IconTile, SmartImage, inputCls } from '../components/ui'
import ThemeToggle from '../components/ThemeToggle'
import { IMG } from '../lib/images'

const DEMOS = [
  { label: 'Driver', email: 'driver@ev.com', password: 'driver123', cls: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/25' },
  { label: 'Operator', email: 'operator@ev.com', password: 'operator123', cls: 'bg-sky-500/15 text-sky-600 dark:text-sky-300 hover:bg-sky-500/25' },
  { label: 'Admin', email: 'admin@ev.com', password: 'admin123', cls: 'bg-purple-500/15 text-purple-600 dark:text-purple-300 hover:bg-purple-500/25' },
]

export default function Login() {
  const { login, register } = useAuth()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [f, setF] = useState({ fullName: '', email: '', password: '', phone: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try { mode === 'login' ? await login(f.email, f.password) : await register(f) }
    catch (x) { setErr((x as Error).message) } finally { setBusy(false) }
  }

  return (
    <div className="grid min-h-screen p-3 md:p-5 lg:grid-cols-[1.1fr_1fr] lg:gap-5">
      <div className="relative hidden overflow-hidden rounded-[2rem] border border-line shadow-card lg:block">
        <SmartImage src={IMG.login} alt="Electric car charging" seed="login" className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#14052e] via-[#3b1a8a]/55 to-purple-500/10" />
        <div className="relative flex h-full flex-col justify-end p-10 text-white">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <IconTile icon={FiZap} size="lg" />
            <h1 className="mt-5 max-w-md text-4xl font-semibold leading-tight">Every charger, every session, one calm dashboard.</h1>
            <p className="mt-3 max-w-md text-purple-100/85">Watch chargers come online over OCPP, start and stop sessions, and see billing update as energy is delivered.</p>
          </motion.div>
        </div>
      </div>

      <div className="relative grid place-items-center p-4">
        <ThemeToggle className="absolute right-2 top-2" />
        <motion.form onSubmit={submit} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.35 }}
          className="flex w-full max-w-md flex-col gap-4 rounded-[2rem] border border-line bg-panel/90 p-8 shadow-card backdrop-blur">
          <div className="flex items-center gap-3"><IconTile icon={FiZap} /><span className="font-display text-xl font-bold">EV Charge</span></div>
          <h2 className="text-2xl font-semibold">{mode === 'login' ? 'Sign in' : 'Create your driver account'}</h2>
          <Alert>{err}</Alert>
          {mode === 'register' && <>
            <Field label="Full name"><div className="relative"><FiUser className="absolute left-3 top-1/2 -translate-y-1/2 text-purple-500" /><input required className={`${inputCls} pl-9`} value={f.fullName} onChange={set('fullName')} /></div></Field>
            <Field label="Phone"><div className="relative"><FiPhone className="absolute left-3 top-1/2 -translate-y-1/2 text-pink-500" /><input className={`${inputCls} pl-9`} value={f.phone} onChange={set('phone')} /></div></Field>
          </>}
          <Field label="Email"><div className="relative"><FiMail className="absolute left-3 top-1/2 -translate-y-1/2 text-sky-500" /><input type="email" required className={`${inputCls} pl-9`} value={f.email} onChange={set('email')} /></div></Field>
          <Field label="Password"><div className="relative"><FiLock className="absolute left-3 top-1/2 -translate-y-1/2 text-amber-500" /><input type="password" required minLength={6} className={`${inputCls} pl-9`} value={f.password} onChange={set('password')} /></div></Field>
          <Button variant="primary" icon={mode === 'login' ? FiLogIn : FiUserPlus} disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Register'}</Button>
          <button type="button" className="text-sm font-semibold text-purple-600 hover:underline dark:text-purple-300" onClick={() => { setErr(''); setMode(mode === 'login' ? 'register' : 'login') }}>
            {mode === 'login' ? 'New driver? Create an account' : 'Already registered? Sign in'}
          </button>
          {mode === 'login' && (
            <div>
              <p className="mb-2 text-xs text-mute">Demo accounts — tap to fill</p>
              <div className="flex flex-wrap gap-2">
                {DEMOS.map((d) => <button key={d.label} type="button" onClick={() => setF({ ...f, email: d.email, password: d.password })} className={`rounded-full px-3 py-1 text-xs font-semibold transition ${d.cls}`}>{d.label}</button>)}
              </div>
            </div>
          )}
        </motion.form>
      </div>
    </div>
  )
}
