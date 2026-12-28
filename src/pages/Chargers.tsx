import { useState } from 'react'
import { FiClock, FiPlay, FiPlus, FiRefreshCw, FiTrash2 } from 'react-icons/fi'
import { MdEvStation } from 'react-icons/md'
import { api } from '../api'
import { useAuth } from '../auth'
import { fmtDate, useLoad } from '../hooks'
import type { ChargePoint, PageProps } from '../types'
import { Alert, Badge, Button, Card, Empty, Loading, Page, SmartImage } from '../components/ui'
import { IMG, pick } from '../lib/images'

export default function Chargers({ go }: PageProps) {
  const { user, isStaff, isAdmin } = useAuth()
  const { data, error, loading, reload } = useLoad<ChargePoint[]>(() => api.get('/api/charge-points'), { interval: 4000 })
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string }>({ kind: 'ok', text: '' })
  const [busy, setBusy] = useState('')

  const run = async (key: string, fn: () => Promise<any>, okText: string) => {
    setBusy(key); setMsg({ kind: 'ok', text: '' })
    try { const r = await fn(); setMsg({ kind: 'ok', text: okText + (r?.status ? ` — charger replied: ${r.status}` : '') }); reload() }
    catch (e) { setMsg({ kind: 'error', text: (e as Error).message }) } finally { setBusy('') }
  }

  const start = (cp: ChargePoint, connectorId: number) => {
    const idTag = window.prompt('idTag (RFID) to start with:', user?.idTag || 'RFID0001')
    if (idTag) run(cp.chargePointId + connectorId, () => api.post(`/api/ocpp/${cp.chargePointId}/remote-start`, { idTag, connectorId }), 'Start command sent')
  }

  return (
    <Page title="Chargers" sub="Live status from OCPP, refreshed every 4 seconds" image={IMG.hero.chargers} icon={MdEvStation} tone="green"
      action={isStaff && <Button variant="success" icon={FiPlus} onClick={() => go('connect')}>Connect a charger</Button>}>
      <Alert kind={msg.kind}>{msg.text}</Alert>
      <Loading loading={loading} error={error}>
        {data?.length === 0 && <Empty>No chargers yet. Chargers appear here automatically the moment they connect over OCPP.</Empty>}
        <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
          {data?.map((cp) => (
            <Card key={cp.chargePointId} pad={false} className="overflow-hidden">
              <div className="relative h-36">
                <SmartImage src={pick(IMG.chargers, cp.chargePointId)} alt={cp.chargePointId} seed={cp.chargePointId} className="h-full w-full" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#14052e]/90 to-transparent" />
                <div className="absolute inset-x-4 bottom-3 flex items-end justify-between text-white">
                  <div><div className="font-display text-lg font-semibold">{cp.chargePointId}</div><div className="text-xs text-purple-100">{[cp.vendor, cp.model].filter(Boolean).join(' ') || 'Waiting for BootNotification'}{cp.firmwareVersion && ` · fw ${cp.firmwareVersion}`}</div></div>
                  <Badge value={cp.connected ? 'ONLINE' : 'OFFLINE'} />
                </div>
              </div>
              <div className="space-y-3 p-4">
                <p className="flex items-center gap-2 text-xs text-mute"><FiClock /> Last heartbeat: {fmtDate(cp.lastHeartbeat)}</p>
                <div className="space-y-2">
                  {cp.connectors.map((c) => (
                    <div key={c.connectorId} className="flex items-center justify-between gap-2 rounded-2xl bg-panel2 px-3 py-2">
                      <div className="font-semibold">Connector {c.connectorId}{c.errorCode && c.errorCode !== 'NoError' && <span className="text-xs font-normal text-rose-500"> · {c.errorCode}</span>}</div>
                      <div className="flex items-center gap-2">
                        <Badge value={c.status} />
                        {isStaff && cp.connected && c.status === 'AVAILABLE' && <Button size="sm" variant="success" icon={FiPlay} disabled={!!busy} onClick={() => start(cp, c.connectorId)}>Start</Button>}
                      </div>
                    </div>
                  ))}
                  {!cp.connectors.length && <p className="text-xs text-mute">No connectors reported yet.</p>}
                </div>
                {isStaff && (
                  <div className="flex gap-2">
                    <Button size="sm" variant="warn" icon={FiRefreshCw} disabled={!cp.connected || !!busy} onClick={() => run(cp.chargePointId + 'r', () => api.post(`/api/ocpp/${cp.chargePointId}/reset`, { type: 'Soft' }), 'Soft reset sent')}>Reset</Button>
                    {isAdmin && <Button size="sm" variant="danger" icon={FiTrash2} onClick={() => window.confirm(`Delete ${cp.chargePointId}?`) && run(cp.chargePointId + 'd', () => api.del(`/api/charge-points/${cp.chargePointId}`), 'Charger deleted')}>Delete</Button>}
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      </Loading>
    </Page>
  )
}
