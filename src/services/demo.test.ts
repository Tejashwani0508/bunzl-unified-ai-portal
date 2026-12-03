// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { demoApi } from './demo'
import { decideTokenRequest, listManagedEmployees, listTokenRequests, submitTokenRequest, updateManagedEmployee } from './demoManagement'

function signIn(id: string) { localStorage.setItem('bunzl-demo-session', JSON.stringify({ id })) }
afterEach(() => { localStorage.clear(); vi.useRealTimers() })

it('keeps legacy usage unassigned and preserves existing stored data', async () => {
  const legacy = JSON.stringify({ usage: { spark: 12345 } })
  const service = JSON.stringify({ settings: { quotaAlerts: false, usageDigest: true }, ledger: [{ totalTokens: 99 }] })
  localStorage.setItem('bunzl-demo-v1', legacy)
  localStorage.setItem('bunzl-demo-local-service-v1', service)
  signIn('EMP001')
  expect((await demoApi.quota('EMP001')).used).toBe(0)
  expect(await demoApi.settings('EMP001')).toEqual({ quotaAlerts: false, usageDigest: true })
  expect(localStorage.getItem('bunzl-demo-v1')).toBe(legacy)
  expect(localStorage.getItem('bunzl-demo-local-service-v1')).toBe(service)
})

it('isolates usage and enforces assigned applications in demo actions', async () => {
  signIn('EMP001')
  const session = await demoApi.start('EMP001', 'spark')
  await demoApi.invoke('EMP001', 'spark', session.sessionId, 'Test')
  expect((await demoApi.quota('EMP001')).used).toBe(2500)
  signIn('EMP002')
  expect((await demoApi.quota('EMP002')).used).toBe(0)
  await expect(demoApi.invoke('EMP002', 'spark', session.sessionId, 'Test')).rejects.toThrow('Session not found')
  signIn('EMP004')
  const usage = await demoApi.adminUsage('EMP004')
  expect(usage.find((row) => row.employee.id === 'EMP001')?.breakdown.find((row) => row.moduleName === 'spark')?.totalTokens).toBe(2500)
  expect(usage.find((row) => row.employee.id === 'EMP002')?.quota.used).toBe(0)
  const employee = listManagedEmployees('EMP004').find((item) => item.id === 'EMP002')!
  updateManagedEmployee('EMP004', { ...employee, monthlyLimit: 2000, applications: employee.applications.filter((item) => item !== 'spark') }, employee)
  signIn('EMP002')
  expect((await demoApi.modules('EMP002')).some((item) => item.moduleName === 'spark')).toBe(false)
  await expect(demoApi.start('EMP002', 'spark')).rejects.toThrow('Application access is not assigned')
  const limitedSession = await demoApi.start('EMP002', 'scout')
  await expect(demoApi.invoke('EMP002', 'scout', limitedSession.sessionId, 'Test')).rejects.toThrow('Insufficient quota')
  await expect(demoApi.adminUsage('EMP002')).rejects.toThrow('Administrator access is required')
})

it('checks administrator actions and applies an approval once', () => {
  signIn('EMP001')
  expect(() => listManagedEmployees('EMP001')).toThrow('Administrator access is required')
  submitTokenRequest('EMP001', 5000)
  expect(() => decideTokenRequest('EMP001', listTokenRequests('EMP001')[0].id, 'approved')).toThrow('Administrator access is required')
  signIn('EMP004')
  const request = listTokenRequests('EMP004')[0]
  decideTokenRequest('EMP004', request.id, 'approved')
  expect(listManagedEmployees('EMP004').find((employee) => employee.id === 'EMP001')?.monthlyLimit).toBe(1_005_000)
  expect(() => decideTokenRequest('EMP004', request.id, 'approved')).toThrow('no longer pending')
})

it('rejects requests without changing quota and prevents removing the last administrator', () => {
  signIn('EMP001')
  submitTokenRequest('EMP001', 5000)
  signIn('EMP005')
  decideTokenRequest('EMP005', listTokenRequests('EMP005')[0].id, 'rejected')
  const employees = listManagedEmployees('EMP005')
  expect(employees.find((employee) => employee.id === 'EMP001')?.monthlyLimit).toBe(1_000_000)
  const syed = employees.find((employee) => employee.id === 'EMP004')!
  updateManagedEmployee('EMP005', { ...syed, role: 'employee' }, syed)
  const sanjay = listManagedEmployees('EMP005').find((employee) => employee.id === 'EMP005')!
  expect(() => updateManagedEmployee('EMP005', { ...sanjay, role: 'employee' }, sanjay)).toThrow('At least one administrator')
})

it('resets monthly usage while retaining the recurring quota', async () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-15T00:00:00Z'))
  signIn('EMP001')
  const session = await demoApi.start('EMP001', 'spark')
  await demoApi.invoke('EMP001', 'spark', session.sessionId, 'Test')
  expect((await demoApi.quota('EMP001')).used).toBe(2500)
  submitTokenRequest('EMP001', 5000)
  signIn('EMP004')
  decideTokenRequest('EMP004', listTokenRequests('EMP004')[0].id, 'approved')
  signIn('EMP001')
  vi.setSystemTime(new Date('2027-01-01T00:00:00Z'))
  expect((await demoApi.quota('EMP001')).used).toBe(0)
  expect((await demoApi.quota('EMP001')).limit).toBe(1_005_000)
})

it('does not overwrite a newer quota with a stale employee edit', () => {
  signIn('EMP001')
  submitTokenRequest('EMP001', 5000)
  signIn('EMP004')
  const employee = listManagedEmployees('EMP004').find((item) => item.id === 'EMP001')!
  decideTokenRequest('EMP004', listTokenRequests('EMP004')[0].id, 'approved')
  expect(() => updateManagedEmployee('EMP004', { ...employee, name: 'Updated' }, employee)).toThrow('Employee details changed')
  expect(listManagedEmployees('EMP004').find((item) => item.id === 'EMP001')?.monthlyLimit).toBe(1_005_000)
})

it('rejects actions using another employee token and invalid stored data', async () => {
  signIn('EMP001')
  await expect(demoApi.quota('EMP004')).rejects.toThrow('session is invalid')
  localStorage.setItem('bunzl-demo-management-v1', '{}')
  await expect(demoApi.quota('EMP001')).rejects.toThrow('management data is invalid')
})
