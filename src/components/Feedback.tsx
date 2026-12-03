import { useEffect, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { Bug, Lightbulb, MessageCircle, MessageSquare, X } from 'lucide-react'
import type { DemoEmployee } from '../config/demoEmployees'
import { errorMessage } from '../services/api'
import { submitDemoFeedback } from '../services/feedback'
import type { FeedbackCategory } from '../services/feedback'

const categories = [
  { value: 'bug', label: 'Bug', icon: Bug },
  { value: 'feature', label: 'Feature Request', icon: Lightbulb },
  { value: 'general', label: 'General Feedback', icon: MessageCircle },
] as const

function FeedbackDialog({ employee, token, onClose }: { employee: DemoEmployee; token: string; onClose: () => void }) {
  const [name, setName] = useState(employee.name)
  const [email, setEmail] = useState(employee.email ?? '')
  const [emailValid, setEmailValid] = useState(false)
  const [category, setCategory] = useState<FeedbackCategory | ''>('')
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [closing, setClosing] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const emailInput = useRef<HTMLInputElement>(null)
  const timer = useRef<number | undefined>(undefined)
  const ready = Boolean(name.trim() && email.trim() && emailValid && category && description.trim())

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    const previous = document.activeElement
    const bodyOverflow = document.body.style.overflow
    const rootOverflow = document.documentElement.style.overflow
    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'
    element.showModal()
    return () => {
      window.clearTimeout(timer.current)
      element.close()
      document.body.style.overflow = bodyOverflow
      document.documentElement.style.overflow = rootOverflow
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus()
    }
  }, [])

  useEffect(() => {
    setEmailValid(Boolean(email.trim()) && Boolean(emailInput.current?.validity.valid))
  }, [email])

  function close() {
    if (submitting || closing) return
    setClosing(true)
    const delay = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 180
    timer.current = window.setTimeout(onClose, delay)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!ready || !category || !event.currentTarget.reportValidity()) return
    setSubmitting(true); setError(''); setSuccess(false)
    try {
      await new Promise<void>((resolve) => window.setTimeout(resolve, 0))
      await submitDemoFeedback(token, { name, email, category, description })
      setName(''); setEmail(''); setCategory(''); setDescription(''); setSuccess(true)
    } catch (failure) { setError(errorMessage(failure)) }
    finally { setSubmitting(false) }
  }

  function keepFocus(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== 'Tab') return
    const controls = dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled):not([type="hidden"]), textarea:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])')
    if (!controls?.length) { event.preventDefault(); return }
    const first = controls[0]
    const last = controls[controls.length - 1]
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
  }

  return <dialog ref={dialog} className={`feedback-dialog ${closing ? 'feedback-closing' : ''}`} aria-labelledby="feedback-title" aria-describedby="feedback-subtitle"
    onKeyDown={keepFocus}
    onCancel={(event) => { event.preventDefault(); close() }}
    onClick={(event) => { if (event.target === event.currentTarget) close() }}>
    <div className="feedback-header">
      <div><h2 id="feedback-title">Submit Feedback</h2><p id="feedback-subtitle">Report a bug, request a feature, or share your thoughts.</p></div>
      <button type="button" className="feedback-close" onClick={close} disabled={submitting || closing} aria-label="Close feedback"><X size={20} /></button>
    </div>
    <form className="feedback-form" onSubmit={submit}>
      <p className="feedback-notice">Demo only: feedback is saved in this browser, not sent to a server. Do not include sensitive information.</p>
      <label htmlFor="feedback-name">Name <span aria-hidden="true">*</span></label>
      <input id="feedback-name" value={name} onChange={(event) => { setName(event.target.value); setSuccess(false) }} required />
      <label htmlFor="feedback-email">Email <span aria-hidden="true">*</span></label>
      <input ref={emailInput} id="feedback-email" type="email" value={email} onChange={(event) => { setEmail(event.target.value); setSuccess(false) }} required />
      <fieldset className="feedback-categories"><legend>Category <span aria-hidden="true">*</span></legend>
        <div className="feedback-category-grid">{categories.map(({ value, label, icon: Icon }) => <label key={value} className={`feedback-category ${category === value ? 'selected' : ''}`}>
          <input type="radio" name="feedback-category" value={value} checked={category === value} onChange={() => { setCategory(value); setSuccess(false) }} required />
          <Icon size={23} aria-hidden="true" /><span>{label}</span>
        </label>)}</div>
      </fieldset>
      <label htmlFor="feedback-description">Description <span aria-hidden="true">*</span></label>
      <textarea id="feedback-description" rows={5} value={description} onChange={(event) => { setDescription(event.target.value); setSuccess(false) }} placeholder="Describe the issue or your suggestion in detail..." required />
      {error && <p className="form-error" role="alert">{error}</p>}
      {success && <p className="success-message" role="status">Thank you! Your feedback was saved in this browser only; it was not sent to a server.</p>}
      <button className="feedback-submit" type="submit" disabled={!ready || submitting || closing}>{submitting ? 'Saving...' : 'Submit Feedback'}</button>
    </form>
  </dialog>
}

export default function Feedback({ employee, token, open, onOpen, onClose }: { employee: DemoEmployee; token: string; open: boolean; onOpen: () => void; onClose: () => void }) {
  return <>
    <button className="feedback-launcher" type="button" aria-label="Open feedback" onClick={onOpen}><MessageSquare size={24} aria-hidden="true" /></button>
    {open && <FeedbackDialog employee={employee} token={token} onClose={onClose} />}
  </>
}
