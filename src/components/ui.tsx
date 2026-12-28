import { useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import type { IconType } from 'react-icons'
import { FiAlertTriangle, FiCheckCircle, FiInbox, FiXCircle } from 'react-icons/fi'
import { MdEvStation } from 'react-icons/md'

/* ───────── colour tones: one colour per kind of action / status ───────── */
export type Tone = 'purple' | 'green' | 'blue' | 'amber' | 'red' | 'pink' | 'cyan' | 'indigo' | 'teal' | 'slate'

export const TONE: Record<Tone, { text: string; soft: string; grad: string; bar: string; border: string }> = {
  purple: { text: 'text-purple-600 dark:text-purple-300', soft: 'bg-purple-500/10', grad: 'from-purple-500 to-violet-600', bar: 'bg-purple-500', border: 'border-purple-500/40' },
  green:  { text: 'text-emerald-600 dark:text-emerald-300', soft: 'bg-emerald-500/10', grad: 'from-emerald-400 to-green-600', bar: 'bg-emerald-500', border: 'border-emerald-500/40' },
  blue:   { text: 'text-sky-600 dark:text-sky-300', soft: 'bg-sky-500/10', grad: 'from-sky-400 to-blue-600', bar: 'bg-sky-500', border: 'border-sky-500/40' },
  amber:  { text: 'text-amber-600 dark:text-amber-300', soft: 'bg-amber-500/10', grad: 'from-amber-400 to-orange-500', bar: 'bg-amber-500', border: 'border-amber-500/40' },
  red:    { text: 'text-rose-600 dark:text-rose-300', soft: 'bg-rose-500/10', grad: 'from-rose-400 to-red-600', bar: 'bg-rose-500', border: 'border-rose-500/40' },
  pink:   { text: 'text-pink-600 dark:text-pink-300', soft: 'bg-pink-500/10', grad: 'from-pink-400 to-fuchsia-600', bar: 'bg-pink-500', border: 'border-pink-500/40' },
  cyan:   { text: 'text-cyan-600 dark:text-cyan-300', soft: 'bg-cyan-500/10', grad: 'from-cyan-400 to-teal-500', bar: 'bg-cyan-500', border: 'border-cyan-500/40' },
  indigo: { text: 'text-indigo-600 dark:text-indigo-300', soft: 'bg-indigo-500/10', grad: 'from-indigo-400 to-indigo-700', bar: 'bg-indigo-500', border: 'border-indigo-500/40' },
  teal:   { text: 'text-teal-600 dark:text-teal-300', soft: 'bg-teal-500/10', grad: 'from-teal-400 to-emerald-600', bar: 'bg-teal-500', border: 'border-teal-500/40' },
  slate:  { text: 'text-slate-600 dark:text-slate-300', soft: 'bg-slate-500/10', grad: 'from-slate-400 to-slate-600', bar: 'bg-slate-500', border: 'border-slate-500/40' },
}

export const IconTile = ({ icon: Icon, tone = 'purple', size = 'md' }: { icon: IconType; tone?: Tone; size?: 'sm' | 'md' | 'lg' }) => (
  <span className={`grid shrink-0 place-items-center rounded-2xl bg-gradient-to-br ${TONE[tone].grad} text-white shadow-lg shadow-black/10 ${size === 'sm' ? 'h-8 w-8 text-base' : size === 'lg' ? 'h-14 w-14 text-2xl' : 'h-10 w-10 text-lg'}`}>
    <Icon />
  </span>
)

/* ───────── images with a safe fallback chain ───────── */
export function SmartImage({ src, alt, className = '', seed, icon: Icon = MdEvStation }: { src: string; alt: string; className?: string; seed?: string; icon?: IconType }) {
  const [stage, setStage] = useState(0)
  const list = [src, `https://picsum.photos/seed/${encodeURIComponent(seed ?? alt)}/1200/800`]
  if (stage >= list.length)
    return <div className={`grid place-items-center bg-gradient-to-br from-purple-600 via-violet-700 to-indigo-800 text-3xl text-white/70 ${className}`}><Icon /></div>
  return <img src={list[stage]} alt={alt} loading="lazy" onError={() => setStage((s) => s + 1)} className={`bg-gradient-to-br from-purple-600/40 to-indigo-700/40 object-cover ${className}`} />
}

/* ───────── layout primitives ───────── */
export const Card = ({ title, action, children, className = '', pad = true }: { title?: ReactNode; action?: ReactNode; children?: ReactNode; className?: string; pad?: boolean }) => (
  <section className={`rounded-3xl border border-line bg-panel/90 shadow-card backdrop-blur ${pad ? 'p-5' : ''} ${className}`}>
    {(title || action) && (
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-[15px] font-semibold">{title}</h3>
        {action}
      </div>
    )}
    {children}
  </section>
)

export function Page({ title, sub, icon, tone = 'purple', action, children }: { title: string; sub?: string; image?: string; icon: IconType; tone?: Tone; action?: ReactNode; children?: ReactNode }) {
  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-line bg-panel/90 p-4 shadow-card backdrop-blur md:px-6">
        <div className="flex min-w-0 items-center gap-4">
          <IconTile icon={icon} tone={tone} size="lg" />
          <div className="min-w-0">
            <h1 className="truncate text-xl font-semibold md:text-2xl">{title}</h1>
            {sub && <p className="mt-0.5 max-w-2xl text-sm text-mute">{sub}</p>}
          </div>
        </div>
        {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
      </header>
      {children}
    </div>
  )
}

export const Muted = ({ children, className = '' }: { children?: ReactNode; className?: string }) => <p className={`text-mute ${className}`}>{children}</p>

/* ───────── status badge (colour by meaning) ───────── */
export function Badge({ value, dot = true }: { value?: string | null; dot?: boolean }) {
  const v = String(value ?? '').toUpperCase()
  const tone: Tone =
    ['AVAILABLE', 'ONLINE', 'PAID', 'COMPLETED', 'CONFIRMED'].includes(v) ? 'green'
    : ['CHARGING', 'ACTIVE', 'PREPARING', 'FINISHING'].includes(v) ? 'blue'
    : ['FAULTED', 'OFFLINE', 'CANCELLED', 'UNAVAILABLE'].includes(v) ? 'red'
    : ['PENDING', 'RESERVED', 'SUSPENDED_EV', 'SUSPENDED_EVSE'].includes(v) ? 'amber'
    : ['ADMIN'].includes(v) ? 'purple' : ['OPERATOR'].includes(v) ? 'cyan' : 'slate'
  const t = TONE[tone]
  const pulse = ['CHARGING', 'ACTIVE', 'ONLINE'].includes(v)
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${t.soft} ${t.text}`}>
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${t.bar} ${pulse ? 'animate-pulse' : ''}`} />}
      {v.replace(/_/g, ' ') || '—'}
    </span>
  )
}

/* ───────── buttons: colour = what the action does ───────── */
type Variant = 'primary' | 'success' | 'danger' | 'warn' | 'info' | 'ghost'
const VARIANT: Record<Variant, string> = {
  primary: 'bg-gradient-to-r from-purple-600 to-violet-500 text-white shadow-glow hover:brightness-110',
  success: 'bg-gradient-to-r from-emerald-500 to-green-500 text-white shadow-[0_10px_30px_-12px_rgb(16_185_129/0.7)] hover:brightness-110',
  danger: 'bg-gradient-to-r from-rose-500 to-red-500 text-white shadow-[0_10px_30px_-12px_rgb(244_63_94/0.7)] hover:brightness-110',
  warn: 'bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow-[0_10px_30px_-12px_rgb(245_158_11/0.7)] hover:brightness-110',
  info: 'bg-gradient-to-r from-sky-500 to-cyan-500 text-white shadow-[0_10px_30px_-12px_rgb(14_165_233/0.7)] hover:brightness-110',
  ghost: 'border border-line bg-panel2 text-ink hover:border-purple-500/60',
}
interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> { variant?: Variant; size?: 'sm' | 'md'; icon?: IconType }
export function Button({ variant = 'ghost', size = 'md', icon: Icon, className = '', children, ...rest }: BtnProps) {
  return (
    <button {...rest} className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 ${size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2.5 text-sm'} ${VARIANT[variant]} ${className}`}>
      {Icon && <Icon className="shrink-0" />}
      {children}
    </button>
  )
}

/* ───────── feedback ───────── */
export function Alert({ kind = 'error', children }: { kind?: 'error' | 'ok' | 'warn'; children?: ReactNode }) {
  if (!children) return null
  const m = { error: ['red', FiXCircle], ok: ['green', FiCheckCircle], warn: ['amber', FiAlertTriangle] } as const
  const [tone, Icon] = m[kind]
  return (
    <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className={`flex items-start gap-2 rounded-2xl border px-4 py-3 ${TONE[tone].soft} ${TONE[tone].border} ${TONE[tone].text}`}>
      <Icon className="mt-0.5 shrink-0" /> <span>{children}</span>
    </motion.div>
  )
}

export const Empty = ({ children }: { children?: ReactNode }) => (
  <div className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-line bg-panel/50 p-10 text-center text-mute">
    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-purple-500/10 text-xl text-purple-500"><FiInbox /></span>
    {children}
  </div>
)

export function Loading({ loading, error, children }: { loading: boolean; error: string; children?: ReactNode }) {
  if (error) return <Alert>{error}</Alert>
  if (loading)
    return (
      <div className="space-y-3 rounded-3xl border border-line bg-panel/90 p-5" role="status" aria-label="Loading">
        {[100, 85, 92, 70].map((w, i) => <div key={i} className="h-5 animate-pulse rounded-lg bg-line/70" style={{ width: `${w}%` }} />)}
      </div>
    )
  return <>{children}</>
}

/* ───────── tables ───────── */
export interface Col<T> { h: string; r: (row: T) => ReactNode }
export function Table<T>({ cols, rows, empty = 'Nothing here yet.' }: { cols: Col<T>[]; rows?: T[] | null; empty?: string }) {
  if (!rows?.length) return <Empty>{empty}</Empty>
  return (
    <>
      {/* phones: one card per row, no sideways scrolling */}
      <div className="space-y-3 md:hidden">
        {rows.map((r, i) => (
          <div key={i} className="space-y-2 rounded-2xl border border-line bg-panel2/60 p-4">
            {cols.map((c) => (
              <div key={c.h} className="flex items-center justify-between gap-4">
                <span className="text-xs font-semibold text-mute">{c.h}</span>
                <span className="min-w-0 break-words text-right">{c.r(r)}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-separate border-spacing-0">
          <thead>
            <tr>{cols.map((c) => <th key={c.h} className="sticky top-0 whitespace-nowrap border-b border-line bg-panel px-3 py-2.5 text-left text-xs font-semibold text-mute last:text-right">{c.h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="transition hover:bg-purple-500/5">
                {cols.map((c) => <td key={c.h} className="whitespace-nowrap border-b border-line/60 px-3 py-3 last:text-right">{c.r(r)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

/* ───────── forms ───────── */
export const inputCls = 'w-full rounded-xl border border-line bg-panel2 px-3 py-2.5 text-ink placeholder:text-mute/70 transition focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/30'
export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="flex flex-col gap-1.5 text-xs font-semibold text-mute">{label}{children}</label>
)
export const FormGrid = ({ children, onSubmit }: { children: ReactNode; onSubmit: (e: React.FormEvent) => void }) => (
  <form onSubmit={onSubmit} className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">{children}</form>
)

/* ───────── data viz ───────── */
export function ProgressBar({ value, tone = 'purple' }: { value: number; tone?: Tone }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-line/70">
      <motion.div initial={{ width: 0 }} animate={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} transition={{ duration: 0.9, ease: 'easeOut' }} className={`h-full rounded-full ${TONE[tone].bar}`} />
    </div>
  )
}

export function StatTile({ icon, label, value, tone = 'purple', hint }: { icon: IconType; label: string; value: ReactNode; tone?: Tone; hint?: string }) {
  return (
    <div className="flex items-center gap-4 rounded-3xl border border-line bg-panel/90 p-4 shadow-card">
      <IconTile icon={icon} tone={tone} />
      <div className="min-w-0">
        <div className="font-display text-xl font-semibold leading-tight">{value}</div>
        <div className="truncate text-xs text-mute">{label}</div>
        {hint && <div className={`text-xs ${TONE[tone].text}`}>{hint}</div>}
      </div>
    </div>
  )
}

/** Circular 270° gauge with an animated purple arc (like the dashboard reference). */
export function Gauge({ value, size = 300, children }: { value: number; size?: number; children?: ReactNode }) {
  const c = size / 2, r = size / 2 - 24, start = 135, sweep = 270
  const pt = (deg: number, rad: number) => { const a = (deg * Math.PI) / 180; return [c + rad * Math.cos(a), c + rad * Math.sin(a)] }
  const [x1, y1] = pt(start, r), [x2, y2] = pt(start + sweep, r)
  const d = `M ${x1} ${y1} A ${r} ${r} 0 1 1 ${x2} ${y2}`
  const ticks = Array.from({ length: 28 }, (_, i) => i)
  return (
    <div className="relative mx-auto" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 text-purple-500">
        <defs>
          <linearGradient id="gaugeGrad" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#6d28d9" /><stop offset="60%" stopColor="#a855f7" /><stop offset="100%" stopColor="#ec4899" />
          </linearGradient>
        </defs>
        <path d={d} fill="none" stroke="currentColor" strokeOpacity="0.14" strokeWidth="14" strokeLinecap="round" />
        <motion.path d={d} fill="none" stroke="url(#gaugeGrad)" strokeWidth="14" strokeLinecap="round" initial={{ pathLength: 0 } as any} animate={{ pathLength: Math.max(0.02, Math.min(1, value)) } as any} transition={{ duration: 1.4, ease: 'easeOut' }} style={{ filter: 'drop-shadow(0 0 8px rgb(168 85 247 / 0.6))' }} />
        {ticks.map((i) => {
          const deg = start + (sweep * i) / 27, major = i % 3 === 0
          const [a, b] = pt(deg, r - 22), [e, f] = pt(deg, r - (major ? 34 : 29))
          return <line key={i} x1={a} y1={b} x2={e} y2={f} stroke="currentColor" strokeOpacity={major ? 0.55 : 0.25} strokeWidth={major ? 2 : 1.2} strokeLinecap="round" />
        })}
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  )
}


