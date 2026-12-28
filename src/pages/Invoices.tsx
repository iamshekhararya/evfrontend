import { useState } from 'react'
import { FiCheckCircle, FiClock, FiCreditCard, FiDollarSign } from 'react-icons/fi'
import { api } from '../api'
import { useAuth } from '../auth'
import { fmtDate, kwh, money, useLoad } from '../hooks'
import type { Invoice } from '../types'
import { Alert, Badge, Button, Card, Loading, Page, StatTile, Table, type Col } from '../components/ui'
import { IMG } from '../lib/images'

export default function Invoices() {
  const { isStaff } = useAuth()
  const { data, error, loading, reload } = useLoad<Invoice[]>(() => api.get('/api/invoices'), { interval: 8000 })
  const [err, setErr] = useState('')
  const pay = async (id: number) => { setErr(''); try { await api.post(`/api/invoices/${id}/pay`); reload() } catch (e) { setErr((e as Error).message) } }
  const sum = (st: string) => data?.filter((i) => i.status === st).reduce((a, i) => a + Number(i.amount || 0), 0) ?? 0
  const cols: Col<Invoice>[] = [
    { h: 'Invoice', r: (i) => <b>#{i.id}</b> },
    { h: 'Session', r: (i) => `#${i.transactionId}` },
    ...(isStaff ? [{ h: 'User', r: (i: Invoice) => i.userEmail || '—' }] : []),
    { h: 'Energy', r: (i) => kwh(i.energyKwh) },
    { h: 'Rate', r: (i) => money(i.ratePerKwh) },
    { h: 'Amount', r: (i) => <b className="font-display">{money(i.amount)}</b> },
    { h: 'Issued', r: (i) => fmtDate(i.issuedAt) },
    { h: 'Status', r: (i) => <Badge value={i.status} /> },
    { h: '', r: (i) => i.status === 'PENDING' && <Button size="sm" variant="success" icon={FiDollarSign} onClick={() => pay(i.id)}>Pay</Button> },
  ]
  return (
    <Page title="Billing" sub="Invoices are generated automatically when a session stops (kWh × station rate)" image={IMG.hero.invoices} icon={FiCreditCard} tone="teal">
      <Alert>{err}</Alert>
      <Loading loading={loading} error={error}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatTile icon={FiClock} tone="amber" label="Unpaid" value={money(sum('PENDING'))} />
          <StatTile icon={FiCheckCircle} tone="green" label="Paid" value={money(sum('PAID'))} />
          <StatTile icon={FiCreditCard} tone="purple" label="Invoices" value={data?.length ?? 0} />
        </div>
        <Card><Table rows={data} empty="No invoices yet." cols={cols} /></Card>
      </Loading>
    </Page>
  )
}
