import { useState } from 'react'
import { FiCheck, FiCopy, FiExternalLink, FiLink } from 'react-icons/fi'
import { api } from '../api'
import { fmtDate, useLoad } from '../hooks'
import type { ChargePoint } from '../types'
import { Badge, Button, Card, Field, Page, Table, inputCls } from '../components/ui'
import { IMG } from '../lib/images'

const env = import.meta.env
// dev: backend on :8080. Production: nginx serves /ocpp on the same host and port as this page.
const HOST = env.VITE_OCPP_HOST || window.location.hostname
const PORT = env.VITE_OCPP_PORT ?? (env.DEV ? '8080' : window.location.port)
const SCHEME = env.VITE_OCPP_SCHEME || (window.location.protocol === 'https:' ? 'wss' : 'ws')

const TOOLS: { name: string; note: string; url: string }[] = [
  { name: 'Built-in auto simulator', note: 'Run `npm run sim` in the frontend folder. It boots, heartbeats and charges on its own. Add `-- --manual` to test the Remote Start button.', url: '' },
  { name: 'SME OCPPSim', note: 'Web UI, OCPP 1.6J / 2.0.1, frame log, built-in test CSMS', url: 'https://pypi.org/project/sme-ocpp-sim/' },
  { name: 'eveys-mobility Simulator', note: 'Runs a full session: authorize, charge, meter values, stop', url: 'https://github.com/eveys-mobility/Simulator' },
  { name: 'LinkCharge Hub', note: 'Desktop tool with a one-click smoke test (PASS / FAIL)', url: 'https://linkchargehub.com/en/ocpp-test/' },
]

// Charger test frames, in the order a real session sends them.
const frames = (tag: string) => [
  ['1. Boot', `[2,"1","BootNotification",{"chargePointVendor":"V","chargePointModel":"M"}]`],
  ['2. Status', `[2,"2","StatusNotification",{"connectorId":1,"status":"Available","errorCode":"NoError"}]`],
  ['3. Authorize', `[2,"3","Authorize",{"idTag":"${tag}"}]`],
  ['4. Start', `[2,"4","StartTransaction",{"connectorId":1,"idTag":"${tag}","meterStart":0,"timestamp":"${new Date().toISOString()}"}]`],
  ['5. Stop', `[2,"5","StopTransaction",{"transactionId":1,"meterStop":4200,"timestamp":"${new Date().toISOString()}"}]`],
]

export default function Connect() {
  const [cpId, setCpId] = useState('CP002')
  const [copied, setCopied] = useState('')
  const base = `${SCHEME}://${HOST}${PORT ? ':' + PORT : ''}/ocpp`
  const url = `${base}/${cpId || '<chargePointId>'}`
  const { data: cps } = useLoad<ChargePoint[]>(() => api.get('/api/charge-points'), { interval: 3000 })
  const { data: live } = useLoad<string[]>(() => api.get('/api/ocpp/connected'), { interval: 3000 })

  const copy = async (k: string, v: string) => {
    try { await navigator.clipboard.writeText(v); setCopied(k); setTimeout(() => setCopied(''), 1500) } catch {}
  }
  const CopyBtn = ({ k, v }: { k: string; v: string }) => (
    <Button size="sm" variant="info" icon={copied === k ? FiCheck : FiCopy} onClick={() => copy(k, v)}>{copied === k ? 'Copied' : 'Copy'}</Button>
  )

  return (
    <Page title="Connect a charger" sub="Point a real charger or a simulator at this server. It registers itself on first connect." image={IMG.hero.connect} icon={FiLink} tone="cyan"
      action={<span className="text-sm text-mute">Live now: <b className="text-emerald-500">{live ? live.length : '…'}</b>{live?.length ? ` (${live.join(', ')})` : ''}</span>}>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Central System URL">
          <Field label="Charge point ID"><input className={inputCls} value={cpId} onChange={(e) => setCpId(e.target.value.trim())} /></Field>
          <div className="my-3 flex items-center gap-2">
            <code className="flex-1 break-all rounded-xl bg-panel2 px-3 py-2.5 text-xs text-cyan-600 dark:text-cyan-300">{url}</code>
            <CopyBtn k="url" v={url} />
          </div>
          <ul className="list-disc space-y-1.5 pl-5 text-mute">
            <li>Protocol: <b className="text-ink">OCPP 1.6-J</b>, WebSocket sub-protocol <code>ocpp1.6</code></li>
            <li>Username: <code>{cpId || '<chargePointId>'}</code>. Password: the server's <code>OCPP_AUTH_KEY</code>. If that variable is empty, the server skips the check.</li>
            <li>The charger appears in the table below after its first <code>BootNotification</code>.</li>
            <li>Behind TLS, set <code>VITE_OCPP_SCHEME=wss</code> and use <code>wss://</code>.</li>
          </ul>
        </Card>

        <Card title="Test with a free simulator">
          <p className="mb-3 text-mute">No hardware needed. Run one of these, use the URL on the left, and watch this page update.</p>
          <ul className="space-y-2">
            {TOOLS.map((t) => {
              const cls = 'flex items-center justify-between gap-3 rounded-2xl border border-line bg-panel2/60 px-4 py-3'
              const body = <span><b>{t.name}</b><span className="block text-xs text-mute">{t.note}</span></span>
              return (
                <li key={t.name}>
                  {t.url
                    ? <a href={t.url} target="_blank" rel="noreferrer" className={`${cls} transition hover:border-purple-500/60`}>{body}<FiExternalLink className="shrink-0 text-mute" /></a>
                    : <div className={cls}>{body}</div>}
                </li>
              )
            })}
          </ul>
        </Card>
      </div>

      <Card title="Raw test frames" action={<span className="text-xs text-mute">Send in order with wscat or Postman. Use idTag RFID0001.</span>}>
        <div className="space-y-2">
          {frames('RFID0001').map(([label, f]) => (
            <div key={label} className="flex items-center gap-2">
              <span className="w-24 shrink-0 text-xs font-semibold text-mute">{label}</span>
              <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap rounded-xl bg-panel2 px-3 py-2 text-xs">{f}</code>
              <CopyBtn k={label} v={f} />
            </div>
          ))}
        </div>
      </Card>

      <Card title="Chargers seen by the server">
        <Table rows={cps} empty="Waiting for the first charger to connect…" cols={[
          { h: 'Charge point', r: (c) => <b>{c.chargePointId}</b> },
          { h: 'Status', r: (c) => <Badge value={c.connected ? 'ONLINE' : 'OFFLINE'} /> },
          { h: 'Vendor / model', r: (c) => [c.vendor, c.model].filter(Boolean).join(' ') || '—' },
          { h: 'Firmware', r: (c) => c.firmwareVersion || '—' },
          { h: 'Connectors', r: (c) => c.connectors.length },
          { h: 'Last heartbeat', r: (c) => fmtDate(c.lastHeartbeat) },
        ]} />
      </Card>
    </Page>
  )
}
