// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { submitDemoFeedback } from './feedback'

const input = { name: 'Demo User', email: 'demo@example.test', category: 'bug' as const, description: 'Issue' }

afterEach(() => { localStorage.clear(); vi.unstubAllEnvs() })

it('stores structured feedback only for the signed-in employee', async () => {
  vi.stubEnv('VITE_AUTH_MODE', 'demo')
  localStorage.setItem('bunzl-demo-session', JSON.stringify({ id: 'EMP001' }))
  await submitDemoFeedback('EMP001', input)
  await submitDemoFeedback('EMP001', { ...input, description: 'Another issue' })
  const saved = JSON.parse(localStorage.getItem('bunzl-demo-feedback-v1:EMP001') ?? 'null')
  expect(saved).toHaveLength(2)
  expect(saved[0]).toMatchObject({ employeeName: 'Demo User', employeeEmail: 'demo@example.test', category: 'bug', description: 'Issue', status: 'saved-locally' })
  expect(saved[0].id).not.toBe(saved[1].id)
  expect(Number.isNaN(Date.parse(saved[0].submittedAt))).toBe(false)
  expect(localStorage.getItem('bunzl-demo-feedback-v1:EMP002')).toBeNull()
  await expect(submitDemoFeedback('EMP002', input)).rejects.toThrow('session is invalid')
})

it('does not replace invalid saved data or accept incomplete feedback', async () => {
  vi.stubEnv('VITE_AUTH_MODE', 'demo')
  localStorage.setItem('bunzl-demo-session', JSON.stringify({ id: 'EMP001' }))
  localStorage.setItem('bunzl-demo-feedback-v1:EMP001', 'invalid')
  await expect(submitDemoFeedback('EMP001', input)).rejects.toThrow('invalid and was not changed')
  expect(localStorage.getItem('bunzl-demo-feedback-v1:EMP001')).toBe('invalid')
  await expect(submitDemoFeedback('EMP001', { ...input, description: '  ' })).rejects.toThrow('Complete all feedback fields')
})

it('does not allow the demo submission service outside demo mode', async () => {
  vi.stubEnv('VITE_AUTH_MODE', 'production')
  await expect(submitDemoFeedback('EMP001', input)).rejects.toThrow('not configured')
})
