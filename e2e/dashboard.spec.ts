import { expect, test } from '@playwright/test'

for (const employee of ['EMP004', 'EMP005']) {
  test(`${employee} can access employee management`, async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel('Demo profile').selectOption(employee)
    await page.getByRole('button', { name: 'Login' }).click()
    await page.getByRole('link', { name: 'Employee Management' }).click()
    await expect(page.getByRole('heading', { name: 'Employee Management' })).toBeVisible()
    for (const name of ['Tejashwani Paidi', 'Ashok', 'Anupama', 'Syed', 'Sanjay']) await expect(page.getByRole('button', { name: `Manage ${name}` })).toBeVisible()
    await expect(page.getByRole('note')).toContainText('do not provide real security')
  })
}

for (const employee of ['EMP001', 'EMP002', 'EMP003']) {
  test(`${employee} cannot navigate to employee management`, async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel('Demo profile').selectOption(employee)
    await page.getByRole('button', { name: 'Login' }).click()
    await expect(page.getByRole('heading', { name: 'Welcome to Bunzl AI Hub' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Employee Management' })).toHaveCount(0)
    for (const route of ['/admin/settings', '/admin/users', '/admin/reports']) {
      await page.goto(route)
      await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible()
    }
  })
}

test('employee management fits mobile navigation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/login')
  await page.getByLabel('Demo profile').selectOption('EMP004')
  await page.getByRole('button', { name: 'Login' }).click()
  await page.getByRole('button', { name: 'Toggle navigation' }).click()
  await page.getByRole('link', { name: 'Employee Management' }).click()
  await expect(page.getByRole('heading', { name: 'Employee Management' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('administrators manage employees, assignments, quotas and token requests', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Demo profile').selectOption('EMP002')
  await page.getByRole('button', { name: 'Login' }).click()
  await page.getByRole('link', { name: 'Usage' }).click()
  await page.getByLabel('Additional tokens').fill('5000')
  await page.getByRole('button', { name: 'Submit request' }).click()
  await expect(page.getByRole('status')).toHaveText('Request submitted.')
  await page.getByRole('button', { name: 'Logout' }).click()
  await page.getByLabel('Demo profile').selectOption('EMP004')
  await page.getByRole('button', { name: 'Login' }).click()
  await page.getByRole('link', { name: 'Employee Management' }).click()
  const request = page.getByRole('row').filter({ hasText: 'Ashok' }).filter({ hasText: '5,000' })
  await request.getByRole('button', { name: 'Approve' }).click()
  await expect(page.getByRole('status')).toHaveText('Request approved.')
  await page.getByRole('button', { name: 'Manage Ashok' }).click()
  const editor = page.locator('form').filter({ has: page.getByRole('heading', { name: 'Manage Ashok' }) })
  await expect(editor.getByLabel('Monthly token quota')).toHaveValue('1005000')
  await editor.getByLabel('Spark', { exact: true }).uncheck()
  await editor.getByRole('button', { name: 'Save employee' }).click()
  await expect(page.getByRole('status')).toHaveText('Employee saved.')
  await page.getByRole('button', { name: 'Manage Anupama' }).click()
  const promotion = page.locator('form').filter({ has: page.getByRole('heading', { name: 'Manage Anupama' }) })
  await promotion.getByRole('combobox', { name: 'Role' }).selectOption('admin')
  await promotion.getByRole('button', { name: 'Save employee' }).click()
  await expect(page.getByRole('status')).toHaveText('Employee saved.')
  const add = page.locator('form').filter({ has: page.getByRole('button', { name: 'Add employee' }) })
  await add.getByLabel('Name').fill('Demo Newcomer')
  await add.getByRole('button', { name: 'Add employee' }).click()
  await expect(page.getByRole('button', { name: 'Manage Demo Newcomer' })).toBeVisible()
  await page.getByRole('button', { name: 'Logout' }).click()
  await page.getByLabel('Demo profile').selectOption('EMP002')
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page.locator('.header-quota')).toHaveText('1,005,000 tokens left')
  await expect(page.getByRole('button', { name: 'Open Spark' })).toHaveCount(0)
  await page.getByRole('link', { name: 'Usage' }).click()
  await expect(page.getByRole('row').filter({ hasText: '5,000' })).toContainText('approved')
  await page.getByRole('link', { name: 'My Profile' }).click()
  await page.getByRole('button', { name: 'Edit profile' }).click()
  await page.getByLabel('Name', { exact: true }).fill('Ashok Updated')
  await page.getByRole('button', { name: 'Save profile' }).click()
  await expect(page.getByRole('banner')).toContainText('Ashok Updated')
  await page.reload()
  await expect(page.getByRole('banner')).toContainText('Ashok Updated')
  await page.getByRole('button', { name: 'Logout' }).click()
  await page.getByLabel('Demo profile').selectOption('EMP003')
  await page.getByRole('button', { name: 'Login' }).click()
  await page.getByRole('link', { name: 'Employee Management' }).click()
  await expect(page.getByRole('heading', { name: 'Employee Management' })).toBeVisible()
  await page.getByRole('button', { name: 'Logout' }).click()
  await page.getByLabel('Demo profile').selectOption('EMP006')
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page.getByRole('banner')).toContainText('Demo Newcomer')
})

test('home shows applications while usage retains quota information', async ({ page }) => {
  await page.goto('/home')
  await expect(page).toHaveURL(/\/login$/)
  await page.getByLabel('Demo profile').selectOption('EMP001')
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page.getByRole('heading', { name: 'Welcome to Bunzl AI Hub' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'You can select your AI Application', exact: true })).toBeVisible()
  for (const name of ['Spark', 'AskNexa', 'MatchPoint', 'Scout', 'Pulse', 'Nova AI', 'Atlas']) await expect(page.getByRole('button', { name: `Open ${name}` })).toBeVisible()
  for (const name of ['Pulse', 'Nova AI', 'Atlas']) {
    const card = page.locator('.app-card').filter({ has: page.getByRole('heading', { name, exact: true }) })
    await expect(card).toContainText('Application description to be configured')
    await expect(card).toContainText('0 tokens used')
  }
  await expect(page.locator('main .metrics-grid')).toHaveCount(0)
  await page.getByRole('link', { name: 'Usage' }).click()
  for (const label of ['Monthly allocation', 'Tokens consumed', 'Remaining quota']) await expect(page.locator('.metric-card').filter({ hasText: label })).toBeVisible()
  await expect(page.getByText('1,000,000', { exact: true })).toHaveCount(2)
  for (const name of ['Spark', 'AskNexa', 'MatchPoint', 'Scout', 'Pulse', 'Nova AI', 'Atlas']) {
    const row = page.getByRole('row').filter({ has: page.getByRole('cell', { name, exact: true }) })
    await expect(row).toBeVisible()
    if (['Pulse', 'Nova AI', 'Atlas'].includes(name)) await expect(row.getByRole('cell').last()).toHaveText('0')
  }
})

for (const { width, columns } of [{ width: 1440, columns: 4 }, { width: 1024, columns: 2 }, { width: 600, columns: 1 }, { width: 390, columns: 1 }]) {
  test(`home cards form ${columns} equal-height columns at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/login')
    await page.getByLabel('Demo profile').selectOption('EMP001')
    await page.getByRole('button', { name: 'Login' }).click()
    const cards = page.locator('.apps-grid .app-card')
    await expect(cards).toHaveCount(7)
    const boxes = await cards.evaluateAll((elements) => elements.map((element) => {
      const { x, y, width: cardWidth, height } = element.getBoundingClientRect()
      return { x, y, width: cardWidth, height }
    }))
    expect(new Set(boxes.map((box) => Math.round(box.y))).size).toBe(Math.ceil(7 / columns))
    expect(new Set(boxes.map((box) => Math.round(box.x))).size).toBe(columns)
    expect(Math.max(...boxes.map((box) => box.height)) - Math.min(...boxes.map((box) => box.height))).toBeLessThan(1)
    expect(Math.max(...boxes.map((box) => box.width)) - Math.min(...boxes.map((box) => box.width))).toBeLessThan(1)
    const buttonOffsets = await cards.evaluateAll((elements) => elements.map((element) => {
      const card = element.getBoundingClientRect()
      const button = element.querySelector('button')
      if (!button) throw new Error('Application button is missing.')
      return card.bottom - button.getBoundingClientRect().bottom
    }))
    expect(Math.max(...buttonOffsets) - Math.min(...buttonOffsets)).toBeLessThan(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  })
}

test('existing application buttons open workspaces and requests consume tokens', async ({ page, context }) => {
  await page.goto('/login')
  await page.getByLabel('Demo profile').selectOption('EMP001')
  await page.getByRole('button', { name: 'Login' }).click()
  for (const [label, module] of [['Spark', 'spark'], ['AskNexa', 'asknexa'], ['MatchPoint', 'matchpoint'], ['Scout', 'scout']]) {
    const opened = context.waitForEvent('page')
    await page.getByRole('button', { name: `Open ${label}` }).click()
    const workspace = await opened
    await expect(workspace).toHaveURL(new RegExp(`/demo/${module}\\?`))
    await expect(workspace.getByRole('heading', { name: module, exact: true })).toBeVisible()
    await workspace.getByLabel('Your request').fill('Test request')
    await workspace.getByRole('button', { name: 'Submit request' }).click()
    await expect(workspace.getByText(`Simulated ${module} response. No AI provider was contacted.`)).toBeVisible()
    await workspace.close()
  }
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await page.getByRole('link', { name: 'Usage' }).click()
  await expect(page.locator('.metric-card').filter({ hasText: 'Tokens consumed' })).toContainText('10,000')
  await expect(page.locator('.metric-card').filter({ hasText: 'Remaining quota' })).toContainText('990,000')
  for (const [label, total] of [['Spark', '2,500'], ['AskNexa', '2,500'], ['MatchPoint', '2,500'], ['Scout', '2,500']]) {
    await expect(page.getByRole('row').filter({ hasText: label }).filter({ hasText: total }).first()).toBeVisible()
  }
})

test('new applications report unconfigured integrations without opening a tab or changing usage', async ({ page, context }) => {
  await page.goto('/login')
  await page.getByLabel('Demo profile').selectOption('EMP001')
  await page.getByRole('button', { name: 'Login' }).click()
  const before = await page.evaluate(() => ({
    session: localStorage.getItem('bunzl-demo-session'),
    legacy: localStorage.getItem('bunzl-demo-v1'),
    service: localStorage.getItem('bunzl-demo-local-service-v1'),
  }))
  for (const name of ['Pulse', 'Nova AI', 'Atlas']) {
    await page.getByRole('button', { name: `Open ${name}` }).click()
    await expect(page.getByRole('alert')).toHaveText('Application integration is not configured yet.')
    expect(context.pages()).toHaveLength(1)
  }
  expect(await page.evaluate(() => ({
    session: localStorage.getItem('bunzl-demo-session'),
    legacy: localStorage.getItem('bunzl-demo-v1'),
    service: localStorage.getItem('bunzl-demo-local-service-v1'),
  }))).toEqual(before)
})

test('configured integrations validate URLs and open safely', async ({ page, context }) => {
  test.skip(process.env.TEST_CONFIGURED_INTEGRATIONS !== '1', 'Run with the test integration environment described in the README.')
  await context.route('https://example.test/**', (route) => route.fulfill({ contentType: 'text/html', body: '<title>Test application</title>' }))
  await page.goto('/login')
  await page.getByLabel('Demo profile').selectOption('EMP001')
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page.locator('.app-card').filter({ has: page.getByRole('heading', { name: 'Pulse', exact: true }) })).toContainText('Configured test description')
  const opened = page.waitForEvent('popup')
  await page.getByRole('button', { name: 'Open Pulse' }).click()
  const popup = await opened
  await expect(popup).toHaveURL('https://example.test/pulse')
  expect(await popup.evaluate(() => window.opener)).toBeNull()
  await popup.close()
  await page.getByRole('button', { name: 'Open Nova AI' }).click()
  await expect(page.getByRole('alert')).toHaveText('The configured application URL is invalid.')
  expect(context.pages()).toHaveLength(1)
  await page.evaluate(() => { window.open = () => null })
  await page.getByRole('button', { name: 'Open Pulse' }).click()
  await expect(page.getByRole('link', { name: 'Open application' })).toHaveAttribute('href', 'https://example.test/pulse')
})

test('a demo request is metered locally and summarized on return', async ({ page, context }) => {
  const apiRequests: string[] = []
  context.on('request', (request) => { if (new URL(request.url()).pathname.startsWith('/api/') || new URL(request.url()).port === '3001') apiRequests.push(request.url()) })
  await page.goto('/login')
  const legacy = JSON.stringify({ usage: { spark: 110000, asknexa: 80000, matchpoint: 40000, scout: 25000 }, history: [], preferences: { emailUpdates: true, quotaAlerts: true } })
  await page.evaluate((value) => localStorage.setItem('bunzl-demo-v1', value), legacy)
  await page.getByLabel('Demo profile').selectOption('EMP001')
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page.getByRole('button', { name: 'Open Spark' })).toBeVisible()
  const opened = context.waitForEvent('page')
  await page.getByRole('button', { name: 'Open Spark' }).click()
  const modulePage = await opened
  await modulePage.getByLabel('Your request').fill('Test request')
  await modulePage.getByRole('button', { name: 'Submit request' }).click()
  await expect(modulePage.getByText('Simulated spark response. No AI provider was contacted.')).toBeVisible()
  await modulePage.getByRole('button', { name: 'Exit session' }).click()
  await expect(modulePage.getByRole('heading', { name: 'Session ended' })).toBeVisible()
  await page.bringToFront()
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText('2,500', { exact: true })).toBeVisible()
  await expect(dialog.getByText('997,500', { exact: true })).toBeVisible()
  await dialog.getByRole('button', { name: 'View Usage' }).click()
  await expect(page.getByRole('heading', { name: 'Usage', exact: true })).toBeVisible()
  await expect(page.locator('.metric-card').filter({ hasText: 'Tokens consumed' })).toContainText('2,500')
  await page.reload()
  await expect(page.locator('.header-quota')).toHaveText('997,500 tokens left')
  expect(await page.evaluate(() => localStorage.getItem('bunzl-demo-v1'))).toBe(legacy)
  expect(apiRequests).toEqual([])
})

test('mobile navigation is accessible without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/login')
  await page.getByLabel('Demo profile').selectOption('EMP004')
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page.getByRole('heading', { name: 'Welcome to Bunzl AI Hub' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.getByRole('button', { name: 'Toggle navigation' }).click()
  await expect(page.getByRole('link', { name: 'Settings' })).toBeVisible()
  await page.getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Toggle navigation' }).click()
  await page.getByRole('link', { name: 'My Profile' }).click()
  await expect(page.getByRole('heading', { name: 'My Profile' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('sidebar order, collapse, profile and settings navigation work on desktop and tablet', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 })
  await page.goto('/login')
  await page.getByLabel('Demo profile').selectOption('EMP004')
  await page.getByRole('button', { name: 'Login' }).click()
  const nav = page.getByRole('navigation', { name: 'Main navigation' })
  await expect(nav.getByRole('link')).toHaveText(['Home', 'Usage', 'Settings', 'My Profile', 'Employee Management'])
  await page.getByRole('button', { name: 'Collapse sidebar' }).click()
  await expect(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible()
  await nav.getByRole('link', { name: 'My Profile' }).click()
  await expect(page.getByRole('heading', { name: 'My Profile' })).toBeVisible()
  await expect(nav.getByRole('link', { name: 'My Profile' })).toHaveAttribute('aria-current', 'page')
  await page.getByRole('button', { name: 'Expand sidebar' }).click()
  await nav.getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible()
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('employee users cannot access admin editing pages', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Demo profile').selectOption('EMP001')
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page.getByRole('button', { name: 'Open Spark' })).toBeVisible()
  await page.evaluate(() => { history.pushState({}, '', '/admin/users'); window.dispatchEvent(new PopStateEvent('popstate')) })
  await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible()
})
