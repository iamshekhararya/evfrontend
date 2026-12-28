import { useCallback, useEffect, useRef, useState } from 'react'

// Load data from an async fn; optionally poll for "live" updates.
export function useLoad<T>(fn: () => Promise<T>, { interval = 0, deps = [] as unknown[] } = {}) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const fnRef = useRef(fn)
  fnRef.current = fn

  const reload = useCallback(async () => {
    try { setData(await fnRef.current()); setError('') }
    catch (e) { setError((e as Error).message) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => {
    setLoading(true)
    reload()
    if (!interval) return
    const t = setInterval(reload, interval)
    return () => clearInterval(t)
  }, [reload, interval, ...deps]) // eslint-disable-line
  return { data, error, loading, reload }
}

export const fmtDate = (v?: string | null) => (v ? new Date(v).toLocaleString() : '—')
export const money = (v?: number | string | null) => (v == null ? '—' : '₹' + Number(v).toFixed(2))
export const kwh = (v?: number | string | null) => (v == null ? '—' : Number(v).toFixed(2) + ' kWh')
