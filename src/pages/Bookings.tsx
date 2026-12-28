import { useState } from 'react'
import { FiCalendar, FiCheck, FiX } from 'react-icons/fi'
import { api } from '../api'
import { fmtDate, useLoad } from '../hooks'
import type { Booking, ChargePoint } from '../types'
import { Alert, Badge, Button, Card, Field, FormGrid, Loading, Page, Table, inputCls } from '../components/ui'
import { IMG } from '../lib/images'

const toLocalInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)

export default function Bookings() {
  const { data, error, loading, reload } = useLoad<Booking[]>(() => api.get('/api/bookings'))
  const chargers = useLoad<ChargePoint[]>(() => api.get('/api/charge-points'))
  const now = new Date(Date.now() + 3600e3)
  const [f, setF] = useState({ chargePointId: '', connectorId: 1, start: toLocalInput(now), end: toLocalInput(new Date(now.getTime() + 3600e3)) })
  const [err, setErr] = useState('')
  const set = (k: 'connectorId' | 'start' | 'end') => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value })
  const cp = chargers.data?.find((c) => c.chargePointId === f.chargePointId)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('')
    try {
      await api.post('/api/bookings', { chargePointId: f.chargePointId, connectorId: Number(f.connectorId), startTime: new Date(f.start).toISOString(), endTime: new Date(f.end).toISOString() })
      reload()
    } catch (x) { setErr((x as Error).message) }
  }
  const cancel = async (id: number) => { try { await api.del(`/api/bookings/${id}`); reload() } catch (x) { setErr((x as Error).message) } }

  return (
    <Page title="Bookings" sub="Reserve a connector for a time slot" image={IMG.hero.bookings} icon={FiCalendar} tone="pink">
      <Alert>{err}</Alert>
      <Card title="New booking">
        <FormGrid onSubmit={submit}>
          <Field label="Charger">
            <select required className={inputCls} value={f.chargePointId} onChange={(e) => setF({ ...f, chargePointId: e.target.value, connectorId: 1 })}>
              <option value="">Select…</option>
              {chargers.data?.map((c) => <option key={c.chargePointId} value={c.chargePointId}>{c.chargePointId}</option>)}
            </select>
          </Field>
          <Field label="Connector">
            <select className={inputCls} value={f.connectorId} onChange={set('connectorId')}>
              {(cp?.connectors.length ? cp.connectors.map((c) => c.connectorId) : [1]).map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </Field>
          <Field label="From"><input type="datetime-local" required className={inputCls} value={f.start} onChange={set('start')} /></Field>
          <Field label="To"><input type="datetime-local" required className={inputCls} value={f.end} onChange={set('end')} /></Field>
          <Button variant="success" icon={FiCheck}>Book slot</Button>
        </FormGrid>
      </Card>
      <Loading loading={loading} error={error}>
        <Card title="My bookings">
          <Table rows={data} empty="No bookings yet." cols={[
            { h: 'Charger', r: (b) => <b>{`${b.chargePointId} · C${b.connectorId}`}</b> },
            { h: 'From', r: (b) => fmtDate(b.startTime) },
            { h: 'To', r: (b) => fmtDate(b.endTime) },
            { h: 'Status', r: (b) => <Badge value={b.status} /> },
            { h: '', r: (b) => b.status === 'CONFIRMED' && <Button size="sm" variant="warn" icon={FiX} onClick={() => cancel(b.id)}>Cancel</Button> },
          ]} />
        </Card>
      </Loading>
    </Page>
  )
}
