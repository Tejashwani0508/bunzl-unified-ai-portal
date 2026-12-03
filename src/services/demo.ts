import { ApiError } from './api'
import type { Quota, Session, Settings, UsageRow } from './api'
import { listManagedEmployees, requireDemoUser } from './demoManagement'
import { demoModules as modules } from '../config/demoModules'

const storageKey = 'bunzl-demo-local-service-v2'
const cost = 2_500
const expiryMs = 120_000

interface LocalSession extends Session { lastHeartbeat: number }
interface LocalData { sessions: LocalSession[]; ledger: UsageRow[]; settings: Settings }

function parseSaved(value: string, message: string): unknown {
  try { return JSON.parse(value) }
  catch (error) {
    if (error instanceof SyntaxError) throw new Error(message)
    throw error
  }
}

function readData(userId: string): LocalData {
  const saved = localStorage.getItem(`${storageKey}:${userId}`)
  if (saved === null) {
    let settings = { quotaAlerts: true, usageDigest: true }
    const legacy = localStorage.getItem('bunzl-demo-local-service-v1')
    if (legacy !== null) {
      const value = parseSaved(legacy, 'Existing demo preferences are invalid.')
      if (!value || typeof value !== 'object' || !('settings' in value) || !value.settings || typeof value.settings !== 'object' || !('quotaAlerts' in value.settings) || typeof value.settings.quotaAlerts !== 'boolean' || !('usageDigest' in value.settings) || typeof value.settings.usageDigest !== 'boolean') throw new Error('Existing demo preferences are invalid.')
      settings = { quotaAlerts: value.settings.quotaAlerts, usageDigest: value.settings.usageDigest }
    }
    return { sessions: [], ledger: [], settings }
  }
  const value = parseSaved(saved, 'Saved demo data is invalid.')
  if (!value || typeof value !== 'object' || !('sessions' in value) || !Array.isArray(value.sessions) || !('ledger' in value) || !Array.isArray(value.ledger) || !('settings' in value) || !value.settings || typeof value.settings !== 'object' || !('quotaAlerts' in value.settings) || typeof value.settings.quotaAlerts !== 'boolean' || !('usageDigest' in value.settings) || typeof value.settings.usageDigest !== 'boolean') throw new Error('Saved demo data is invalid.')
  const validSession = (item: unknown): item is LocalSession => {
    if (!item || typeof item !== 'object') return false
    const v = item as Record<string, unknown>
    return typeof v.sessionId === 'string' && typeof v.moduleName === 'string' && typeof v.startedAt === 'string' && typeof v.lastHeartbeat === 'number' && ['active', 'completed', 'expired'].includes(String(v.status)) && typeof v.tokensUsed === 'number' && (v.endedAt === undefined || typeof v.endedAt === 'string') && (v.remainingQuota === undefined || typeof v.remainingQuota === 'number')
  }
  const validRow = (item: unknown): item is UsageRow => {
    if (!item || typeof item !== 'object') return false
    const v = item as Record<string, unknown>
    return typeof v.requestId === 'string' && typeof v.moduleName === 'string' && typeof v.timestamp === 'string' && !Number.isNaN(Date.parse(v.timestamp)) && Number.isSafeInteger(v.totalTokens) && Number(v.totalTokens) >= 0 && typeof v.status === 'string' && (v.estimatedCostUsd === null || (typeof v.estimatedCostUsd === 'number' && Number.isFinite(v.estimatedCostUsd) && v.estimatedCostUsd >= 0))
  }
  if (!value.sessions.every(validSession) || !value.ledger.every(validRow)) throw new Error('Saved demo data is invalid.')
  return { sessions: value.sessions, ledger: value.ledger, settings: { quotaAlerts: value.settings.quotaAlerts, usageDigest: value.settings.usageDigest } }
}

function writeData(userId: string, data: LocalData) {
  localStorage.setItem(`${storageKey}:${userId}`, JSON.stringify(data))
}

function currentRows(data: LocalData): UsageRow[] {
  const now = new Date()
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString()
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)).toISOString()
  return data.ledger.filter((row) => row.timestamp >= start && row.timestamp < end)
}

function quota(data: LocalData, limit: number): Quota {
  const now = new Date()
  const used = currentRows(data).reduce((sum, row) => sum + row.totalTokens, 0)
  return { limit, used, reserved: 0, remaining: Math.max(0, limit - used), resetDate: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)).toISOString(), scope: 'user', asOf: now.toISOString() }
}

function getSession(userId: string, data: LocalData, id: string, limit: number): LocalSession {
  const session = data.sessions.find((item) => item.sessionId === id)
  if (!session) throw new ApiError('Session not found.', 404, 'NOT_FOUND')
  if (session.status === 'active' && Date.now() - session.lastHeartbeat >= expiryMs) {
    session.status = 'expired'
    session.endedAt = new Date().toISOString()
    session.remainingQuota = quota(data, limit).remaining
    writeData(userId, data)
  }
  return session
}

function requireModule(name: string) {
  const module = modules.find((item) => item.moduleName === name)
  if (!module) throw new ApiError('Unknown module.', 400, 'INVALID_MODULE')
  return module
}

export const demoApi = {
  adminModules: async (token: string) => {
    listManagedEmployees(token)
    return modules
  },
  modules: async (token: string) => {
    const user = requireDemoUser(token)
    return modules.filter((module) => user.applications.includes(module.moduleName))
  },
  quota: async (token: string) => {
    const user = requireDemoUser(token)
    return quota(readData(user.id), user.monthlyLimit)
  },
  breakdown: async (token: string) => {
    const user = requireDemoUser(token)
    const data = readData(user.id)
    return modules.map(({ moduleName }) => ({ moduleName, totalTokens: currentRows(data).filter((row) => row.moduleName === moduleName).reduce((sum, row) => sum + row.totalTokens, 0) }))
  },
  history: async (token: string, params: URLSearchParams) => {
    const user = requireDemoUser(token)
    const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1)
    const pageSize = Math.min(100, Math.max(1, Number.parseInt(params.get('pageSize') ?? '10', 10) || 10))
    const module = params.get('module')
    const from = params.get('from')
    const to = params.get('to')
    const rows = readData(user.id).ledger.filter((row) => (!module || row.moduleName === module) && (!from || row.timestamp >= from) && (!to || row.timestamp <= to)).reverse()
    return { items: rows.slice((page - 1) * pageSize, page * pageSize), total: rows.length, page, pageSize }
  },
  start: async (token: string, moduleName: string): Promise<Session> => {
    const user = requireDemoUser(token)
    if (!user.applications.includes(moduleName)) throw new ApiError('Application access is not assigned.', 403, 'FORBIDDEN')
    if (requireModule(moduleName).integrationUrl !== undefined) throw new ApiError('Application integration is not configured for demo sessions.', 400, 'INVALID_MODULE')
    const data = readData(user.id)
    const session: LocalSession = { sessionId: crypto.randomUUID(), moduleName, status: 'active', startedAt: new Date().toISOString(), lastHeartbeat: Date.now(), tokensUsed: 0 }
    data.sessions.push(session)
    writeData(user.id, data)
    return { ...session, launchUrl: `${window.location.origin}/demo/${moduleName}?sessionId=${session.sessionId}&fixture=employee` }
  },
  sessions: async (token: string): Promise<Session[]> => {
    const user = requireDemoUser(token)
    const data = readData(user.id)
    for (const session of data.sessions) getSession(user.id, data, session.sessionId, user.monthlyLimit)
    return data.sessions.filter((session) => session.status !== 'active')
  },
  heartbeat: async (token: string, id: string): Promise<Session> => {
    const user = requireDemoUser(token)
    const data = readData(user.id)
    const session = getSession(user.id, data, id, user.monthlyLimit)
    if (session.status !== 'active') throw new ApiError('Session is no longer active.', 409, 'SESSION_ENDED')
    session.lastHeartbeat = Date.now()
    writeData(user.id, data)
    return session
  },
  end: async (token: string, id: string): Promise<Session> => {
    const user = requireDemoUser(token)
    const data = readData(user.id)
    const session = getSession(user.id, data, id, user.monthlyLimit)
    if (session.status === 'active') {
      session.status = 'completed'
      session.endedAt = new Date().toISOString()
      session.remainingQuota = quota(data, user.monthlyLimit).remaining
      writeData(user.id, data)
    }
    return session
  },
  settings: async (token: string) => readData(requireDemoUser(token).id).settings,
  saveSettings: async (token: string, settings: Settings) => {
    const user = requireDemoUser(token)
    const data = readData(user.id)
    data.settings = settings
    writeData(user.id, data)
    return settings
  },
  invoke: async (token: string, moduleName: string, sessionId: string, prompt: string) => {
    const user = requireDemoUser(token)
    if (!user.applications.includes(moduleName)) throw new ApiError('Application access is not assigned.', 403, 'FORBIDDEN')
    requireModule(moduleName)
    if (!prompt.trim()) throw new ApiError('A prompt and session ID are required.', 400, 'INVALID_REQUEST')
    const data = readData(user.id)
    const session = getSession(user.id, data, sessionId, user.monthlyLimit)
    if (session.status !== 'active' || session.moduleName !== moduleName) throw new ApiError('An active session is required.', 409, 'INVALID_SESSION')
    if (quota(data, user.monthlyLimit).remaining < cost) throw new ApiError('Insufficient quota. Contact an administrator.', 429, 'QUOTA_EXCEEDED')
    data.ledger.push({ requestId: crypto.randomUUID(), moduleName, timestamp: new Date().toISOString(), totalTokens: cost, status: 'completed', estimatedCostUsd: null })
    session.tokensUsed = (session.tokensUsed ?? 0) + cost
    writeData(user.id, data)
    return { content: `Simulated ${moduleName} response. No AI provider was contacted.` }
  },
  adminUsage: async (token: string) => listManagedEmployees(token).map((user) => {
    const data = readData(user.id)
    return { employee: user, quota: quota(data, user.monthlyLimit), breakdown: modules.map(({ moduleName }) => ({ moduleName, totalTokens: currentRows(data).filter((row) => row.moduleName === moduleName).reduce((sum, row) => sum + row.totalTokens, 0) })) }
  }),
}
