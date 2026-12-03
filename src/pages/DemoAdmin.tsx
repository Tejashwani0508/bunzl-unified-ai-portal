import { useState } from 'react'
import type { FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { demoApi } from '../services/demo'
import { addManagedEmployee, decideTokenRequest, listManagedEmployees, listTokenRequests, updateManagedEmployee } from '../services/demoManagement'
import type { ManagedEmployee } from '../services/demoManagement'
import { errorMessage } from '../services/api'
import type { Module } from '../services/api'

function EmployeeEditor({ employee, modules, onSave }: { employee: ManagedEmployee; modules: Module[]; onSave: (value: ManagedEmployee, expected: ManagedEmployee) => void }) {
  const [value, setValue] = useState(employee)
  const [original] = useState(employee)
  function submit(event: FormEvent) { event.preventDefault(); onSave(value, original) }
  return <form className="workspace-card dashboard-section" onSubmit={submit}>
    <h2>Manage {employee.name}</h2>
    <div className="filters admin-quota-form">
      <label>Name<input value={value.name} onChange={(event) => setValue({ ...value, name: event.target.value })} required /></label>
      <label>Email<input type="email" value={value.email ?? ''} onChange={(event) => setValue({ ...value, email: event.target.value || null })} /></label>
      <label>Designation<input value={value.designation} onChange={(event) => setValue({ ...value, designation: event.target.value })} required /></label>
      <label>Role<select value={value.role} onChange={(event) => setValue({ ...value, role: event.target.value === 'admin' ? 'admin' : 'employee' })}><option value="employee">Employee</option><option value="admin">Administrator</option></select></label>
      <label>Monthly token quota<input type="number" min="0" step="1" value={value.monthlyLimit} onChange={(event) => setValue({ ...value, monthlyLimit: event.target.valueAsNumber })} required /></label>
    </div>
    <fieldset><legend>Assigned applications</legend><div className="permission-list">{modules.map((module) => <label key={module.moduleName}><input type="checkbox" checked={value.applications.includes(module.moduleName)} onChange={(event) => setValue({ ...value, applications: event.target.checked ? [...value.applications, module.moduleName] : value.applications.filter((name) => name !== module.moduleName) })} /> {module.displayName}</label>)}</div></fieldset>
    <button className="open-button submit-button">Save employee</button>
  </form>
}

export default function DemoAdmin({ token, onChanged }: { token: string; onChanged: () => void }) {
  const [selected, setSelected] = useState('')
  const [editVersion, setEditVersion] = useState(0)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [designation, setDesignation] = useState('Employee')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  const data = useQuery({ queryKey: ['demo-admin', token, revision], queryFn: async () => ({ employees: listManagedEmployees(token), requests: listTokenRequests(token), modules: await demoApi.adminModules(token), usage: await demoApi.adminUsage(token) }) })
  function action(work: () => void, success: string) {
    try { work(); setError(''); setMessage(success); setRevision((value) => value + 1); onChanged() }
    catch (failure) { setMessage(''); setError(errorMessage(failure)) }
  }
  const selectedEmployee = data.data?.employees.find((employee) => employee.id === selected)
  return <>
    <section className="welcome"><span className="eyebrow">ADMINISTRATION</span><h1>Employee Management</h1><p>Manage demo employees, application assignments, quotas and requests.</p></section>
    <div className="admin-preview-notice" role="note">Browser-only demo. Roles and data are editable in the browser and do not provide real security.</div>
    {error && <p className="form-error" role="alert">{error}</p>}
    {message && <p className="success-message" role="status">{message}</p>}
    {data.isPending ? <p>Loading employee management...</p> : data.isError ? <div role="alert">{errorMessage(data.error)} <button onClick={() => data.refetch()}>Retry</button></div> : <>
      <section className="workspace-card dashboard-section"><h2>Add employee</h2>
        <form className="filters admin-quota-form" onSubmit={(event) => { event.preventDefault(); action(() => { addManagedEmployee(token, name, email, designation); setName(''); setEmail(''); setDesignation('Employee') }, 'Employee added.') }}>
          <label>Name<input value={name} onChange={(event) => setName(event.target.value)} required /></label>
          <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label>Designation<input value={designation} onChange={(event) => setDesignation(event.target.value)} required /></label>
          <button className="open-button">Add employee</button>
        </form>
      </section>
      <section className="dashboard-section"><div className="section-heading"><div><h2>Employees</h2><p>Select an employee to manage details and access.</p></div></div>
        <div className="table-card"><table><thead><tr><th>Employee</th><th>Role</th><th>Monthly quota</th><th>Manage</th></tr></thead><tbody>{data.data.employees.map((employee) => <tr key={employee.id}><td>{employee.name} ({employee.id})</td><td>{employee.role === 'admin' ? 'Administrator' : 'Employee'}</td><td>{employee.monthlyLimit.toLocaleString()}</td><td><button className="secondary-button" onClick={() => { setSelected(employee.id); setEditVersion((value) => value + 1) }}>Manage {employee.name}</button></td></tr>)}</tbody></table></div>
      </section>
      {selectedEmployee && <EmployeeEditor key={`${selectedEmployee.id}:${revision}:${editVersion}`} employee={selectedEmployee} modules={data.data.modules} onSave={(value, expected) => action(() => updateManagedEmployee(token, value, expected), 'Employee saved.')} />}
      <section className="dashboard-section"><div className="section-heading"><div><h2>Additional token requests</h2><p>Approved requests increase the recurring monthly quota.</p></div></div>
        {data.data.requests.length === 0 ? <div className="empty-panel">No requests yet.</div> : <div className="table-card"><table><thead><tr><th>Employee</th><th>Tokens</th><th>Status</th><th>Decision</th></tr></thead><tbody>{data.data.requests.map((request) => <tr key={request.id}><td>{data.data.employees.find((employee) => employee.id === request.employeeId)?.name}</td><td>{request.amount.toLocaleString()}</td><td>{request.status}</td><td>{request.status === 'pending' && <><button className="secondary-button" onClick={() => action(() => decideTokenRequest(token, request.id, 'approved'), 'Request approved.')}>Approve</button> <button className="secondary-button" onClick={() => action(() => decideTokenRequest(token, request.id, 'rejected'), 'Request rejected.')}>Reject</button></>}</td></tr>)}</tbody></table></div>}
      </section>
      <section className="dashboard-section"><div className="section-heading"><div><h2>Employee usage</h2><p>Current month; earlier shared demo usage is unassigned.</p></div></div>
        <div className="table-card"><table><thead><tr><th>Employee</th><th>Consumed</th><th>Remaining</th><th>Application usage</th></tr></thead><tbody>{data.data.usage.map((row) => <tr key={row.employee.id}><td>{row.employee.name}</td><td>{row.quota.used.toLocaleString()}</td><td>{row.quota.remaining.toLocaleString()}</td><td>{row.breakdown.map((item) => `${data.data.modules.find((module) => module.moduleName === item.moduleName)?.displayName ?? item.moduleName}: ${item.totalTokens.toLocaleString()}`).join(' · ')}</td></tr>)}</tbody></table></div>
      </section>
    </>}
  </>
}
