import { DEMO_EMPLOYEE_SESSION_KEY, demoEmployees } from '../config/demoEmployees'
import type { DemoEmployee } from '../config/demoEmployees'
import { demoModules } from '../config/demoModules'

const key = 'bunzl-demo-management-v1'
const demoModuleNames = demoModules.map((module) => module.moduleName)

export interface ManagedEmployee extends DemoEmployee {
  applications: string[]
  monthlyLimit: number
}

export interface TokenRequest {
  id: string
  employeeId: string
  amount: number
  status: 'pending' | 'approved' | 'rejected'
  createdAt: string
}

interface Data {
  employees: ManagedEmployee[]
  requests: TokenRequest[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isEmployee(value: unknown): value is ManagedEmployee {
  return isRecord(value) && typeof value.id === 'string' && value.id.length > 0 &&
    typeof value.name === 'string' && value.name.trim().length > 0 &&
    (value.email === null || typeof value.email === 'string') &&
    typeof value.designation === 'string' && value.designation.trim().length > 0 &&
    (value.role === 'employee' || value.role === 'admin') &&
    Array.isArray(value.applications) && value.applications.every((item: unknown) => typeof item === 'string' && demoModuleNames.includes(item)) &&
    new Set(value.applications).size === value.applications.length &&
    Number.isSafeInteger(value.monthlyLimit) && Number(value.monthlyLimit) >= 0
}

function isRequest(value: unknown): value is TokenRequest {
  return isRecord(value) && typeof value.id === 'string' && typeof value.employeeId === 'string' &&
    Number.isSafeInteger(value.amount) && Number(value.amount) > 0 &&
    (value.status === 'pending' || value.status === 'approved' || value.status === 'rejected') &&
    typeof value.createdAt === 'string' && !Number.isNaN(Date.parse(value.createdAt))
}

function readData(): Data {
  const saved = localStorage.getItem(key)
  if (saved === null) return {
    employees: demoEmployees.map((employee) => ({ ...employee, applications: [...demoModuleNames], monthlyLimit: 1_000_000 })),
    requests: [],
  }
  let value: unknown
  try { value = JSON.parse(saved) } catch { throw new Error('Saved demo management data is invalid.') }
  if (!isRecord(value) || !Array.isArray(value.employees) || !value.employees.every(isEmployee) ||
      !Array.isArray(value.requests) || !value.requests.every(isRequest) ||
      new Set(value.employees.map((employee) => employee.id)).size !== value.employees.length ||
      !value.employees.some((employee) => employee.role === 'admin')) {
    throw new Error('Saved demo management data is invalid.')
  }
  const employees = value.employees
  if (new Set(value.requests.map((request) => request.id)).size !== value.requests.length ||
      value.requests.some((request) => !employees.some((employee) => employee.id === request.employeeId))) throw new Error('Saved demo management data is invalid.')
  return { employees, requests: value.requests }
}

function save(data: Data) {
  localStorage.setItem(key, JSON.stringify(data))
}

export function listDemoEmployees(): ManagedEmployee[] {
  return readData().employees
}

export function findManagedEmployee(id: string): ManagedEmployee | undefined {
  return readData().employees.find((employee) => employee.id === id)
}

function actor(data: Data, token: string): ManagedEmployee {
  const session = localStorage.getItem(DEMO_EMPLOYEE_SESSION_KEY)
  let value: unknown
  try { value = session === null ? null : JSON.parse(session) } catch { throw new Error('Your demo session is invalid. Sign in again.') }
  const user = isRecord(value) && typeof value.id === 'string' && value.id === token
    ? data.employees.find((employee) => employee.id === value.id) : undefined
  if (!user) throw new Error('Your demo session is invalid. Sign in again.')
  return user
}

function admin(data: Data, token: string) {
  if (actor(data, token).role !== 'admin') throw new Error('Administrator access is required.')
}

export function requireDemoUser(token: string): ManagedEmployee {
  return actor(readData(), token)
}

export function listManagedEmployees(token: string): ManagedEmployee[] {
  const data = readData()
  admin(data, token)
  return data.employees
}

export function updateManagedEmployee(token: string, employee: ManagedEmployee, expected: ManagedEmployee) {
  const data = readData()
  admin(data, token)
  const index = data.employees.findIndex((item) => item.id === employee.id)
  if (index < 0 || !isEmployee(employee)) throw new Error('Invalid employee details.')
  const current = data.employees[index]
  if (current.id !== expected.id || current.name !== expected.name || current.email !== expected.email ||
      current.designation !== expected.designation || current.role !== expected.role ||
      current.monthlyLimit !== expected.monthlyLimit ||
      current.applications.length !== expected.applications.length ||
      current.applications.some((item, position) => item !== expected.applications[position])) {
    throw new Error('Employee details changed. Reopen the employee before saving.')
  }
  if (data.employees[index].role === 'admin' && employee.role !== 'admin' && data.employees.filter((item) => item.role === 'admin').length === 1) throw new Error('At least one administrator is required.')
  data.employees[index] = employee
  save(data)
}

export function addManagedEmployee(token: string, name: string, email: string, designation: string) {
  const data = readData()
  admin(data, token)
  const id = `EMP${String(Math.max(0, ...data.employees.map((employee) => /^EMP\d+$/.test(employee.id) ? Number(employee.id.slice(3)) : 0)) + 1).padStart(3, '0')}`
  const employee: ManagedEmployee = { id, name: name.trim(), email: email.trim() || null, designation: designation.trim(), role: 'employee', applications: [...demoModuleNames], monthlyLimit: 1_000_000 }
  if (!isEmployee(employee)) throw new Error('Enter a name and designation.')
  data.employees.push(employee)
  save(data)
}

export function updateOwnProfile(token: string, name: string, email: string, designation: string) {
  const data = readData()
  const user = actor(data, token)
  const updated = { ...user, name: name.trim(), email: email.trim() || null, designation: designation.trim() }
  if (!isEmployee(updated)) throw new Error('Enter a name and designation.')
  data.employees[data.employees.indexOf(user)] = updated
  save(data)
  return updated
}

export function submitTokenRequest(token: string, amount: number) {
  const data = readData()
  const user = actor(data, token)
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error('Enter a positive whole number of tokens.')
  data.requests.push({ id: crypto.randomUUID(), employeeId: user.id, amount, status: 'pending', createdAt: new Date().toISOString() })
  save(data)
}

export function listTokenRequests(token: string): TokenRequest[] {
  const data = readData()
  const user = actor(data, token)
  return user.role === 'admin' ? data.requests : data.requests.filter((request) => request.employeeId === user.id)
}

export function decideTokenRequest(token: string, id: string, decision: 'approved' | 'rejected') {
  const data = readData()
  admin(data, token)
  if (decision !== 'approved' && decision !== 'rejected') throw new Error('Invalid request decision.')
  const request = data.requests.find((item) => item.id === id)
  if (!request || request.status !== 'pending') throw new Error('Request is no longer pending.')
  const employee = data.employees.find((item) => item.id === request.employeeId)
  if (!employee) throw new Error('Employee not found.')
  if (decision === 'approved') {
    if (!Number.isSafeInteger(employee.monthlyLimit + request.amount)) throw new Error('The approved quota would be too large.')
    employee.monthlyLimit += request.amount
  }
  request.status = decision
  save(data)
}
