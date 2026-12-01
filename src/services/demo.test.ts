// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest'
import { demoApi } from './demo'

const originalUsage = { spark: 100_000, asknexa: 80_000, matchpoint: 40_000, scout: 25_000 }
const settings = { quotaAlerts: true, usageDigest: true }
const serviceKey = 'bunzl-demo-local-service-v1'

afterEach(() => localStorage.clear())

it('reads legacy usage without changing stored data and initializes new apps to zero', async () => {
  const legacy = JSON.stringify({ usage: originalUsage, history: [], preferences: { emailUpdates: true, quotaAlerts: true } })
  localStorage.setItem('bunzl-demo-v1', legacy)
  localStorage.setItem('bunzl-demo-session', '{"id":"EMP001"}')
  expect((await demoApi.quota()).remaining).toBe(755_000)
  const usage = await demoApi.breakdown()
  expect(usage.filter((row) => ['pulse', 'novaai', 'atlas'].includes(row.moduleName)).map((row) => row.totalTokens)).toEqual([0, 0, 0])
  expect(localStorage.getItem('bunzl-demo-v1')).toBe(legacy)
  expect(localStorage.getItem('bunzl-demo-session')).toBe('{"id":"EMP001"}')
  expect(localStorage.getItem(serviceKey)).toBeNull()
})

it('keeps older local-service balances and settings when new keys are absent', async () => {
  const saved = JSON.stringify({
    startingUsage: originalUsage,
    sessions: [],
    ledger: [{ requestId: 'old', moduleName: 'spark', timestamp: '2026-01-01T00:00:00Z', totalTokens: 2_500, status: 'completed', estimatedCostUsd: null }],
    settings: { quotaAlerts: false, usageDigest: true },
  })
  localStorage.setItem(serviceKey, saved)
  expect((await demoApi.quota()).remaining).toBe(752_500)
  expect(await demoApi.settings()).toEqual({ quotaAlerts: false, usageDigest: true })
  expect((await demoApi.breakdown()).filter((row) => ['pulse', 'novaai', 'atlas'].includes(row.moduleName)).map((row) => row.totalTokens)).toEqual([0, 0, 0])
  expect(localStorage.getItem(serviceKey)).toBe(saved)
})

it('preserves saved new-app usage and includes it in the balance', async () => {
  const saved = JSON.stringify({
    startingUsage: { ...originalUsage, pulse: 300, novaai: 200 },
    sessions: [],
    ledger: [{ requestId: 'existing', moduleName: 'atlas', timestamp: '2026-01-01T00:00:00Z', totalTokens: 700, status: 'completed', estimatedCostUsd: null }],
    settings,
  })
  localStorage.setItem(serviceKey, saved)
  expect(await demoApi.breakdown()).toEqual(expect.arrayContaining([
    { moduleName: 'pulse', totalTokens: 300 },
    { moduleName: 'novaai', totalTokens: 200 },
    { moduleName: 'atlas', totalTokens: 700 },
    { moduleName: 'spark', totalTokens: 100_000 },
  ]))
  expect((await demoApi.quota()).used).toBe(246_200)
  expect((await demoApi.quota()).remaining).toBe(753_800)
  expect(localStorage.getItem(serviceKey)).toBe(saved)
})

it('rejects invalid new-app usage instead of replacing it', async () => {
  const saved = JSON.stringify({ startingUsage: { ...originalUsage, pulse: -1 }, sessions: [], ledger: [], settings })
  localStorage.setItem(serviceKey, saved)
  await expect(demoApi.quota()).rejects.toThrow('Saved demo data is invalid.')
  expect(localStorage.getItem(serviceKey)).toBe(saved)
})
