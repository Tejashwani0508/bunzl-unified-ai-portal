import { useState } from 'react'
import type { FormEvent } from 'react'
import type { DemoEmployee } from '../config/demoEmployees'
import { updateOwnProfile } from '../services/demoManagement'
import { errorMessage } from '../services/api'

export default function MyProfile({ employee, token, onChanged }: { employee: DemoEmployee; token?: string; onChanged?: () => void }) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(employee.name)
  const [email, setEmail] = useState(employee.email ?? '')
  const [designation, setDesignation] = useState(employee.designation)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  function submit(event: FormEvent) {
    event.preventDefault()
    if (!token) return
    try { updateOwnProfile(token, name, email, designation); setError(''); setSaved(true); setEditing(false); onChanged?.() }
    catch (failure) { setError(errorMessage(failure)); setSaved(false) }
  }
  return <>
    <section className="welcome"><span className="eyebrow">YOUR ACCOUNT</span><h1>My Profile</h1><p>View your employee information and account details.</p></section>
    <div className="settings-grid dashboard-section">
      <section className="workspace-card settings-card" aria-labelledby="employee-information">
        <h2 id="employee-information">Employee Information</h2>
        <dl className="profile-list">
          <div><dt>Employee ID</dt><dd>{employee.id}</dd></div>
          <div><dt>Full Name</dt><dd>{employee.name}</dd></div>
          <div><dt>Email Address</dt><dd>{employee.email?.trim() || 'Not configured'}</dd></div>
          <div><dt>Designation</dt><dd>{employee.designation}</dd></div>
          <div><dt>Role</dt><dd>{employee.role === 'admin' ? 'Administrator' : 'Employee'}</dd></div>
        </dl>
        <p>Subscription details: Not configured</p>
        {token && !editing && <button className="secondary-button" onClick={() => { setName(employee.name); setEmail(employee.email ?? ''); setDesignation(employee.designation); setEditing(true); setSaved(false) }}>Edit profile</button>}
        {editing && <form onSubmit={submit}>
          <label>Name<input value={name} onChange={(event) => setName(event.target.value)} required /></label>
          <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label>Designation<input value={designation} onChange={(event) => setDesignation(event.target.value)} required /></label>
          <button className="open-button submit-button">Save profile</button> <button type="button" className="secondary-button" onClick={() => setEditing(false)}>Cancel</button>
        </form>}
        {error && <p className="form-error" role="alert">{error}</p>}
        {saved && <p className="success-message" role="status">Profile saved.</p>}
      </section>
    </div>
  </>
}
