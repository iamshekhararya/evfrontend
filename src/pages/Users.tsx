import { useState } from 'react'
import { FiSlash, FiUserCheck, FiUsers } from 'react-icons/fi'
import { api } from '../api'
import { useLoad } from '../hooks'
import type { User } from '../types'
import { Alert, Badge, Button, Card, Loading, Page, SmartImage, Table } from '../components/ui'
import { IMG, avatar } from '../lib/images'

export default function Users() {
  const { data, error, loading, reload } = useLoad<User[]>(() => api.get('/api/users'))
  const [err, setErr] = useState('')
  const toggle = async (u: User) => { setErr(''); try { await api.patch(`/api/users/${u.id}/active?active=${!u.active}`); reload() } catch (e) { setErr((e as Error).message) } }
  return (
    <Page title="Users" sub="Admin only — block or unblock accounts" image={IMG.hero.users} icon={FiUsers} tone="pink">
      <Alert>{err}</Alert>
      <Loading loading={loading} error={error}>
        <Card>
          <Table rows={data} cols={[
            { h: 'Name', r: (u) => <span className="flex items-center gap-3"><SmartImage src={avatar(u.email)} alt={u.fullName} seed={u.email} icon={FiUsers} className="h-9 w-9 rounded-full" /><b>{u.fullName}</b></span> },
            { h: 'Email', r: (u) => u.email },
            { h: 'Role', r: (u) => <Badge value={u.role} /> },
            { h: 'idTag (RFID)', r: (u) => u.idTag || '—' },
            { h: 'Active', r: (u) => <Badge value={u.active ? 'ONLINE' : 'OFFLINE'} /> },
            { h: '', r: (u) => <Button size="sm" variant={u.active ? 'danger' : 'success'} icon={u.active ? FiSlash : FiUserCheck} onClick={() => toggle(u)}>{u.active ? 'Block' : 'Unblock'}</Button> },
          ]} />
        </Card>
      </Loading>
    </Page>
  )
}
