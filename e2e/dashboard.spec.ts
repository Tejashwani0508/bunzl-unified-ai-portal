import { expect, test } from '@playwright/test'

test('home shows applications while usage retains quota information', async ({ page }) => {
  await page.goto('/home')
  await expect(page).toHaveURL(/\/login$/)
  await page.getByLabel('Demo profile').selectOption('EMP001')
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page.getByRole('heading', { name: 'Welcome to Bunzl Unified AI Portal' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'You can select your AI Application', exact: true })).toBeVisible()
  for (const name of ['Spark', 'AskNexa', 'MatchPoint', 'Scout']) await expect(page.getByRole('button', { name: `Open ${name}` })).toBeVisible()
  await expect(page.locator('main .metrics-grid')).toHaveCount(0)
  await page.getByRole('link', { name: 'Usage' }).click()
  for (const label of ['Monthly allocation', 'Tokens consumed', 'Remaining quota']) await expect(page.locator('.metric-card').filter({ hasText: label })).toBeVisible()
  await expect(page.getByText('755,000', { exact: true })).toBeVisible()
})

for (const { width, columns } of [{ width: 1440, columns: 4 }, { width: 1024, columns: 2 }, { width: 600, columns: 1 }, { width: 390, columns: 1 }]) {
  test(`home cards form ${columns} equal-height columns at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/login')
    await page.getByLabel('Demo profile').selectOption('EMP001')
    await page.getByRole('button', { name: 'Login' }).click()
    const cards = page.locator('.apps-grid .app-card')
    await expect(cards).toHaveCount(4)
    const boxes = await cards.evaluateAll((elements) => elements.map((element) => {
      const { x, y, width: cardWidth, height } = element.getBoundingClientRect()
      return { x, y, width: cardWidth, height }
    }))
    expect(new Set(boxes.map((box) => Math.round(box.y))).size).toBe(4 / columns)
    expect(new Set(boxes.map((box) => Math.round(box.x))).size).toBe(columns)
    expect(Math.max(...boxes.map((box) => box.height)) - Math.min(...boxes.map((box) => box.height))).toBeLessThan(1)
    expect(Math.max(...boxes.map((box) => box.width)) - Math.min(...boxes.map((box) => box.width))).toBeLessThan(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  })
}

test('all application buttons open workspaces and requests consume tokens', async ({ page, context }) => {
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
  await expect(page.locator('.metric-card').filter({ hasText: 'Tokens consumed' })).toContainText('255,000')
  await expect(page.locator('.metric-card').filter({ hasText: 'Remaining quota' })).toContainText('745,000')
  for (const [label, total] of [['Spark', '102,500'], ['AskNexa', '82,500'], ['MatchPoint', '42,500'], ['Scout', '27,500']]) {
    await expect(page.getByRole('row').filter({ hasText: label }).filter({ hasText: total }).first()).toBeVisible()
  }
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
  await expect(dialog.getByText('742,500', { exact: true })).toBeVisible()
  await dialog.getByRole('button', { name: 'View Usage' }).click()
  await expect(page.getByRole('heading', { name: 'Usage', exact: true })).toBeVisible()
  await expect(page.getByText('2,500', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.locator('.header-quota')).toHaveText('742,500 tokens left')
  expect(await page.evaluate(() => localStorage.getItem('bunzl-demo-v1'))).toBe(legacy)
  expect(apiRequests).toEqual([])
})

test('mobile navigation is accessible without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/login')
  await page.getByLabel('Demo profile').selectOption('EMP001')
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page.getByRole('heading', { name: 'Welcome to Bunzl Unified AI Portal' })).toBeVisible()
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

test('sidebar order, collapse, profile and help navigation work on desktop and tablet', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 })
  await page.goto('/login')
  await page.getByLabel('Demo profile').selectOption('EMP001')
  await page.getByRole('button', { name: 'Login' }).click()
  const nav = page.getByRole('navigation', { name: 'Main navigation' })
  await expect(nav.getByRole('link')).toHaveText(['Home', 'Usage', 'Settings', 'My Profile', 'Help & Support'])
  await page.getByRole('button', { name: 'Collapse sidebar' }).click()
  await expect(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible()
  await nav.getByRole('link', { name: 'My Profile' }).click()
  await expect(page.getByRole('heading', { name: 'My Profile' })).toBeVisible()
  await expect(nav.getByRole('link', { name: 'My Profile' })).toHaveAttribute('aria-current', 'page')
  await page.getByRole('button', { name: 'Expand sidebar' }).click()
  await nav.getByRole('link', { name: 'Help & Support' }).click()
  await expect(page.getByRole('heading', { name: 'Help & Support' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('employee users cannot open admin pages', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Demo profile').selectOption('EMP001')
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page.getByRole('button', { name: 'Open Spark' })).toBeVisible()
  await page.evaluate(() => { history.pushState({}, '', '/admin/users'); window.dispatchEvent(new PopStateEvent('popstate')) })
  await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible()
})
