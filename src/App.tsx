import { useEffect, useState, type ComponentType } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { IconType } from 'react-icons'
import { FiBell, FiCalendar, FiCreditCard, FiFileText, FiGrid, FiLink, FiLogOut, FiMapPin, FiMoreHorizontal, FiUsers, FiZap } from 'react-icons/fi'
import { IoCarSportSharp } from 'react-icons/io5'
import { MdEvStation } from 'react-icons/md'
import { useAuth } from './auth'
import { api } from './api'
import { useLoad } from './hooks'
import type { Notification, PageProps } from './types'
import { IconTile, SmartImage, type Tone } from './components/ui'
import ThemeToggle from './components/ThemeToggle'
import { avatar } from './lib/images'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Chargers from './pages/Chargers'
import Stations from './pages/Stations'
import Sessions from './pages/Sessions'
import Bookings from './pages/Bookings'
import Invoices from './pages/Invoices'
import Vehicles from './pages/Vehicles'
import Notifications from './pages/Notifications'
import Connect from './pages/Connect'
import Logs from './pages/Logs'
import Users from './pages/Users'

interface NavItem { id: string; label: string; icon: IconType; tone: Tone; el: ComponentType<PageProps>; driver?: boolean; staff?: boolean; admin?: boolean }

const NAV: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: FiGrid, tone: 'purple', el: Dashboard },
  { id: 'chargers', label: 'Chargers', icon: MdEvStation, tone: 'green', el: Chargers },
  { id: 'stations', label: 'Stations', icon: FiMapPin, tone: 'blue', el: Stations },
  { id: 'sessions', label: 'Sessions', icon: FiZap, tone: 'amber', el: Sessions },
  { id: 'bookings', label: 'Bookings', icon: FiCalendar, tone: 'pink', el: Bookings, driver: true },
  { id: 'invoices', label: 'Billing', icon: FiCreditCard, tone: 'teal', el: Invoices },
  { id: 'vehicles', label: 'Vehicles', icon: IoCarSportSharp, tone: 'indigo', el: Vehicles, driver: true },
  { id: 'notifications', label: 'Alerts', icon: FiBell, tone: 'red', el: Notifications },
  { id: 'connect', label: 'Connect Charger', icon: FiLink, tone: 'cyan', el: Connect, staff: true },
  { id: 'logs', label: 'OCPP Logs', icon: FiFileText, tone: 'slate', el: Logs, staff: true },
  { id: 'users', label: 'Users', icon: FiUsers, tone: 'pink', el: Users, admin: true },
]

const fromHash = () => window.location.hash.replace('#', '') || 'dashboard'

function Clock() {
  const [now, setNow] = useState(new Date())
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t) }, [])
  return (
    <div className="leading-tight">
      <div className="font-display text-lg font-semibold">{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
      <div className="text-xs text-mute">{now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'short' })}</div>
    </div>
  )
}

export default function App() {
  const { user, ready, logout, isStaff, isAdmin } = useAuth()
  const [page, setPage] = useState(fromHash())
  const [more, setMore] = useState(false)

  useEffect(() => {
    const h = () => setPage(fromHash())
    window.addEventListener('hashchange', h)
    return () => window.removeEventListener('hashchange', h)
  }, [])
  const go = (id: string) => { window.location.hash = id }

  const notes = useLoad<Notification[]>(() => (user ? api.get('/api/notifications') : Promise.resolve([])), { interval: 10000, deps: [user?.email] })
  const unread = notes.data?.filter((n) => !n.seen).length || 0

  if (!ready) return <div className="grid h-screen place-items-center text-mute"><span className="h-8 w-8 animate-spin rounded-full border-2 border-purple-500/30 border-t-purple-500" /></div>
  if (!user) return <Login />

  const items = NAV.filter((n) => (!n.staff || isStaff) && (!n.admin || isAdmin))
  const current = items.find((n) => n.id === page) || items[0]
  const View = current.el

  return (
    <div className="mx-auto flex min-h-screen max-w-[1600px] gap-5 p-3 pb-24 md:p-5 lg:pb-5">
      {/* sidebar (desktop) */}
      <aside className="sticky top-5 hidden h-[calc(100vh-2.5rem)] w-64 shrink-0 flex-col rounded-[2rem] border border-line bg-panel/90 p-4 shadow-card backdrop-blur lg:flex">
        <div className="flex items-center gap-3 px-2 py-2">
          <IconTile icon={FiZap} tone="purple" />
          <div className="font-display text-lg font-bold tracking-wide">EV Charge</div>
        </div>
        <nav className="mt-4 flex flex-1 flex-col gap-1 overflow-y-auto pr-1">
          {items.map((n) => {
            const active = n.id === current.id
            return (
              <button key={n.id} onClick={() => go(n.id)} className={`relative flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left font-semibold transition ${active ? 'text-white' : 'text-mute hover:bg-purple-500/10 hover:text-ink'}`}>
                {active && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-2xl bg-gradient-to-r from-purple-600 to-violet-500 shadow-glow" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                <span className="relative"><IconTile icon={n.icon} tone={active ? 'purple' : 'slate'} size="sm" /></span>
                <span className="relative">{n.label}</span>
                {n.id === 'notifications' && unread > 0 && <span className="relative ml-auto rounded-full bg-rose-500 px-2 text-[11px] font-bold text-white">{unread}</span>}
              </button>
            )
          })}
        </nav>
        <div className="mt-3 flex items-center gap-3 rounded-2xl border border-line bg-panel2 p-3">
          <SmartImage src={avatar(user.email)} alt={user.fullName} className="h-10 w-10 rounded-full" />
          <div className="min-w-0 flex-1">
            <div className="truncate font-semibold">{user.fullName}</div>
            <div className="truncate text-xs text-mute">{user.role}{user.idTag && ` · ${user.idTag}`}</div>
          </div>
          <button onClick={logout} title="Sign out" aria-label="Sign out" className="grid h-9 w-9 place-items-center rounded-xl bg-rose-500/10 text-rose-500 transition hover:bg-rose-500 hover:text-white"><FiLogOut /></button>
        </div>
      </aside>

      <div className="min-w-0 flex-1 space-y-5">
        {/* top bar */}
        <header className="flex items-center justify-between gap-3 rounded-[2rem] border border-line bg-panel/90 px-5 py-3 shadow-card backdrop-blur">
          <Clock />
          <div className="font-display text-base font-bold text-purple-600 dark:text-purple-300 lg:hidden">EV Charge</div>
          <div className="flex items-center gap-3">
            <button onClick={() => go('notifications')} aria-label="Alerts" className="relative grid h-10 w-10 place-items-center rounded-full border border-line bg-panel2 text-lg text-amber-500 transition hover:border-amber-500/60">
              <FiBell />
              {unread > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">{unread}</span>}
            </button>
            <ThemeToggle />
            <button onClick={logout} aria-label="Sign out" className="grid h-10 w-10 place-items-center rounded-full bg-rose-500/10 text-rose-500 transition hover:bg-rose-500 hover:text-white lg:hidden"><FiLogOut /></button>
          </div>
        </header>

        <main>
          <AnimatePresence mode="wait">
            <motion.div key={current.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22 }}>
              <View go={go} />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* dock (mobile / tablet): 4 main items + a "More" sheet */}
      {more && <button aria-label="Close menu" onClick={() => setMore(false)} className="fixed inset-0 z-30 bg-black/40 lg:hidden" />}
      {more && (
        <div className="fixed inset-x-3 bottom-24 z-40 grid grid-cols-3 gap-2 rounded-3xl border border-line bg-panel p-3 shadow-card sm:grid-cols-4 lg:hidden">
          {items.slice(4).map((n) => (
            <button key={n.id} onClick={() => { go(n.id); setMore(false) }} className={`flex flex-col items-center gap-1.5 rounded-2xl px-2 py-3 text-xs font-semibold ${n.id === current.id ? 'bg-purple-500/15 text-purple-600 dark:text-purple-300' : 'text-mute'}`}>
              <IconTile icon={n.icon} tone={n.id === current.id ? 'purple' : 'slate'} size="sm" />
              {n.label}
            </button>
          ))}
        </div>
      )}
      <nav className="fixed inset-x-3 bottom-3 z-40 flex justify-around gap-1 rounded-3xl border border-line bg-panel/95 p-2 shadow-card backdrop-blur lg:hidden">
        {items.slice(0, items.length > 5 ? 4 : items.length).map((n) => {
          const active = n.id === current.id
          return (
            <button key={n.id} onClick={() => { go(n.id); setMore(false) }} aria-current={active ? 'page' : undefined} className={`flex min-w-[64px] flex-1 flex-col items-center gap-1 rounded-2xl px-2 py-1.5 text-xs font-semibold transition ${active ? 'bg-purple-500/15 text-purple-600 dark:text-purple-300' : 'text-mute'}`}>
              <IconTile icon={n.icon} tone={active ? 'purple' : 'slate'} size="sm" />
              {n.label.split(' ')[0]}
            </button>
          )
        })}
        {items.length > 5 && (
          <button onClick={() => setMore((m) => !m)} aria-expanded={more} className={`flex min-w-[64px] flex-1 flex-col items-center gap-1 rounded-2xl px-2 py-1.5 text-xs font-semibold transition ${more ? 'bg-purple-500/15 text-purple-600 dark:text-purple-300' : 'text-mute'}`}>
            <IconTile icon={FiMoreHorizontal} tone={more ? 'purple' : 'slate'} size="sm" />
            More
          </button>
        )}
      </nav>
    </div>
  )
}

