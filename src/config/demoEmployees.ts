export interface DemoEmployee {
  id: string
  name: string
  email: string | null
  designation: string
  role: string
}

export const demoEmployees: DemoEmployee[] = [
  { id: 'EMP001', name: 'Tejashwani Paidi', email: null, designation: 'Employee', role: 'employee' },
  { id: 'EMP002', name: 'Ashok', email: null, designation: 'Employee', role: 'employee' },
  { id: 'EMP003', name: 'Anupama', email: null, designation: 'Employee', role: 'employee' },
]

export const DEMO_EMPLOYEE_SESSION_KEY = 'bunzl-demo-session'

export function findDemoEmployee(id: string) {
  return demoEmployees.find((employee) => employee.id === id)
}
