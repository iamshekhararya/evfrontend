import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, setCreds, setUnauthorizedHandler } from './api'
import type { User } from './types'

interface AuthValue {
  user: User | null
  ready: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  register: (form: { fullName: string; email: string; password: string; phone: string }) => Promise<void>
  role?: User['role']
  isStaff: boolean
  isAdmin: boolean
}

const Ctx = createContext<AuthValue>(null as unknown as AuthValue)
export const useAuth = () => useContext(Ctx)

const KEY = 'ev.session'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(false)

  const logout = useCallback(() => {
    setCreds()
    try { sessionStorage.removeItem(KEY) } catch {}
    setUser(null)
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    setCreds(email, password)
    try {
      const me = await api.get<User>('/api/auth/me')
      try { sessionStorage.setItem(KEY, JSON.stringify({ email, password })) } catch {}
      setUser(me)
    } catch (e) { setCreds(); throw e }
  }, [])

  const register = useCallback(async (form: { fullName: string; email: string; password: string; phone: string }) => {
    await api.post('/api/auth/register', form)
    await login(form.email, form.password)
  }, [login])

  useEffect(() => {
    setUnauthorizedHandler(logout)
    let saved: { email: string; password: string } | null = null
    try { saved = JSON.parse(sessionStorage.getItem(KEY) || 'null') } catch {}
    if (saved) login(saved.email, saved.password).catch(() => {}).finally(() => setReady(true))
    else setReady(true)
  }, [login, logout])

  const role = user?.role
  const value: AuthValue = { user, ready, login, logout, register, role, isStaff: role === 'ADMIN' || role === 'OPERATOR', isAdmin: role === 'ADMIN' }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
