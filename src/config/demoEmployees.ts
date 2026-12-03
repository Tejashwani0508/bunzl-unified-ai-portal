export interface DemoEmployee {
  id: string
  name: string
  email: string | null
  designation: string
  role: 'employee' | 'admin'
}

export const demoEmployees: DemoEmployee[] = [
  { id: 'EMP001', name: 'Tejashwani Paidi', email: null, designation: 'Employee', role: 'employee' },
  { id: 'EMP002', name: 'Ashok', email: null, designation: 'Employee', role: 'employee' },
  { id: 'EMP003', name: 'Anupama', email: null, designation: 'Employee', role: 'employee' },
  { id: 'EMP004', name: 'Syed', email: null, designation: 'Employee', role: 'admin' },
  { id: 'EMP005', name: 'Sanjay', email: null, designation: 'Employee', role: 'admin' },
]

export const DEMO_EMPLOYEE_SESSION_KEY = 'bunzl-demo-session'
