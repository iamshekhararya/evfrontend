import { useState } from 'react'
import { FiMapPin, FiPlus, FiSave, FiX } from 'react-icons/fi'
import { api } from '../api'
import { useAuth } from '../auth'
import { money, useLoad } from '../hooks'
import type { ChargePoint, Station } from '../types'
import { Alert, Button, Card, Empty, Field, FormGrid, Loading, Page, SmartImage, inputCls } from '../components/ui'
import { IMG, pick } from '../lib/images'

const blank = { name: '', address: '', city: '', pricePerKwh: '' }

export default function Stations() {
  const { isStaff } = useAuth()
  const { data, error, loading, reload } = useLoad<Station[]>(() => api.get('/api/stations'))
  const chargers = useLoad<ChargePoint[]>(() => api.get('/api/charge-points'))
  const [f, setF] = useState(blank)
  const [open, setOpen] = useState(false)
  const [err, setErr] = useState('')
  const set = (k: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })

  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('')
    try { await api.post('/api/stations', { ...f, pricePerKwh: Number(f.pricePerKwh) }); setF(blank); setOpen(false); reload() }
    catch (x) { setErr((x as Error).message) }
  }
  const assign = async (cpId: string, stationId: string) => { try { await api.put(`/api/charge-points/${cpId}/station/${stationId}`); chargers.reload(); reload() } catch (x) { setErr((x as Error).message) } }

  return (
    <Page title="Stations" sub="Charging sites and their price per kWh" image={IMG.hero.stations} icon={FiMapPin} tone="blue"
      action={isStaff && <Button variant={open ? 'ghost' : 'info'} icon={open ? FiX : FiPlus} onClick={() => setOpen(!open)}>{open ? 'Close' : 'New station'}</Button>}>
      <Alert>{err}</Alert>
      {open && (
        <Card title="New station">
          <FormGrid onSubmit={save}>
            <Field label="Name"><input required className={inputCls} value={f.name} onChange={set('name')} /></Field>
            <Field label="City"><input className={inputCls} value={f.city} onChange={set('city')} /></Field>
            <Field label="Address"><input className={inputCls} value={f.address} onChange={set('address')} /></Field>
            <Field label="Price per kWh (₹)"><input required type="number" step="0.01" min="0.01" className={inputCls} value={f.pricePerKwh} onChange={set('pricePerKwh')} /></Field>
            <Button variant="success" icon={FiSave}>Save station</Button>
          </FormGrid>
        </Card>
      )}
      <Loading loading={loading} error={error}>
        {data?.length === 0 && <Empty>No stations yet.</Empty>}
        <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
          {data?.map((s) => {
            const mine = chargers.data?.filter((c) => c.stationId === s.id) || []
            return (
              <Card key={s.id} pad={false} className="overflow-hidden">
                <div className="relative h-40">
                  <SmartImage src={pick(IMG.stations, s.id)} alt={s.name} seed={`station-${s.id}`} icon={FiMapPin} className="h-full w-full" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#14052e]/90 to-transparent" />
                  <span className="absolute right-3 top-3 rounded-full bg-emerald-500 px-3 py-1 text-xs font-bold text-white shadow-lg">{money(s.pricePerKwh)} / kWh</span>
                  <div className="absolute inset-x-4 bottom-3 text-white"><div className="font-display text-lg font-semibold">{s.name}</div><div className="flex items-center gap-1 text-xs text-purple-100"><FiMapPin /> {[s.address, s.city].filter(Boolean).join(', ') || '—'}</div></div>
                </div>
                <div className="flex flex-wrap items-center gap-2 p-4">
                  <span className="text-xs font-semibold text-mute">Chargers</span>
                  {mine.length ? mine.map((c) => <span key={c.chargePointId} className="rounded-full bg-purple-500/10 px-2.5 py-0.5 text-xs font-semibold text-purple-600 dark:text-purple-300">{c.chargePointId}</span>) : <span className="text-xs text-mute">none</span>}
                </div>
              </Card>
            )
          })}
        </div>
        {isStaff && chargers.data?.some((c) => !c.stationId) && !!data?.length && (
          <Card title="Unassigned chargers (auto-registered over OCPP)">
            <div className="divide-y divide-line/70">
              {chargers.data.filter((c) => !c.stationId).map((c) => (
                <div className="flex items-center justify-between gap-3 py-2.5" key={c.chargePointId}>
                  <b>{c.chargePointId}</b>
                  <select className={`${inputCls} max-w-xs`} defaultValue="" onChange={(e) => e.target.value && assign(c.chargePointId, e.target.value)}>
                    <option value="">Assign to station…</option>
                    {data.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
              ))}
            </div>
          </Card>
        )}
      </Loading>
    </Page>
  )
}
