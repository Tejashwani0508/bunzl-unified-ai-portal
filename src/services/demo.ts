import { ApiError } from './api'
import type { Module, Quota, Session, Settings, UsageRow } from './api'

const storageKey = 'bunzl-demo-local-service-v1'
const cost = 2_500
const limit = 1_000_000
const expiryMs = 120_000
const baseline: Record<string, number> = { spark: 100_000, asknexa: 80_000, matchpoint: 40_000, scout: 25_000, pulse: 0, novaai: 0, atlas: 0 }
const modules: Module[] = [
  { moduleName: 'spark', displayName: 'Spark', description: 'Specification, planning and requirement knowledge.', isEnabled: true, features: ['request'] },
  { moduleName: 'asknexa', displayName: 'AskNexa', description: 'Enterprise knowledge search and insights.', isEnabled: true, features: ['request'] },
  { moduleName: 'matchpoint', displayName: 'MatchPoint', description: 'AI-powered matching and recommendations.', isEnabled: true, features: ['request'] },
  { moduleName: 'scout', displayName: 'Scout', description: 'Intelligent product and information search.', isEnabled: true, features: ['request'] },
  { moduleName: 'pulse', displayName: 'Pulse', description: import.meta.env.VITE_PULSE_DESCRIPTION || 'Application description to be configured', isEnabled: true, features: [], integrationUrl: import.meta.env.VITE_PULSE_URL || '' },
  { moduleName: 'novaai', displayName: 'Nova AI', description: import.meta.env.VITE_NOVA_AI_DESCRIPTION || 'Application description to be configured', isEnabled: true, features: [], integrationUrl: import.meta.env.VITE_NOVA_AI_URL || '' },
  { moduleName: 'atlas', displayName: 'Atlas', description: import.meta.env.VITE_ATLAS_DESCRIPTION || 'Application description to be configured', isEnabled: true, features: [], integrationUrl: import.meta.env.VITE_ATLAS_URL || '' },
]

interface LocalSession extends Session { lastHeartbeat: number }
interface LocalData { startingUsage: Record<string, number>; sessions: LocalSession[]; ledger: UsageRow[]; settings: Settings }

function isUsage(value: unknown): value is Record<string, number> {
  if (!value || typeof value !== 'object') return false
  const usage = value as Record<string, unknown>
  return Object.entries(baseline).every(([name, initial]) => (usage[name] === undefined && initial === 0) || (typeof usage[name] === 'number' && Number.isSafeInteger(usage[name]) && usage[name] >= 0))
}

function parseSaved(value: string, message: string): unknown {
  try { return JSON.parse(value) }
  catch (error) {
    if (error instanceof SyntaxError) throw new Error(message)
    throw error
  }
}

function readData(): LocalData {
  const saved = localStorage.getItem(storageKey)
  if (saved === null) {
    const legacy = localStorage.getItem('bunzl-demo-v1')
    let startingUsage = { ...baseline }
    if (legacy !== null) {
      const value = parseSaved(legacy, 'Existing demo usage data is invalid.')
      if (!value || typeof value !== 'object' || !('usage' in value) || !isUsage(value.usage)) throw new Error('Existing demo usage data is invalid.')
      startingUsage = { ...baseline, ...value.usage }
    }
    return { startingUsage, sessions: [], ledger: [], settings: { quotaAlerts: true, usageDigest: true } }
  }
  const value = parseSaved(saved, 'Saved demo data is invalid.')
  if (!value || typeof value !== 'object' || !('startingUsage' in value) || !isUsage(value.startingUsage) || !('sessions' in value) || !Array.isArray(value.sessions) || !('ledger' in value) || !Array.isArray(value.ledger) || !('settings' in value) || !value.settings || typeof value.settings !== 'object' || !('quotaAlerts' in value.settings) || typeof value.settings.quotaAlerts !== 'boolean' || !('usageDigest' in value.settings) || typeof value.settings.usageDigest !== 'boolean') throw new Error('Saved demo data is invalid.')
  const validSession = (item: unknown): item is LocalSession => {
    if (!item || typeof item !== 'object') return false
    const v = item as Record<string, unknown>
    return typeof v.sessionId === 'string' && typeof v.moduleName === 'string' && typeof v.startedAt === 'string' && typeof v.lastHeartbeat === 'number' && ['active', 'completed', 'expired'].includes(String(v.status)) && typeof v.tokensUsed === 'number' && (v.endedAt === undefined || typeof v.endedAt === 'string') && (v.remainingQuota === undefined || typeof v.remainingQuota === 'number')
  }
  const validRow = (item: unknown): item is UsageRow => {
    if (!item || typeof item !== 'object') return false
    const v = item as Record<string, unknown>
    return typeof v.requestId === 'string' && typeof v.moduleName === 'string' && typeof v.timestamp === 'string' && typeof v.totalTokens === 'number' && typeof v.status === 'string' && (v.estimatedCostUsd === null || typeof v.estimatedCostUsd === 'number')
  }
  if (!value.sessions.every(validSession) || !value.ledger.every(validRow)) throw new Error('Saved demo data is invalid.')
  return { startingUsage: { ...baseline, ...value.startingUsage }, sessions: value.sessions, ledger: value.ledger, settings: { quotaAlerts: value.settings.quotaAlerts, usageDigest: value.settings.usageDigest } }
}

function writeData(data: LocalData) {
  localStorage.setItem(storageKey, JSON.stringify(data))
}

function quota(data: LocalData): Quota {
  const now = new Date()
  const used = Object.keys(baseline).reduce((sum, name) => sum + data.startingUsage[name], 0) + data.ledger.reduce((sum, row) => sum + row.totalTokens, 0)
  return { limit, used, reserved: 0, remaining: Math.max(0, limit - used), resetDate: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)).toISOString(), scope: 'user', asOf: now.toISOString() }
}

function getSession(data: LocalData, id: string): LocalSession {
  const session = data.sessions.find((item) => item.sessionId === id)
  if (!session) throw new ApiError('Session not found.', 404, 'NOT_FOUND')
  if (session.status === 'active' && Date.now() - session.lastHeartbeat >= expiryMs) {
    session.status = 'expired'
    session.endedAt = new Date().toISOString()
    session.remainingQuota = quota(data).remaining
    writeData(data)
  }
  return session
}

function requireModule(name: string) {
  const module = modules.find((item) => item.moduleName === name)
  if (!module) throw new ApiError('Unknown module.', 400, 'INVALID_MODULE')
  return module
}

export const demoApi = {
  modules: async () => modules,
  quota: async () => quota(readData()),
  breakdown: async () => {
    const data = readData()
    return modules.map(({ moduleName }) => ({ moduleName, totalTokens: data.startingUsage[moduleName] + data.ledger.filter((row) => row.moduleName === moduleName).reduce((sum, row) => sum + row.totalTokens, 0) }))
  },
  history: async (_token: string, params: URLSearchParams) => {
    const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1)
    const pageSize = Math.min(100, Math.max(1, Number.parseInt(params.get('pageSize') ?? '10', 10) || 10))
    const module = params.get('module')
    const from = params.get('from')
    const to = params.get('to')
    const rows = readData().ledger.filter((row) => (!module || row.moduleName === module) && (!from || row.timestamp >= from) && (!to || row.timestamp <= to)).reverse()
    return { items: rows.slice((page - 1) * pageSize, page * pageSize), total: rows.length, page, pageSize }
  },
  start: async (_token: string, moduleName: string): Promise<Session> => {
    if (requireModule(moduleName).integrationUrl !== undefined) throw new ApiError('Application integration is not configured for demo sessions.', 400, 'INVALID_MODULE')
    const data = readData()
    const session: LocalSession = { sessionId: crypto.randomUUID(), moduleName, status: 'active', startedAt: new Date().toISOString(), lastHeartbeat: Date.now(), tokensUsed: 0 }
    data.sessions.push(session)
    writeData(data)
    return { ...session, launchUrl: `${window.location.origin}/demo/${moduleName}?sessionId=${session.sessionId}&fixture=employee` }
  },
  sessions: async (): Promise<Session[]> => {
    const data = readData()
    for (const session of data.sessions) getSession(data, session.sessionId)
    return data.sessions.filter((session) => session.status !== 'active')
  },
  heartbeat: async (_token: string, id: string): Promise<Session> => {
    const data = readData()
    const session = getSession(data, id)
    if (session.status !== 'active') throw new ApiError('Session is no longer active.', 409, 'SESSION_ENDED')
    session.lastHeartbeat = Date.now()
    writeData(data)
    return session
  },
  end: async (_token: string, id: string): Promise<Session> => {
    const data = readData()
    const session = getSession(data, id)
    if (session.status === 'active') {
      session.status = 'completed'
      session.endedAt = new Date().toISOString()
      session.remainingQuota = quota(data).remaining
      writeData(data)
    }
    return session
  },
  settings: async () => readData().settings,
  saveSettings: async (_token: string, settings: Settings) => {
    const data = readData()
    data.settings = settings
    writeData(data)
    return settings
  },
  invoke: async (_token: string, moduleName: string, sessionId: string, prompt: string) => {
    requireModule(moduleName)
    if (!prompt.trim()) throw new ApiError('A prompt and session ID are required.', 400, 'INVALID_REQUEST')
    const data = readData()
    const session = getSession(data, sessionId)
    if (session.status !== 'active' || session.moduleName !== moduleName) throw new ApiError('An active session is required.', 409, 'INVALID_SESSION')
    if (quota(data).remaining < cost) throw new ApiError('Insufficient quota. Contact an administrator.', 429, 'QUOTA_EXCEEDED')
    data.ledger.push({ requestId: crypto.randomUUID(), moduleName, timestamp: new Date().toISOString(), totalTokens: cost, status: 'completed', estimatedCostUsd: null })
    session.tokensUsed = (session.tokensUsed ?? 0) + cost
    writeData(data)
    return { content: `Simulated ${moduleName} response. No AI provider was contacted.` }
  },
}
