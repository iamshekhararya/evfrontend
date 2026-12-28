import { useState } from 'react'
import { FiActivity, FiBattery, FiSquare, FiZap } from 'react-icons/fi'
import { api } from '../api'
import { useAuth } from '../auth'
import { fmtDate, kwh, useLoad } from '../hooks'
import type { Session } from '../types'
import { Alert, Badge, Button, Card, Loading, Page, StatTile, Table, type Col } from '../components/ui'
import { IMG } from '../lib/images'

export default function Sessions() {
  const { isStaff } = useAuth()
  const { data, error, loading, reload } = useLoad<Session[]>(() => api.get('/api/sessions'), { interval: 4000 })
  const [err, setErr] = useState('')
  const stop = async (s: Session) => {
    setErr('')
    try { await api.post(`/api/ocpp/${s.chargePointId}/remote-stop`, { transactionId: s.transactionId }); reload() } catch (e) { setErr((e as Error).message) }
  }
  const cols: Col<Session>[] = [
    { h: '#', r: (s) => <b>{s.transactionId}</b> },
    { h: 'Charger', r: (s) => `${s.chargePointId} · C${s.connectorId}` },
    ...(isStaff ? [{ h: 'User', r: (s: Session) => s.userEmail || s.idTag }] : []),
    { h: 'Started', r: (s) => fmtDate(s.startTime) },
    { h: 'Ended', r: (s) => fmtDate(s.stopTime) },
    { h: 'Energy', r: (s) => <span className="font-semibold text-emerald-600 dark:text-emerald-300">{kwh(s.energyKwh)}</span> },
    { h: 'Status', r: (s) => <Badge value={s.status} /> },
    ...(isStaff ? [{ h: '', r: (s: Session) => s.status === 'ACTIVE' && <Button size="sm" variant="danger" icon={FiSquare} onClick={() => stop(s)}>Stop</Button> }] : []),
  ]
  return (
    <Page title={isStaff ? 'Charging sessions' : 'My charging sessions'} sub="Live — each session id is the OCPP transactionId" image={IMG.hero.sessions} icon={FiZap} tone="amber">
      <Alert>{err}</Alert>
      <Loading loading={loading} error={error}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatTile icon={FiActivity} tone="purple" label="Total sessions" value={data?.length ?? 0} />
          <StatTile icon={FiZap} tone="blue" label="Active now" value={data?.filter((s) => s.status === 'ACTIVE').length ?? 0} />
          <StatTile icon={FiBattery} tone="green" label="Energy delivered" value={kwh(data?.reduce((a, s) => a + Number(s.energyKwh || 0), 0))} />
        </div>
        <Card><Table rows={data} empty="No sessions yet." cols={cols} /></Card>
      </Loading>
    </Page>
  )
}
