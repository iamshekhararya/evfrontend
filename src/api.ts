// Thin REST client for the Spring Boot backend (HTTP Basic auth, stateless).
interface Creds { email: string; password: string }
let creds: Creds | null = null
let onUnauthorized: () => void = () => {}

export const setCreds = (email?: string, password?: string) => { creds = email ? { email, password: password ?? '' } : null }
export const setUnauthorizedHandler = (fn: () => void) => { onUnauthorized = fn }

// Backend URL (Render). Set VITE_API_URL in Vercel; empty = same origin (local dev proxy).
const BASE = ((import.meta as any).env.VITE_API_URL || '').replace(/\/+$/, '')

const basic = () => 'Basic ' + btoa(unescape(encodeURIComponent(`${creds!.email}:${creds!.password}`)))

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (creds) headers.Authorization = basic()
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const res = await fetch(BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  if (res.status === 401) { onUnauthorized(); throw new Error('Invalid email or password') }
  const text = await res.text()
  let data: any = null
  try { data = text ? JSON.parse(text) : null } catch { data = text }
  if (!res.ok) {
    const fields = data && typeof data.data === 'object' && data.data ? Object.values(data.data).join(', ') : ''
    throw new Error((data && data.message) || fields || `Request failed (${res.status})`)
  }
  return data as T
}

export const api = {
  get: <T = any>(p: string) => request<T>('GET', p),
  post: <T = any>(p: string, b?: unknown) => request<T>('POST', p, b ?? {}),
  put: <T = any>(p: string, b?: unknown) => request<T>('PUT', p, b ?? {}),
  patch: <T = any>(p: string) => request<T>('PATCH', p),
  del: <T = any>(p: string) => request<T>('DELETE', p),
}