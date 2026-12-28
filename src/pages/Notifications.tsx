import { FiBell, FiCheck } from 'react-icons/fi'
import { api } from '../api'
import { fmtDate, useLoad } from '../hooks'
import type { Notification } from '../types'
import { Button, Card, Empty, IconTile, Loading, Page } from '../components/ui'
import { IMG } from '../lib/images'

export default function Notifications() {
  const { data, error, loading, reload } = useLoad<Notification[]>(() => api.get('/api/notifications'), { interval: 6000 })
  const read = async (id: number) => { await api.post(`/api/notifications/${id}/read`); reload() }
  return (
    <Page title="Notifications" sub="Charging, billing and booking updates" image={IMG.hero.notifications} icon={FiBell} tone="red">
      <Loading loading={loading} error={error}>
        {!data?.length && <Empty>You're all caught up.</Empty>}
        <div className="space-y-3">
          {data?.map((n) => (
            <Card key={n.id} className={n.seen ? 'opacity-60' : 'border-l-4 !border-l-amber-500'}>
              <div className="flex items-start gap-4">
                <IconTile icon={FiBell} tone={n.seen ? 'slate' : 'amber'} />
                <div className="min-w-0 flex-1"><div className="font-semibold">{n.title}</div><p className="text-mute">{n.message}</p><span className="text-xs text-mute">{fmtDate(n.createdAt)}</span></div>
                {!n.seen && <Button size="sm" variant="info" icon={FiCheck} onClick={() => read(n.id)}>Mark read</Button>}
              </div>
            </Card>
          ))}
        </div>
      </Loading>
    </Page>
  )
}
