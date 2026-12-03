import { expect, test } from '@playwright/test'

const sessionKey = 'bunzl-demo-session'
const usageKey = 'bunzl-demo-v1'
const usageData = JSON.stringify({ usage: { spark: 110000, asknexa: 80000, matchpoint: 40000, scout: 25000 }, history: [], preferences: { emailUpdates: true, quotaAlerts: true } })

for (const employee of [
  { id: 'EMP001', name: 'Tejashwani Paidi', role: 'employee' },
  { id: 'EMP002', name: 'Ashok', role: 'employee' },
  { id: 'EMP003', name: 'Anupama', role: 'employee' },
  { id: 'EMP004', name: 'Syed', role: 'admin' },
  { id: 'EMP005', name: 'Sanjay', role: 'admin' },
]) {
  test(`${employee.name} can log in, refresh, navigate, and log out`, async ({ page }) => {
    const apiRequests: string[] = []
    page.on('request', (request) => { if (new URL(request.url()).pathname.startsWith('/api/') || new URL(request.url()).port === '3001') apiRequests.push(request.url()) })
    await page.goto('/login')
    await page.evaluate(({ key, value }) => localStorage.setItem(key, value), { key: usageKey, value: usageData })
    await page.getByLabel('Demo profile').selectOption(employee.id)
    await page.getByRole('button', { name: 'Login' }).click()
    await expect(page.getByRole('banner').getByText(`${employee.name} · Employee`)).toBeVisible()
    await expect(page.getByRole('banner')).toContainText(`Demo session · ${employee.role === 'admin' ? 'Administrator' : 'Employee'}`)
    expect(JSON.parse((await page.evaluate((key) => localStorage.getItem(key), sessionKey)) ?? 'null')).toMatchObject({ id: employee.id, name: employee.name, designation: 'Employee' })
    await expect(page.locator('.header-quota')).toHaveText('1,000,000 tokens left')
    await page.getByRole('link', { name: 'Usage' }).click()
    await page.reload()
    await expect(page).toHaveURL(/\/usage$/)
    await expect(page.getByRole('banner').getByText(`${employee.name} · Employee`)).toBeVisible()
    await page.getByRole('link', { name: 'Settings' }).click()
    await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible()
    await expect(page.getByRole('banner').getByText(`${employee.name} · Employee`)).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Notification preferences' })).toBeVisible()
    await expect(page.getByRole('heading', { name: /employee (profile|information)/i })).toHaveCount(0)
    const savedSession = await page.evaluate((key) => localStorage.getItem(key), sessionKey)
    await page.getByRole('link', { name: 'My Profile' }).click()
    await expect(page).toHaveURL(/\/profile$/)
    await expect(page.getByRole('heading', { name: 'My Profile' })).toBeVisible()
    const profile = page.getByRole('region').filter({ has: page.getByRole('heading', { name: 'Employee Information' }) })
    await expect(profile.locator('dl div').filter({ has: page.getByText('Employee ID', { exact: true }) }).locator('dd')).toHaveText(employee.id)
    await expect(profile.locator('dl div').filter({ has: page.getByText('Full Name', { exact: true }) }).locator('dd')).toHaveText(employee.name)
    await expect(profile.locator('dl div').filter({ has: page.getByText('Email Address', { exact: true }) }).locator('dd')).toHaveText('Not configured')
    await expect(profile.locator('dl div').filter({ has: page.getByText('Designation', { exact: true }) }).locator('dd')).toHaveText('Employee')
    await expect(profile.locator('dl div').filter({ has: page.getByText('Role', { exact: true }) }).locator('dd')).toHaveText(employee.role === 'admin' ? 'Administrator' : 'Employee')
    await page.reload()
    await expect(page.getByRole('heading', { name: 'My Profile' })).toBeVisible()
    await expect(page.getByText(employee.name, { exact: true })).toBeVisible()
    expect(await page.evaluate((key) => localStorage.getItem(key), sessionKey)).toBe(savedSession)
    await page.getByRole('button', { name: 'Logout' }).click()
    await expect(page).toHaveURL(/\/login$/)
    expect(await page.evaluate((key) => localStorage.getItem(key), sessionKey)).toBeNull()
    expect(await page.evaluate((key) => localStorage.getItem(key), usageKey)).toBe(usageData)
    expect(apiRequests).toEqual([])
  })
}

test('requires a valid employee selection', async ({ page }) => {
  await page.goto('/login')
  await expect(page.getByLabel('Demo profile').locator('option')).toHaveText(['Select an employee', 'Tejashwani Paidi', 'Ashok', 'Anupama', 'Syed', 'Sanjay'])
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page.getByRole('alert')).toHaveText('Please select an employee to continue.')
  await expect(page).toHaveURL(/\/login$/)
})

test('reports storage failure instead of starting an unpersisted session', async ({ page }) => {
  await page.addInitScript((key) => {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function (name, value) {
      if (name === key) throw new DOMException('Storage blocked', 'SecurityError')
      return original.call(this, name, value)
    }
  }, sessionKey)
  await page.goto('/login')
  await page.getByLabel('Demo profile').selectOption('EMP001')
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page.getByRole('alert')).toContainText('Unable to save your demo session')
  await expect(page).toHaveURL(/\/login$/)
})

test('an invalid saved session is reported without touching usage data', async ({ page }) => {
  await page.goto('/login')
  await page.evaluate(({ session, usage }) => { localStorage.setItem(session, 'unknown'); localStorage.setItem(usage, 'existing usage data') }, { session: sessionKey, usage: usageKey })
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('saved demo session is invalid')
  expect(await page.evaluate((key) => localStorage.getItem(key), usageKey)).toBe('existing usage data')
})

test('employee selections show their own profile and initial balance', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Demo profile').selectOption('EMP001')
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page.getByRole('banner').getByText('Tejashwani Paidi · Employee')).toBeVisible()
  const balance = await page.locator('.header-quota').textContent()
  await page.getByRole('button', { name: 'Logout' }).click()
  await page.getByLabel('Demo profile').selectOption('EMP003')
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page.getByRole('banner').getByText('Anupama · Employee')).toBeVisible()
  await expect(page.locator('.header-quota')).toHaveText(balance ?? '')
  await page.getByRole('link', { name: 'My Profile' }).click()
  await expect(page.getByText('Anupama', { exact: true })).toBeVisible()
  await expect(page.getByText('EMP003', { exact: true })).toBeVisible()
  await expect(page.getByText('Tejashwani Paidi', { exact: true })).toHaveCount(0)
})

test('existing employee session remains unchanged when saving preferences', async ({ page }) => {
  const savedSession = JSON.stringify({ id: 'EMP002', name: 'Ashok', designation: 'Employee', role: 'employee' })
  await page.goto('/login')
  await page.evaluate(({ session, usage, saved, existing }) => {
    localStorage.setItem(session, saved)
    localStorage.setItem(usage, existing)
  }, { session: sessionKey, usage: usageKey, saved: savedSession, existing: usageData })
  await page.reload()
  await page.getByRole('link', { name: 'My Profile' }).click()
  await expect(page.getByText('Ashok', { exact: true })).toBeVisible()
  await expect(page.getByText('Not configured', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Settings' }).click()
  await page.getByLabel('Usage digest').uncheck()
  await page.getByRole('button', { name: 'Save Preferences' }).click()
  await expect(page.getByRole('status')).toHaveText('Preferences saved.')
  await page.reload()
  await expect(page.getByLabel('Usage digest')).not.toBeChecked()
  expect(await page.evaluate((key) => localStorage.getItem(key), sessionKey)).toBe(savedSession)
  expect(await page.evaluate((key) => localStorage.getItem(key), usageKey)).toBe(usageData)
})

test('logout preserves locally saved preferences', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Demo profile').selectOption('EMP001')
  await page.getByRole('button', { name: 'Login' }).click()
  await page.getByRole('link', { name: 'Settings' }).click()
  await page.getByLabel('Quota alerts').uncheck()
  await page.getByRole('button', { name: 'Save Preferences' }).click()
  await expect(page.getByRole('status')).toHaveText('Preferences saved.')
  await page.reload()
  await expect(page.getByLabel('Quota alerts')).not.toBeChecked()
  await expect(page.getByLabel('Usage digest')).toBeChecked()
  await page.getByRole('button', { name: 'Logout' }).click()
  await page.getByLabel('Demo profile').selectOption('EMP001')
  await page.getByRole('button', { name: 'Login' }).click()
  await page.getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByLabel('Quota alerts')).not.toBeChecked()
})

test('unassigned legacy usage is not modified or attributed to an employee', async ({ page }) => {
  await page.goto('/login')
  await page.evaluate((key) => localStorage.setItem(key, 'invalid data'), usageKey)
  await page.getByLabel('Demo profile').selectOption('EMP001')
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page.locator('.header-quota')).toHaveText('1,000,000 tokens left')
  expect(await page.evaluate((key) => localStorage.getItem(key), usageKey)).toBe('invalid data')
})

test('the longest employee name remains visible on a narrow mobile screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/login')
  await page.getByLabel('Demo profile').selectOption('EMP001')
  await page.getByRole('button', { name: 'Login' }).click()
  const name = page.getByRole('banner').getByText('Tejashwani Paidi · Employee')
  await expect(name).toBeVisible()
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await expect.poll(() => name.evaluate((element) => element.getBoundingClientRect().right <= window.innerWidth)).toBe(true)
})
