import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('first visit shows labelled examples and an explicit browse option', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('Try an example')).toBeVisible()
  await expect(page.locator('.record')).toHaveCount(0)
  await page.getByRole('button', { name: /Company number.*U77625/ }).click()
  await expect(page.locator('.record')).toHaveCount(1)
  await page.getByRole('button', { name: 'Clear search' }).click()
  await expect(page.getByText('Try an example')).toBeVisible()
  await page.getByRole('button', { name: 'Browse all 600 companies' }).click()
  await expect(page.locator('.record')).toHaveCount(20)
  await page.reload()
  await expect(page.locator('.record')).toHaveCount(20)
})
test('desktop focus, paging, keyboard, tips and CIN clipboard', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/')
  const box = page.getByRole('textbox')
  await expect(box).toBeFocused()
  await page.getByRole('button', { name: 'Browse all 600 companies' }).click()
  await expect(page.locator('.record')).toHaveCount(20)
  await page.getByText('Show 20 more').click()
  await expect(page.locator('.record')).toHaveCount(40)
  await box.fill('100 548')
  await box.press('Enter')
  await expect(page.locator('#count')).toBeFocused()
  await expect(page.locator('.cin mark')).toHaveText('100548')
  await page.getByRole('button', { name: /Copy CIN/ }).click()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('U77625KA1992PTC100548')
  await page.getByRole('button', { name: 'Search tips' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).not.toBeVisible()
  await page.getByRole('button', { name: 'Clear search' }).click()
  await expect(page.getByText('Try an example')).toBeVisible()
})

test('twins, counts, shared URL and hidden matches', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/?q=parvatiya+trading')
  await expect(page.locator('.record')).toHaveCount(5)
  const [state, status] = await page.getByRole('combobox').all()
  await state.selectOption({ label: 'Karnataka (2)' })
  await expect(page.locator('.record')).toHaveCount(2)
  await status.selectOption({ label: 'Active (1)' })
  await expect(page.locator('.record')).toContainText('1992')
  await page.getByRole('button', { name: /Share search/ }).click()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toEqual(page.url())
  await page.reload()
  await expect(page.locator('.record')).toHaveCount(1)
  await page.getByRole('textbox').fill('130414')
  await expect(page.getByText('Filters hide all matches')).toBeVisible()
  await page.getByRole('button', { name: 'Remove filters' }).click()
  await expect(page.locator('.record')).toContainText('1993')
})

test('former names and typo examples', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Everline Foods Pvt Ltd' }).click()
  await expect(page.locator('.former')).toHaveText('Formerly Everline Foods Pvt Ltd')
  await expect(page.locator('.former mark')).toHaveCount(4)
  await page.getByRole('button', { name: 'Clear search' }).click()
  await page.getByRole('button', { name: 'Sahyadrya Foods' }).click()
  await expect(page.locator('.record').first()).toContainText('Approximate name match')
  await page.getByRole('textbox').fill('Indrayani Steels Limited')
  await expect(page.locator('.record').nth(1)).toContainText('Formerly Indrayani Steels Limited')
})

test('symbols, markup, long input and recovery', async ({ page }) => {
  await page.goto('/')
  const box = page.getByRole('textbox')
  for (const q of ['!@#$%', '<img src=x onerror="alert(1)">', 'zzzzzzzz']) {
    await box.fill(q)
    await expect(page.getByText('No companies found')).toBeVisible()
    await expect(page.locator('img')).toHaveCount(1)
  }
  await box.fill('x'.repeat(500))
  await expect(page.getByText('Search is too long')).toBeVisible()
  await expect(page.locator('.record')).toHaveCount(0)
  await box.fill(' ')
  await expect(page.getByText('Try an example')).toBeVisible()
})

test('loading, malformed data, retry', async ({ page }) => {
  let release!: () => void
  const wait = new Promise<void>((resolve) => (release = resolve))
  await page.route(
    '**/companies.csv',
    async (route) => {
      await wait
      await route.fulfill({ body: 'invalid csv', status: 200 })
    },
    { times: 1 },
  )
  await page.goto('/')
  await expect(page.getByText('Loading company records…')).toBeVisible()
  release()
  await page.getByText('Retry').click()
  await expect(page.getByText('Browse all 600 companies')).toBeVisible()
})

for (const width of [360, 900, 1366]) {
  test('viewport and accessibility ' + width, async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width, height: 800 },
      isMobile: width === 360,
      hasTouch: width === 360,
    })
    const page = await context.newPage()
    await page.goto('/')
    await expect(page.getByText('Try an example')).toBeVisible()
    expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([])
    expect(
      await page
        .locator('.examples button')
        .evaluateAll((buttons) =>
          buttons.every(
            (el) =>
              el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= innerWidth,
          ),
        ),
    ).toBe(true)
    await page.goto('/?q=parvatiya+trading&state=Karnataka')
    await expect(page.locator('.record')).toHaveCount(2)
    if (width === 360) await expect(page.getByRole('textbox')).not.toBeFocused()
    const results = await new AxeBuilder({ page }).analyze()
    expect(results.violations.map((v) => [v.id, v.nodes[0].target])).toEqual([])
    await page.getByText('Clear filters').click()
    await page.getByRole('textbox').fill('')
    await page.getByRole('button', { name: 'Browse all 600 companies' }).click()
    await page.getByRole('combobox').nth(1).selectOption('Under Liquidation')
    await page.getByRole('combobox').first().selectOption('Uttar Pradesh')
    await expect(page.locator('.record').first()).toBeVisible()
    const outside = await page
      .locator('button, input, .datum, .cin, .badge, h3, .filter')
      .evaluateAll((elements) =>
        elements
          .filter(
            (el) =>
              el.getBoundingClientRect().right > innerWidth + 1 ||
              el.getBoundingClientRect().left < 0,
          )
          .map((el) => el.textContent),
      )
    expect(outside).toEqual([])
    await context.close()
  })
}

test('state and year are explained before any optional filtering', async ({ page }) => {
  await page.goto('/?q=Sahyadriya+Foods+Gujarat')
  await expect(page.getByText(/Ignoring “Gujarat”/)).toBeVisible()
  await expect(page.locator('.record')).toHaveCount(5)
  await page.getByRole('button', { name: 'Filter by Gujarat' }).click()
  await expect(page.locator('.cin > span')).toHaveText([
    'U72407GJ2001PTC178775',
    'U34473GJ1999PLC149457',
  ])
  await expect(page.getByLabel('Filter by state')).toHaveValue('Gujarat')
  await page.goto('/?q=Sahyadriya+Foods+2001')
  await expect(page.getByText(/Ignoring “2001”/)).toBeVisible()
  await expect(page.locator('.record')).toHaveCount(5)
})

test('two complete records fit on a small phone, including a shared name', async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 360, height: 740 },
    isMobile: true,
    hasTouch: true,
  })
  await page.goto('/')
  await expect(page.getByText('Demo data', { exact: true })).toBeVisible()
  for (const q of ['Parvatiya Trading', 'Indrayani Steels Limited', 'Sahyadriya Foods Gujarat']) {
    await page.getByRole('textbox').fill(q)
    await page.evaluate(() => document.fonts.ready)
    await expect(page.locator('.record').nth(1)).toBeInViewport({ ratio: 1 })
    await expect(page.getByText('Demo data', { exact: true })).toBeVisible()
    expect(
      await page
        .locator('.copy')
        .first()
        .evaluate((el) => el.clientHeight),
    ).toBeGreaterThanOrEqual(44)
  }
  const filter = page.getByRole('button', { name: 'Filter by Gujarat' })
  expect(
    await filter.evaluate((el) => {
      const hint = el.closest('.hint')!.getBoundingClientRect()
      const box = el.getBoundingClientRect()
      return box.top >= hint.top && box.bottom <= hint.bottom
    }),
  ).toBe(true)
  await page.goto('/?q=Parvatiya+Trading&state=Karnataka')
  await expect(page.locator('.namesakes .record')).toHaveCount(2)
  await expect(page.locator('.namesakes h3')).toHaveCount(1)
  await expect(page.locator('.namesakes time strong')).toHaveText(['1993', '1992'])
  await expect(page.locator('.company-icon, .skyline')).toHaveCount(0)
})
test('one-tap recovery is specific to the unsuccessful query', async ({ page }) => {
  await page.goto('/')
  const input = page.getByRole('textbox')
  for (const [q, action, expected] of [
    ['U99999XX1992PTC100548', 'Search for 100548', '100548'],
    ['Parvatiya Trading Supplies', 'Search for Parvatiya Trading', 'Parvatiya Trading'],
    ['Sahyadxxxx', 'Search for Sahy', 'Sahy'],
  ]) {
    await input.fill(q)
    await page.getByRole('button', { name: action, exact: true }).click()
    await expect(input).toHaveValue(expected)
    await expect(page.locator('.record').first()).toBeVisible()
  }
})
