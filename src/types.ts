export type Role = 'ADMIN' | 'OPERATOR' | 'DRIVER'

export interface User {
  id: number
  fullName: string
  email: string
  role: Role
  idTag?: string | null
  phone?: string | null
  active: boolean
}
export interface Connector { connectorId: number; status: string; errorCode?: string | null }
export interface ChargePoint {
  chargePointId: string
  vendor?: string | null
  model?: string | null
  firmwareVersion?: string | null
  lastHeartbeat?: string | null
  connected: boolean
  stationId?: number | null
  connectors: Connector[]
}
export interface Station { id: number; name: string; address?: string | null; city?: string | null; pricePerKwh: number }
export interface Session {
  transactionId: number
  chargePointId: string
  connectorId: number
  idTag?: string | null
  userEmail?: string | null
  startTime?: string | null
  stopTime?: string | null
  energyKwh?: number | null
  status: string
}
export interface Invoice {
  id: number
  transactionId: number
  userEmail?: string | null
  energyKwh?: number | null
  ratePerKwh?: number | null
  amount?: number | null
  issuedAt?: string | null
  status: string
}
export interface Booking { id: number; chargePointId: string; connectorId: number; startTime: string; endTime: string; status: string }
export interface Vehicle { id: number; registrationNumber: string; make?: string | null; model?: string | null; batteryCapacityKwh?: number | null; connectorType?: string | null }
export interface Notification { id: number; title: string; message: string; seen: boolean; createdAt: string }
export interface OcppLog { at: string; chargePointId: string; direction: 'IN' | 'OUT'; messageType: string; action?: string | null; payload: string }

export interface PageProps { go: (id: string) => void }
