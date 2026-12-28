import { motion } from 'framer-motion'
import { FiAlertCircle, FiBattery, FiCheckCircle, FiCreditCard, FiZap } from 'react-icons/fi'
import { MdEvStation } from 'react-icons/md'
import { api } from '../api'
import { useAuth } from '../auth'
import { kwh, money, useLoad } from '../hooks'
import type { ChargePoint, Invoice, Notification, PageProps, Session } from '../types'
import { Badge, Button, Card, Gauge, IconTile, Loading, Muted, ProgressBar, SmartImage, StatTile, TONE, type Tone } from '../components/ui'
import { IMG, pick } from '../lib/images'

const ratio = (a: number, b: number) => (b ? a / b : 0)
const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } }
const rise = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.4 } } }

export default function Dashboard({ go }: PageProps) {
  const { user, isStaff } = useAuth()
  const { data, error, loading } = useLoad(async () => {
    const [chargers, sessions, invoices, notes, active] = await Promise.all([
      api.get<ChargePoint[]>('/api/charge-points'), api.get<Session[]>('/api/sessions'), api.get<Invoice[]>('/api/invoices'),
      api.get<Notification[]>('/api/notifications'), isStaff ? api.get<Session[]>('/api/sessions/active') : Promise.resolve(null),
    ])
    return { chargers, sessions, invoices, notes, active }
  }, { interval: 5000 })

  return (
    <Loading loading={loading} error={error}>
      {data && (() => {
        const { chargers, sessions, invoices, notes, active } = data
        const online = chargers.filter((c) => c.connected).length
        const connectors = chargers.flatMap((c) => c.connectors)
        const live = isStaff ? active ?? [] : sessions.filter((s) => s.status === 'ACTIVE')
        const energy = sessions.reduce((a, s) => a + Number(s.energyKwh || 0), 0)
        const unpaid = invoices.filter((i) => i.status === 'PENDING').reduce((a, i) => a + Number(i.amount || 0), 0)
        const unread = notes.filter((n) => !n.seen).length
        const first = live[0]

        const bars: { label: string; icon: typeof FiZap; tone: Tone; pct: number; text: string }[] = [
          { label: 'Chargers online', icon: MdEvStation, tone: 'purple', pct: ratio(online, chargers.length), text: `${online} / ${chargers.length}` },
          { label: 'Connectors free', icon: FiBattery, tone: 'green', pct: ratio(connectors.filter((c) => c.status === 'AVAILABLE').length, connectors.length), text: `${connectors.filter((c) => c.status === 'AVAILABLE').length} / ${connectors.length}` },
          { label: 'Sessions completed', icon: FiCheckCircle, tone: 'blue', pct: ratio(sessions.filter((s) => s.status === 'COMPLETED').length, sessions.length), text: `${sessions.filter((s) => s.status === 'COMPLETED').length} / ${sessions.length}` },
          { label: 'Invoices paid', icon: FiCreditCard, tone: 'teal', pct: ratio(invoices.filter((i) => i.status === 'PAID').length, invoices.length), text: `${invoices.filter((i) => i.status === 'PAID').length} / ${invoices.length}` },
        ]

        return (
          <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-5">
            <motion.div variants={rise}>
              <h1 className="text-2xl font-semibold md:text-3xl">Welcome, {user!.fullName}</h1>
              <Muted>{isStaff ? 'Network overview — updates every 5 seconds' : 'Your charging at a glance'}</Muted>
            </motion.div>

            <div className="grid gap-5 xl:grid-cols-[1fr_1.25fr_1fr]">
              {/* left: active charging */}
              <motion.div variants={rise} className="order-2 xl:order-1">
                <Card pad={false} className="relative h-full min-h-[300px] overflow-hidden">
                  <SmartImage src={IMG.dashboard} alt="Charging" seed="dash-left" className="absolute inset-0 h-full w-full" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#14052e] via-[#2b1170]/80 to-[#5b21b6]/30" />
                  <div className="relative flex h-full flex-col justify-between p-5 text-white">
                    <div className="flex items-center gap-2 text-sm font-semibold text-purple-100"><IconTile icon={FiZap} tone="green" size="sm" /> Active charging</div>
                    {first ? (
                      <div>
                        <div className="text-xs text-purple-200">Session #{first.transactionId} · {first.chargePointId}</div>
                        <div className="font-display text-5xl font-semibold">{Number(first.energyKwh || 0).toFixed(1)}<span className="ml-1 text-lg font-medium text-purple-200">kWh</span></div>
                        <div className="mt-2 flex items-center gap-2"><Badge value={first.status} />{live.length > 1 && <span className="text-xs text-purple-200">+{live.length - 1} more</span>}</div>
                      </div>
                    ) : (
                      <div><div className="font-display text-2xl font-semibold">No active session</div><p className="text-sm text-purple-200">Start one from Chargers.</p></div>
                    )}
                    <Button variant="success" icon={FiZap} onClick={() => go(first ? 'sessions' : 'chargers')}>{first ? 'View sessions' : 'Find a charger'}</Button>
                  </div>
                </Card>
              </motion.div>

              {/* centre: gauge */}
              <motion.div variants={rise} className="order-1 xl:order-2">
                <Card pad={false} className="relative h-full overflow-hidden">
                  <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-purple-500/15 to-transparent" />
                  <div className="relative px-4 pt-6">
                    <Gauge value={ratio(online, chargers.length)} size={300}>
                      <div className="text-center">
                        <div className="font-display text-6xl font-semibold leading-none">{online}</div>
                        <div className="mt-1 text-xs text-mute">of {chargers.length} chargers</div>
                        <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-purple-500/15 px-3 py-1 text-xs font-bold text-purple-600 dark:text-purple-300"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-purple-500" />LIVE</div>
                      </div>
                    </Gauge>
                    <div className="-mt-10 mb-5 overflow-hidden rounded-3xl border border-line shadow-glow">
                      <SmartImage src={IMG.cars[1]} alt="Electric car" seed="dash-car" className="h-36 w-full" />
                    </div>
                  </div>
                </Card>
              </motion.div>

              {/* right: status bars */}
              <motion.div variants={rise} className="order-3">
                <Card title="Network status" className="h-full">
                  <div className="space-y-3">
                    {bars.map((b) => (
                      <div key={b.label} className="rounded-2xl border border-line bg-panel2/70 p-3">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className={`flex items-center gap-2 text-sm font-semibold ${TONE[b.tone].text}`}><b.icon />{b.label}</span>
                          <span className="font-display text-sm font-semibold">{b.text}</span>
                        </div>
                        <ProgressBar value={b.pct} tone={b.tone} />
                      </div>
                    ))}
                  </div>
                </Card>
              </motion.div>
            </div>

            <motion.div variants={rise} className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatTile icon={FiZap} tone="amber" label={isStaff ? 'Active sessions' : 'Active charging'} value={live.length} />
              <StatTile icon={FiBattery} tone="green" label="Energy delivered" value={kwh(energy)} />
              <StatTile icon={FiCreditCard} tone="pink" label="Unpaid" value={money(unpaid)} />
              <StatTile icon={FiAlertCircle} tone="red" label="Unread alerts" value={unread} />
            </motion.div>

            <motion.div variants={rise} className="grid gap-5 lg:grid-cols-2">
              <Card title="Chargers" action={<button className="text-sm font-semibold text-purple-600 dark:text-purple-300" onClick={() => go('chargers')}>View all</button>}>
                <div className="divide-y divide-line/70">
                  {chargers.slice(0, 5).map((c) => (
                    <div key={c.chargePointId} className="flex items-center gap-3 py-2.5">
                      <SmartImage src={pick(IMG.chargers, c.chargePointId)} alt={c.chargePointId} seed={c.chargePointId} className="h-11 w-11 rounded-xl" />
                      <div className="min-w-0 flex-1"><div className="font-semibold">{c.chargePointId}</div><div className="truncate text-xs text-mute">{[c.vendor, c.model].filter(Boolean).join(' ') || 'Waiting for boot'}</div></div>
                      <Badge value={c.connected ? 'ONLINE' : 'OFFLINE'} />
                    </div>
                  ))}
                  {!chargers.length && <Muted className="py-3">No chargers yet. {isStaff && 'Connect one from “Connect Charger”.'}</Muted>}
                </div>
              </Card>
              <Card title="Recent sessions" action={<button className="text-sm font-semibold text-purple-600 dark:text-purple-300" onClick={() => go('sessions')}>View all</button>}>
                <div className="divide-y divide-line/70">
                  {sessions.slice(0, 5).map((s) => (
                    <div key={s.transactionId} className="flex items-center gap-3 py-2.5">
                      <IconTile icon={FiZap} tone={s.status === 'ACTIVE' ? 'blue' : 'green'} size="sm" />
                      <div className="min-w-0 flex-1"><div className="font-semibold">#{s.transactionId} · {s.chargePointId}</div><div className="text-xs text-mute">{kwh(s.energyKwh)}</div></div>
                      <Badge value={s.status} />
                    </div>
                  ))}
                  {!sessions.length && <Muted className="py-3">No sessions yet.</Muted>}
                </div>
              </Card>
            </motion.div>
          </motion.div>
        )
      })()}
    </Loading>
  )
}