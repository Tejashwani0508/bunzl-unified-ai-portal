import type { DemoEmployee } from '../config/demoEmployees'

export default function MyProfile({ employee }: { employee: DemoEmployee }) {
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
          <div><dt>Role</dt><dd>{employee.role}</dd></div>
        </dl>
      </section>
    </div>
  </>
}
