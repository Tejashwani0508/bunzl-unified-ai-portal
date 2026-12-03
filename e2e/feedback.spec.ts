import { expect, test } from '@playwright/test'

for (const employee of [
  { id: 'EMP001', name: 'Tejashwani Paidi' },
  { id: 'EMP002', name: 'Ashok' },
  { id: 'EMP003', name: 'Anupama' },
  { id: 'EMP004', name: 'Syed' },
  { id: 'EMP005', name: 'Sanjay' },
]) {
  test(`${employee.name} can submit browser-only feedback`, async ({ page }) => {
    const apiRequests: string[] = []
    page.on('request', (request) => { if (new URL(request.url()).pathname.startsWith('/api/') || new URL(request.url()).port === '3001') apiRequests.push(request.url()) })
    await page.goto('/login')
    await page.getByLabel('Demo profile').selectOption(employee.id)
    await page.getByRole('button', { name: 'Login' }).click()
    await page.getByRole('link', { name: 'Usage' }).click()
    const button = page.getByRole('button', { name: 'Open feedback' })
    await expect(button).toBeVisible()
    await button.click()
    const dialog = page.getByRole('dialog', { name: 'Submit Feedback' })
    await expect(dialog.getByRole('textbox', { name: 'Name', exact: true })).toHaveValue(employee.name)
    await expect(dialog.getByRole('textbox', { name: 'Email', exact: true })).toHaveValue('')
    await expect(dialog.getByRole('button', { name: 'Submit Feedback' })).toBeDisabled()
    await dialog.getByRole('textbox', { name: 'Email', exact: true }).fill('invalid')
    await dialog.getByRole('radio', { name: 'Bug', exact: true }).check()
    await dialog.getByLabel('Description').fill('   ')
    await expect(dialog.getByRole('button', { name: 'Submit Feedback' })).toBeDisabled()
    await dialog.getByLabel('Description').fill('A demo suggestion')
    await expect(dialog.getByRole('button', { name: 'Submit Feedback' })).toBeDisabled()
    await dialog.getByRole('textbox', { name: 'Email', exact: true }).fill('demo@example.test')
    await dialog.getByRole('textbox', { name: 'Name', exact: true }).fill('   ')
    await expect(dialog.getByRole('button', { name: 'Submit Feedback' })).toBeDisabled()
    await dialog.getByRole('textbox', { name: 'Name', exact: true }).fill(employee.name)
    await dialog.getByRole('radio', { name: 'Feature Request' }).check()
    await expect(dialog.getByRole('radio', { name: 'Bug', exact: true })).not.toBeChecked()
    await dialog.getByRole('button', { name: 'Submit Feedback' }).click()
    await expect(dialog.getByRole('status')).toContainText('saved in this browser only')
    await expect(dialog.getByRole('textbox', { name: 'Name', exact: true })).toHaveValue('')
    await expect(dialog.getByRole('textbox', { name: 'Email', exact: true })).toHaveValue('')
    await expect(dialog.getByLabel('Description')).toHaveValue('')
    await expect(dialog.getByRole('radio', { name: 'Feature Request' })).not.toBeChecked()
    await expect(dialog.getByRole('button', { name: 'Submit Feedback' })).toBeDisabled()
    const records = await page.evaluate((id) => JSON.parse(localStorage.getItem(`bunzl-demo-feedback-v1:${id}`) ?? 'null'), employee.id)
    expect(records).toHaveLength(1)
    expect(records[0]).toMatchObject({ employeeName: employee.name, employeeEmail: 'demo@example.test', category: 'feature', description: 'A demo suggestion', status: 'saved-locally' })
    expect(records[0].id).toBeTruthy()
    expect(Number.isNaN(Date.parse(records[0].submittedAt))).toBe(false)
    await dialog.getByRole('button', { name: 'Close feedback' }).click()
    await expect(dialog).toHaveCount(0)
    await expect(button).toBeFocused()
    for (const section of ['Home', 'Settings', 'My Profile', ...(employee.id === 'EMP004' || employee.id === 'EMP005' ? ['Employee Management'] : [])]) {
      await page.getByRole('link', { name: section, exact: true }).click()
      await expect(button).toBeVisible()
    }
    await page.reload()
    expect(await page.evaluate((id) => JSON.parse(localStorage.getItem(`bunzl-demo-feedback-v1:${id}`) ?? 'null'), employee.id)).toEqual(records)
    expect(apiRequests).toEqual([])
  })
}

test('feedback modal handles keyboard, backdrop and scrolling on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 560 })
  await page.goto('/login')
  await page.getByLabel('Demo profile').selectOption('EMP001')
  await page.getByRole('button', { name: 'Login' }).click()
  const launcher = page.getByRole('button', { name: 'Open feedback' })
  const initialPosition = await launcher.boundingBox()
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  const scrolledPosition = await launcher.boundingBox()
  expect(scrolledPosition?.y).toBe(initialPosition?.y)
  await launcher.click()
  const dialog = page.getByRole('dialog', { name: 'Submit Feedback' })
  await expect(dialog).toBeVisible()
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe('hidden')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  expect(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)
  await dialog.getByRole('button', { name: 'Close feedback' }).focus()
  await page.keyboard.press('Shift+Tab')
  await expect(dialog.getByRole('textbox', { name: 'Description' })).toBeFocused()
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press('Tab')
    expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true)
  }
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(launcher).toBeFocused()
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).not.toBe('hidden')
  await launcher.click()
  await page.mouse.click(2, 2)
  await expect(dialog).toHaveCount(0)
  await expect(launcher).toBeFocused()
})

test('feedback prefills the current profile email', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Demo profile').selectOption('EMP001')
  await page.getByRole('button', { name: 'Login' }).click()
  await page.getByRole('link', { name: 'My Profile' }).click()
  await page.getByRole('button', { name: 'Edit profile' }).click()
  await page.getByLabel('Email', { exact: true }).fill('configured@example.test')
  await page.getByRole('button', { name: 'Save profile' }).click()
  await page.getByRole('button', { name: 'Open feedback' }).click()
  const dialog = page.getByRole('dialog', { name: 'Submit Feedback' })
  await expect(dialog.getByRole('textbox', { name: 'Email' })).toHaveValue('configured@example.test')
  await dialog.getByRole('radio', { name: 'Bug' }).check()
  await dialog.getByRole('textbox', { name: 'Description' }).fill('Issue')
  await expect(dialog.getByRole('button', { name: 'Submit Feedback' })).toBeEnabled()
})

test('session summary waits until the feedback dialog closes', async ({ page, context }) => {
  await page.goto('/login')
  await page.getByLabel('Demo profile').selectOption('EMP001')
  await page.getByRole('button', { name: 'Login' }).click()
  const opened = context.waitForEvent('page')
  await page.getByRole('button', { name: 'Open Spark' }).click()
  const workspace = await opened
  await expect(workspace.getByRole('button', { name: 'Exit session' })).toBeEnabled()
  await page.getByRole('button', { name: 'Open feedback' }).click()
  await workspace.getByRole('button', { name: 'Exit session' }).click()
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(page.getByRole('dialog', { name: 'Submit Feedback' })).toBeVisible()
  await expect(page.getByRole('dialog', { name: /Session completed/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Close feedback' }).click()
  await expect(page.getByRole('dialog', { name: /Session completed/ })).toBeVisible()
})

test('storage errors are shown without claiming feedback was submitted', async ({ page }) => {
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith('bunzl-demo-feedback-v1:')) throw new DOMException('Storage blocked', 'SecurityError')
      return original.call(this, key, value)
    }
  })
  await page.goto('/login')
  await page.getByLabel('Demo profile').selectOption('EMP001')
  await page.getByRole('button', { name: 'Login' }).click()
  await page.getByRole('button', { name: 'Open feedback' }).click()
  const dialog = page.getByRole('dialog', { name: 'Submit Feedback' })
  await dialog.getByRole('textbox', { name: 'Email', exact: true }).fill('demo@example.test')
  await dialog.getByRole('radio', { name: 'General Feedback' }).check()
  await dialog.getByLabel('Description').fill('A suggestion')
  await dialog.getByRole('button', { name: 'Submit Feedback' }).click()
  await expect(dialog.getByRole('alert')).toContainText('Storage blocked')
  await expect(dialog.getByRole('status')).toHaveCount(0)
  await expect(dialog.getByLabel('Description')).toHaveValue('A suggestion')
})

test('submission shows a loading state while the local save is pending', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Demo profile').selectOption('EMP001')
  await page.getByRole('button', { name: 'Login' }).click()
  await page.getByRole('button', { name: 'Open feedback' }).click()
  const dialog = page.getByRole('dialog', { name: 'Submit Feedback' })
  await dialog.getByRole('textbox', { name: 'Email' }).fill('demo@example.test')
  await dialog.getByRole('radio', { name: 'Bug' }).check()
  await dialog.getByRole('textbox', { name: 'Description' }).fill('Issue')
  await page.evaluate(() => {
    const original = window.setTimeout.bind(window)
    window.setTimeout = ((handler: TimerHandler, delay?: number, ...args: unknown[]) => original(handler, delay === 0 ? 250 : delay, ...args)) as typeof window.setTimeout
  })
  await dialog.getByRole('button', { name: 'Submit Feedback' }).click()
  await expect(dialog.getByRole('button', { name: 'Saving...' })).toBeDisabled()
  await expect(dialog.getByRole('button', { name: 'Close feedback' })).toBeDisabled()
  await expect(dialog.getByRole('status')).toContainText('saved in this browser only')
})
