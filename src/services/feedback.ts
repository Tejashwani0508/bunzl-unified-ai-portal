import { requireDemoUser } from './demoManagement'

export type FeedbackCategory = 'bug' | 'feature' | 'general'

export interface Feedback {
  id: string
  employeeName: string
  employeeEmail: string
  category: FeedbackCategory
  description: string
  submittedAt: string
  status: 'saved-locally'
}

function isFeedback(value: unknown): value is Feedback {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return typeof item.id === 'string' && item.id.length > 0 &&
    typeof item.employeeName === 'string' && item.employeeName.trim().length > 0 &&
    typeof item.employeeEmail === 'string' && item.employeeEmail.trim().length > 0 &&
    (item.category === 'bug' || item.category === 'feature' || item.category === 'general') &&
    typeof item.description === 'string' && item.description.trim().length > 0 &&
    typeof item.submittedAt === 'string' && !Number.isNaN(Date.parse(item.submittedAt)) &&
    item.status === 'saved-locally'
}

export async function submitDemoFeedback(token: string, input: { name: string; email: string; category: FeedbackCategory; description: string }): Promise<void> {
  if (!import.meta.env.DEV || import.meta.env.VITE_AUTH_MODE !== 'demo') throw new Error('Feedback submission is not configured.')
  const employee = requireDemoUser(token)
  const name = input.name.trim()
  const email = input.email.trim()
  const description = input.description.trim()
  if (!name || !/^[^\s@]+@[^\s@]+$/.test(email) || !description || !['bug', 'feature', 'general'].includes(input.category)) throw new Error('Complete all feedback fields with a valid email address.')

  const key = `bunzl-demo-feedback-v1:${employee.id}`
  const saved = localStorage.getItem(key)
  let feedback: Feedback[] = []
  if (saved !== null) {
    let value: unknown
    try { value = JSON.parse(saved) } catch { throw new Error('Saved demo feedback is invalid and was not changed.') }
    if (!Array.isArray(value) || !value.every(isFeedback)) throw new Error('Saved demo feedback is invalid and was not changed.')
    feedback = value
  }
  feedback.push({ id: crypto.randomUUID(), employeeName: name, employeeEmail: email, category: input.category, description, submittedAt: new Date().toISOString(), status: 'saved-locally' })
  localStorage.setItem(key, JSON.stringify(feedback))
}
