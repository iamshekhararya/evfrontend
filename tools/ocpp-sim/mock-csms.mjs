#!/usr/bin/env node
// Tiny fake central system, only to self-test sim.mjs without the Java backend.
//   node tools/ocpp-sim/mock-csms.mjs [--remote]    (port 9000, path /ocpp/<id>)
import { WebSocketServer } from 'ws'
const remote = process.argv.includes('--remote')
const key = process.env.MOCK_KEY ?? ''
const wss = new WebSocketServer({
  port: 9000,
  handleProtocols: (p) => (p.has('ocpp1.6') ? 'ocpp1.6' : false),
  verifyClient: ({ req }) => {
    if (!key) return true
    const got = Buffer.from((req.headers.authorization ?? '').replace('Basic ', ''), 'base64').toString()
    return got.endsWith(':' + key)
  },
})
let tx = 0
wss.on('connection', (ws, req) => {
  const id = req.url.split('/').pop()
  let meters = 0, n = 0
  const send = (action, p) => { const uid = 'srv-' + ++n; ws.send(JSON.stringify([2, uid, action, p])); console.log(`[mock] -> ${id} ${action}`) }
  console.log(`[mock] ${id} connected`)
  ws.on('message', (d) => {
    const m = JSON.parse(d.toString())
    if (m[0] === 3 || m[0] === 4) return console.log(`[mock] <- ${id} answer ${JSON.stringify(m[2])}`)
    const [, uid, action, p] = m
    console.log(`[mock] <- ${id} ${action} ${JSON.stringify(p)}`)
    const reply = {
      BootNotification: { status: 'Accepted', currentTime: new Date().toISOString(), interval: 10 },
      Heartbeat: { currentTime: new Date().toISOString() },
      Authorize: { idTagInfo: { status: 'Accepted' } },
      StartTransaction: { transactionId: ++tx, idTagInfo: { status: 'Accepted' } },
      StopTransaction: { idTagInfo: { status: 'Accepted' } },
    }[action] ?? {}
    ws.send(JSON.stringify([3, uid, reply]))
    if (remote && action === 'BootNotification') setTimeout(() => send('RemoteStartTransaction', { idTag: 'RFID0001' }), 1500)
    if (remote && action === 'MeterValues' && ++meters === 2) send('RemoteStopTransaction', { transactionId: p.transactionId })
    if (remote && action === 'StopTransaction') setTimeout(() => { send('GetConfiguration', {}); send('ChangeAvailability', { connectorId: 1, type: 'Inoperative' }) }, 500)
  })
})
console.log('[mock] listening on ws://localhost:9000/ocpp/<id>')
