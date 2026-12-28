import { useState } from 'react'
import { FiArrowDownLeft, FiArrowUpRight, FiFileText } from 'react-icons/fi'
import { api } from '../api'
import { fmtDate, useLoad } from '../hooks'
import type { ChargePoint, OcppLog } from '../types'
import { Card, Loading, Page, Table, inputCls } from '../components/ui'
import { IMG } from '../lib/images'

function Payload({ text }: { text: string }) {
  let pretty = text
  try { pretty = JSON.stringify(JSON.parse(text), null, 2) } catch {}
  return (
    <details className="max-w-[420px] whitespace-normal text-left">
      <summary className="cursor-pointer truncate rounded-lg bg-panel2 px-2 py-1 text-xs">{text}</summary>
      <pre className="mt-2 max-h-64 overflow-auto rounded-lg bg-panel2 p-3 text-xs">{pretty}</pre>
    </details>
  )
}

export default function Logs() {
  const [cp, setCp] = useState('')
  const chargers = useLoad<ChargePoint[]>(() => api.get('/api/charge-points'))
  const { data, error, loading } = useLoad<OcppLog[]>(() => api.get('/api/ocpp/logs?limit=200' + (cp ? `&chargePointId=${cp}` : '')), { interval: 3000, deps: [cp] })
  return (
    <Page title="OCPP message log" sub="Every raw frame in/out of the central system (live)" image={IMG.hero.logs} icon={FiFileText} tone="slate"
      action={<select className={`${inputCls} !w-auto`} value={cp} onChange={(e) => setCp(e.target.value)}><option value="">All chargers</option>{chargers.data?.map((c) => <option key={c.chargePointId}>{c.chargePointId}</option>)}</select>}>
      <Loading loading={loading && !data} error={error}>
        <Card>
          <Table rows={data} empty="No OCPP traffic yet." cols={[
            { h: 'Time', r: (l) => fmtDate(l.at) },
            { h: 'Charger', r: (l) => <b>{l.chargePointId}</b> },
            { h: 'Dir', r: (l) => l.direction === 'IN'
              ? <span className="inline-flex items-center gap-1 font-semibold text-sky-500"><FiArrowDownLeft /> IN</span>
              : <span className="inline-flex items-center gap-1 font-semibold text-emerald-500"><FiArrowUpRight /> OUT</span> },
            { h: 'Type', r: (l) => l.messageType },
            { h: 'Action', r: (l) => l.action || '—' },
            { h: 'Payload', r: (l) => <Payload text={l.payload} /> },
          ]} />
        </Card>
      </Loading>
    </Page>
  )
}
