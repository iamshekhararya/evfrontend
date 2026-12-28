#!/usr/bin/env node
/**
 * Auto OCPP 1.6-J charger simulator for the EV panel.
 *
 * It connects like a real charger and keeps sending OCPP requests on its own:
 *   BootNotification -> StatusNotification -> Heartbeat (loop)
 *   Authorize -> StartTransaction -> MeterValues (loop) -> StopTransaction  (repeat)
 * It also answers what the panel sends: RemoteStart/Stop, Reset, ChangeAvailability, ...
 *
 *   npm run sim                         one charger SIM001, auto sessions
 *   npm run sim -- --count 5            five chargers SIM001..SIM005
 *   npm run sim -- --manual             no auto sessions: use the panel's Remote Start button
 *   node tools/ocpp-sim/sim.mjs --help
 */
import WebSocket from 'ws'
import { parseArgs } from 'node:util'

const { values: a } = parseArgs({
  options: {
    url: { type: 'string', default: process.env.OCPP_URL ?? 'ws://localhost:8080/ocpp' },
    id: { type: 'string', default: 'SIM001' },
    count: { type: 'string', default: '1' },
    key: { type: 'string', default: process.env.OCPP_AUTH_KEY ?? '' },
    tag: { type: 'string', default: 'RFID0001' },
    connectors: { type: 'string', default: '2' },
    power: { type: 'string', default: '7.4' },
    duration: { type: 'string', default: '60' },
    meter: { type: 'string', default: '10' },
    idle: { type: 'string', default: '20' },
    speed: { type: 'string', default: '60' },
    manual: { type: 'boolean', default: false },
    once: { type: 'boolean', default: false },
    verbose: { type: 'boolean', short: 'v', default: false },
    help: { type: 'boolean', short: 'h', default: false },
  },
})

if (a.help) {
  console.log(`OCPP 1.6-J charger simulator
  --url        server base, default ws://localhost:8080/ocpp   (env OCPP_URL)
  --id         charge point id, default SIM001
  --count      number of chargers (SIM001, SIM002, ...), default 1
  --key        charger password = server OCPP_AUTH_KEY, default none (env OCPP_AUTH_KEY)
  --tag        RFID idTag used for sessions, default RFID0001 (demo driver)
  --connectors connectors per charger, default 2
  --power      charging power in kW, default 7.4
  --duration   seconds per session, 0 = until the panel stops it, default 60
  --meter      seconds between MeterValues, default 10
  --idle       seconds to wait between sessions, default 20
  --speed      simulated-time multiplier for energy, default 60 (1 real second = 1 simulated minute)
  --manual     do not start sessions on its own, only react to the panel
  --once       run a single session per connector, then stay idle
  -v           print full payloads`)
  process.exit(0)
}

const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d)
const N = { count: num(a.count, 1), connectors: num(a.connectors, 2), power: num(a.power, 7.4), duration: num(a.duration, 60), meter: num(a.meter, 10), idle: num(a.idle, 20), speed: num(a.speed, 60) }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const iso = () => new Date().toISOString()
const C = { dim: '\x1b[2m', red: '\x1b[31m', green: '\x1b[32m', yellow: '\x1b[33m', cyan: '\x1b[36m', off: '\x1b[0m' }

class Charger {
  constructor(id) {
    this.id = id
    this.seq = 0
    this.pending = new Map()
    this.heartbeatSec = 30
    this.meterSec = N.meter
    this.stopped = false
    this.retry = 0
    this.connectors = Array.from({ length: N.connectors }, (_, i) => ({ id: i + 1, status: 'Available', tx: null, busy: false, meterWh: 1000 + i * 137, soc: 20 }))
  }

  log(color, arrow, text, extra) {
    const body = a.verbose && extra !== undefined ? `${text} ${C.dim}${JSON.stringify(extra)}${C.off}` : text
    console.log(`${C.dim}${new Date().toLocaleTimeString()}${C.off} ${color}[${this.id}] ${arrow}${C.off} ${body}`)
  }

  // ---------- connection ----------
  connect() {
    if (this.stopped) return
    const headers = a.key ? { Authorization: 'Basic ' + Buffer.from(`${this.id}:${a.key}`).toString('base64') } : {}
    const ws = (this.ws = new WebSocket(`${a.url.replace(/\/$/, '')}/${this.id}`, 'ocpp1.6', { headers }))
    ws.on('open', () => { this.retry = 0; this.log(C.green, '●', 'connected'); this.boot().catch((e) => this.log(C.red, '✗', 'boot failed: ' + e.message)) })
    ws.on('message', (d) => this.onMessage(d.toString()))
    ws.on('unexpected-response', (_q, res) => this.log(C.red, '✗', `server refused the connection (HTTP ${res.statusCode}). Check the charger password (--key) and the URL.`))
    ws.on('error', (e) => this.log(C.red, '✗', e.message))
    ws.on('close', () => {
      this.clearTimers()
      for (const p of this.pending.values()) p.reject(new Error('connection closed'))
      this.pending.clear()
      if (this.stopped) return
      const wait = Math.min(30, 2 ** this.retry++) * 1000
      this.log(C.yellow, '○', `disconnected, retrying in ${wait / 1000}s`)
      setTimeout(() => this.connect(), wait)
    })
  }

  clearTimers() {
    clearInterval(this.hb)
    for (const c of this.connectors) { clearInterval(c.tx?.timer); clearTimeout(c.tx?.stopTimer); c.tx = null; c.busy = false; c.status = 'Available' }
  }

  // ---------- protocol ----------
  raw(frame) { if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(frame)) }

  call(action, payload = {}) {
    return new Promise((resolve, reject) => {
      if (this.ws?.readyState !== WebSocket.OPEN) return reject(new Error('not connected'))
      const uid = `${this.id}-${++this.seq}`
      const t = setTimeout(() => { this.pending.delete(uid); reject(new Error(`${action} timed out`)) }, 15000)
      this.pending.set(uid, { resolve: (v) => { clearTimeout(t); resolve(v) }, reject: (e) => { clearTimeout(t); reject(e) }, action })
      this.log(C.cyan, '→', action, payload)
      this.raw([2, uid, action, payload])
    })
  }

  onMessage(text) {
    let m
    try { m = JSON.parse(text) } catch { return this.log(C.red, '✗', 'bad JSON from server') }
    if (m[0] === 3) {
      const p = this.pending.get(m[1]); if (!p) return
      this.pending.delete(m[1]); this.log(C.green, '←', `${p.action} result`, m[2]); p.resolve(m[2])
    } else if (m[0] === 4) {
      const p = this.pending.get(m[1]); if (!p) return
      this.pending.delete(m[1]); this.log(C.red, '←', `${p.action} ERROR ${m[2]}: ${m[3]}`); p.reject(new Error(`${m[2]}: ${m[3]}`))
    } else if (m[0] === 2) {
      this.onCall(m[1], m[2], m[3] ?? {})
    }
  }

  async onCall(uid, action, p) {
    this.log(C.yellow, '⇠', `panel sent ${action}`, p)
    try {
      const res = await this.handle(action, p)
      this.raw([3, uid, res])
      this.log(C.yellow, '⇢', `${action} answered`, res)
    } catch (e) {
      this.raw([4, uid, e.code ?? 'InternalError', e.message, {}])
      this.log(C.red, '⇢', `${action} error: ${e.message}`)
    }
  }

  // ---------- what the panel can ask for ----------
  async handle(action, p) {
    switch (action) {
      case 'RemoteStartTransaction': {
        const c = p.connectorId ? this.connectors.find((x) => x.id === p.connectorId) : this.connectors.find((x) => !x.tx && !x.busy && x.status === 'Available')
        if (!c || c.tx || c.busy || c.status !== 'Available') return { status: 'Rejected' }
        setTimeout(() => this.startSession(c, p.idTag ?? a.tag).catch((e) => this.log(C.red, '✗', e.message)), 300)
        return { status: 'Accepted' }
      }
      case 'RemoteStopTransaction': {
        const c = this.connectors.find((x) => x.tx && x.tx.id === Number(p.transactionId))
        if (!c) return { status: 'Rejected' }
        setTimeout(() => this.stopSession(c, 'Remote').catch((e) => this.log(C.red, '✗', e.message)), 300)
        return { status: 'Accepted' }
      }
      case 'Reset': {
        setTimeout(async () => {
          for (const c of this.connectors) if (c.tx) await this.stopSession(c, p.type === 'Hard' ? 'HardReset' : 'SoftReset').catch(() => {})
          this.log(C.yellow, '↻', `${p.type} reset: rebooting`); this.ws.close()
        }, 500)
        return { status: 'Accepted' }
      }
      case 'ChangeAvailability': {
        const list = p.connectorId === 0 ? this.connectors : this.connectors.filter((x) => x.id === p.connectorId)
        if (!list.length) return { status: 'Rejected' }
        if (list.some((c) => c.tx)) return { status: 'Scheduled' }
        const status = p.type === 'Inoperative' ? 'Unavailable' : 'Available'
        setTimeout(() => list.forEach((c) => this.setStatus(c, status)), 300)
        return { status: 'Accepted' }
      }
      case 'UnlockConnector': return { status: this.connectors.some((x) => x.id === p.connectorId) ? 'Unlocked' : 'NotSupported' }
      case 'ClearCache': return { status: 'Accepted' }
      case 'DataTransfer': return { status: 'Accepted' }
      case 'GetConfiguration': {
        const all = { HeartbeatInterval: String(this.heartbeatSec), MeterValueSampleInterval: String(this.meterSec), NumberOfConnectors: String(N.connectors), AuthorizeRemoteTxRequests: 'true' }
        const keys = p.key?.length ? p.key : Object.keys(all)
        return { configurationKey: keys.filter((k) => k in all).map((k) => ({ key: k, readonly: k === 'NumberOfConnectors', value: all[k] })), unknownKey: keys.filter((k) => !(k in all)) }
      }
      case 'ChangeConfiguration': {
        const v = Number(p.value)
        if (p.key === 'HeartbeatInterval' && v > 0) { this.heartbeatSec = v; this.startHeartbeat(); return { status: 'Accepted' } }
        if (p.key === 'MeterValueSampleInterval' && v > 0) { this.meterSec = v; return { status: 'Accepted' } }
        return { status: 'NotSupported' }
      }
      case 'TriggerMessage': {
        const c = this.connectors.find((x) => x.id === (p.connectorId || 1)) ?? this.connectors[0]
        const run = { BootNotification: () => this.boot(false), Heartbeat: () => this.call('Heartbeat'), StatusNotification: () => this.sendStatus(c), MeterValues: () => c.tx && this.sendMeter(c) }[p.requestedMessage]
        if (!run) return { status: 'NotImplemented' }
        setTimeout(() => Promise.resolve(run()).catch((e) => this.log(C.red, '✗', e.message)), 300)
        return { status: 'Accepted' }
      }
      default: { const e = new Error(`${action} is not supported by the simulator`); e.code = 'NotImplemented'; throw e }
    }
  }

  // ---------- charger behaviour ----------
  async boot(startAfter = true) {
    const r = await this.call('BootNotification', { chargePointVendor: 'EVSim', chargePointModel: 'Sim-7K', chargePointSerialNumber: this.id, firmwareVersion: '1.0.0' })
    if (r.status !== 'Accepted') { this.log(C.yellow, '…', `boot ${r.status}, retrying in ${r.interval || 30}s`); await sleep((r.interval || 30) * 1000); return this.boot(startAfter) }
    this.heartbeatSec = Math.min(r.interval || 30, 30)
    if (!startAfter) return
    this.startHeartbeat()
    await this.call('StatusNotification', { connectorId: 0, status: 'Available', errorCode: 'NoError', timestamp: iso() })
    for (const c of this.connectors) await this.sendStatus(c)
    if (!a.manual) this.connectors.forEach((c, i) => this.autoLoop(c, 2000 + i * 4000))
    else this.log(C.dim, 'ℹ', 'manual mode: waiting for the panel (Chargers -> Remote start)')
  }

  startHeartbeat() { clearInterval(this.hb); this.hb = setInterval(() => this.call('Heartbeat').catch(() => {}), this.heartbeatSec * 1000) }

  sendStatus(c, status = c.status) { return this.call('StatusNotification', { connectorId: c.id, status, errorCode: 'NoError', timestamp: iso() }) }
  async setStatus(c, status) { c.status = status; await this.sendStatus(c) }

  async autoLoop(c, firstDelay) {
    await sleep(firstDelay)
    const gen = this.ws
    while (!this.stopped && this.ws === gen && this.ws.readyState === WebSocket.OPEN) {
      if (!c.tx && !c.busy && c.status === 'Available') {
        try { await this.startSession(c, a.tag) } catch (e) { this.log(C.red, '✗', `session failed: ${e.message}`) }
        if (a.once) return
      }
      await sleep(N.idle * 1000)
    }
  }

  async startSession(c, idTag) {
    if (c.tx || c.busy) return
    c.busy = true
    try {
      const auth = await this.call('Authorize', { idTag })
      if (auth.idTagInfo?.status !== 'Accepted') { this.log(C.red, '✗', `idTag ${idTag} ${auth.idTagInfo?.status}`); return }
      await this.setStatus(c, 'Preparing')
      const r = await this.call('StartTransaction', { connectorId: c.id, idTag, meterStart: Math.round(c.meterWh), timestamp: iso() })
      if (r.idTagInfo?.status !== 'Accepted' || !r.transactionId) { await this.setStatus(c, 'Available'); this.log(C.red, '✗', `start rejected (${r.idTagInfo?.status})`); return }
      c.tx = { id: r.transactionId, idTag, meterStart: Math.round(c.meterWh), last: Date.now() }
      c.soc = 20
      await this.setStatus(c, 'Charging')
      c.tx.timer = setInterval(() => this.sendMeter(c).catch(() => {}), this.meterSec * 1000)
      if (N.duration > 0) c.tx.stopTimer = setTimeout(() => this.stopSession(c, 'Local').catch((e) => this.log(C.red, '✗', e.message)), N.duration * 1000)
      this.log(C.green, '⚡', `charging on connector ${c.id} (transaction ${c.tx.id})`)
    } finally { c.busy = false }
  }

  sendMeter(c) {
    if (!c.tx) return
    const now = Date.now()
    c.meterWh += N.power * 1000 * (((now - c.tx.last) / 1000) / 3600) * N.speed
    c.tx.last = now
    c.soc = Math.min(100, 20 + ((c.meterWh - c.tx.meterStart) / 1000 / 40) * 100)
    const at = iso()
    const sv = (value, measurand, unit, extra = {}) => ({ value: String(Math.round(value)), measurand, unit, context: 'Sample.Periodic', ...extra })
    return this.call('MeterValues', {
      connectorId: c.id, transactionId: c.tx.id,
      meterValue: [{ timestamp: at, sampledValue: [sv(c.meterWh, 'Energy.Active.Import.Register', 'Wh', { location: 'Outlet' }), sv(N.power * 1000, 'Power.Active.Import', 'W', { location: 'Outlet' }), sv(c.soc, 'SoC', 'Percent', { location: 'EV' })] }],
    })
  }

  async stopSession(c, reason = 'Local') {
    const tx = c.tx
    if (!tx || c.busy) return
    c.busy = true
    clearInterval(tx.timer); clearTimeout(tx.stopTimer)
    try {
      await this.sendMeter(c).catch(() => {})
      await this.setStatus(c, 'Finishing')
      await this.call('StopTransaction', { transactionId: tx.id, idTag: tx.idTag, meterStop: Math.round(c.meterWh), timestamp: iso(), reason })
      this.log(C.green, '■', `stopped transaction ${tx.id}: ${((c.meterWh - tx.meterStart) / 1000).toFixed(2)} kWh (${reason})`)
    } finally {
      c.tx = null; c.busy = false
      await this.setStatus(c, 'Available').catch(() => {})
    }
  }

  async shutdown() {
    this.stopped = true
    for (const c of this.connectors) if (c.tx) await this.stopSession(c, 'Other').catch(() => {})
    this.ws?.close()
  }
}

const pad = String(N.count).length < 3 ? 3 : String(N.count).length
const chargers = Array.from({ length: N.count }, (_, i) => new Charger(N.count === 1 ? a.id : a.id.replace(/\d+$/, '') + String(i + 1).padStart(pad, '0')))
console.log(`${C.cyan}OCPP simulator${C.off}: ${chargers.length} charger(s) -> ${a.url}  (${a.manual ? 'manual' : 'auto'} mode${a.key ? ', with password' : ', no password'})`)
chargers.forEach((c, i) => setTimeout(() => c.connect(), i * 300))
process.on('SIGINT', async () => { console.log('\nstopping...'); await Promise.all(chargers.map((c) => c.shutdown())); setTimeout(() => process.exit(0), 400) })
