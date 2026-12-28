import { useState } from 'react'
import { FiBattery, FiPlus, FiTrash2 } from 'react-icons/fi'
import { IoCarSportSharp } from 'react-icons/io5'
import { api } from '../api'
import { useLoad } from '../hooks'
import type { Vehicle } from '../types'
import { Alert, Button, Card, Empty, Field, FormGrid, Loading, Page, SmartImage, inputCls } from '../components/ui'
import { IMG, pick } from '../lib/images'

const blank = { registrationNumber: '', make: '', model: '', batteryCapacityKwh: '', connectorType: 'CCS2' }

export default function Vehicles() {
  const { data, error, loading, reload } = useLoad<Vehicle[]>(() => api.get('/api/vehicles'))
  const [f, setF] = useState(blank)
  const [err, setErr] = useState('')
  const set = (k: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value })
  const add = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('')
    try { await api.post('/api/vehicles', { ...f, batteryCapacityKwh: f.batteryCapacityKwh ? Number(f.batteryCapacityKwh) : null }); setF(blank); reload() }
    catch (x) { setErr((x as Error).message) }
  }
  const del = async (id: number) => { try { await api.del(`/api/vehicles/${id}`); reload() } catch (x) { setErr((x as Error).message) } }
  return (
    <Page title="My vehicles" sub="Keep your cars and their connector types handy" image={IMG.hero.vehicles} icon={IoCarSportSharp} tone="indigo">
      <Alert>{err}</Alert>
      <Card title="Add vehicle">
        <FormGrid onSubmit={add}>
          <Field label="Registration no."><input required className={inputCls} value={f.registrationNumber} onChange={set('registrationNumber')} /></Field>
          <Field label="Make"><input className={inputCls} value={f.make} onChange={set('make')} /></Field>
          <Field label="Model"><input className={inputCls} value={f.model} onChange={set('model')} /></Field>
          <Field label="Battery (kWh)"><input type="number" step="0.1" min="0.1" className={inputCls} value={f.batteryCapacityKwh} onChange={set('batteryCapacityKwh')} /></Field>
          <Field label="Connector">
            <select className={inputCls} value={f.connectorType} onChange={set('connectorType')}>{['CCS2', 'Type2', 'CHAdeMO', 'GB/T', 'Type1'].map((t) => <option key={t}>{t}</option>)}</select>
          </Field>
          <Button variant="success" icon={FiPlus}>Add vehicle</Button>
        </FormGrid>
      </Card>
      <Loading loading={loading} error={error}>
        {data?.length === 0 && <Empty>No vehicles added.</Empty>}
        <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
          {data?.map((v) => (
            <Card key={v.id} pad={false} className="overflow-hidden">
              <div className="relative h-44">
                <SmartImage src={pick(IMG.cars, `${v.make}${v.model}${v.id}`)} alt={`${v.make ?? ''} ${v.model ?? ''}`} seed={`car-${v.id}`} icon={IoCarSportSharp} className="h-full w-full" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#14052e]/90 to-transparent" />
                <span className="absolute right-3 top-3 rounded-full bg-indigo-500 px-3 py-1 text-xs font-bold text-white">{v.connectorType || '—'}</span>
                <div className="absolute inset-x-4 bottom-3 text-white">
                  <div className="font-display text-lg font-semibold">{[v.make, v.model].filter(Boolean).join(' ') || 'Vehicle'}</div>
                  <div className="text-xs tracking-widest text-purple-100">{v.registrationNumber}</div>
                </div>
              </div>
              <div className="flex items-center justify-between p-4">
                <span className="flex items-center gap-2 font-semibold text-emerald-600 dark:text-emerald-300"><FiBattery /> {v.batteryCapacityKwh ? `${v.batteryCapacityKwh} kWh` : '—'}</span>
                <Button size="sm" variant="danger" icon={FiTrash2} onClick={() => del(v.id)}>Remove</Button>
              </div>
            </Card>
          ))}
        </div>
      </Loading>
    </Page>
  )
}
