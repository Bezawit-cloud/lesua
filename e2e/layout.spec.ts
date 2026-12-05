import { expect, test, type Page } from '@playwright/test'

test.use({ viewport: { width: 360, height: 800 } })

const PRIVATE_ENTRY_KEY = 'leswa.private_entry'

async function expectNoSideScroll(page: Page, label: string) {
  const metrics = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
    viewport: document.documentElement.clientWidth,
  }))
  expect(metrics.doc, `${label} overflows sideways at 360px`).toBeLessThanOrEqual(
    metrics.viewport + 1,
  )
  expect(metrics.body, `${label} body overflows sideways at 360px`).toBeLessThanOrEqual(
    metrics.viewport + 1,
  )
}

const homeScreens = [
  { card: 'home-ask', screen: 'assistant', name: 'Ask Lesua' },
  { card: 'home-find-support', screen: 'find-support', name: 'Find Support' },
  { card: 'home-help-report', screen: 'help-report', name: 'Get help hub' },
  { card: 'home-community-kagatemegn', screen: 'community', name: 'Kagatemegn' },
  { card: 'home-community-amakirgni', screen: 'community', name: 'Amakirgni' },
  { card: 'home-opportunities', screen: 'opportunities', name: 'Opportunities' },
  { card: 'home-binawkew-read-more', screen: 'binawkew', name: 'Binawkew' },
  { card: 'home-profile', screen: 'profile-screen', name: 'Profile' },
  { card: 'home-check-status', screen: 'report-status', name: 'Report status' },
] as const

for (const item of homeScreens) {
  test(`${item.name} has no sideways scroll at 360px`, async ({ page }) => {
    await page.goto('/?demo=full')
    await expect(page.getByTestId('full-home')).toBeVisible()
    await expectNoSideScroll(page, 'Full home')

    await page.getByTestId(item.card).click()
    await expect(page.getByTestId(item.screen)).toBeVisible()
    await expectNoSideScroll(page, item.name)
  })
}

test('the cover has no sideways scroll at 360px', async ({ page }) => {
  await page.addInitScript(
    ({ key }) => {
      localStorage.setItem(
        key,
        JSON.stringify({
          status: 'set_up',
          method: 'gesture',
          salt: null,
          hash: null,
          iterations: 210_000,
        }),
      )
      localStorage.setItem('leswa.language', 'am')
      localStorage.setItem('leswa.onboarded', '1')
    },
    { key: PRIVATE_ENTRY_KEY },
  )
  await page.goto('/')

  await expect(page.getByTestId('cover-screen')).toBeVisible()
  await expectNoSideScroll(page, 'Cover home')

  for (const tab of ['opportunities', 'learn', 'profile']) {
    await page.getByTestId(`cover-nav-${tab}`).click()
    await expectNoSideScroll(page, `Cover ${tab}`)
  }
})

test('the welcome screen fits the Telegram Mini App viewport with no page scroll', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await page.goto('/')
  await expect(page.getByTestId('onboarding-language')).toBeVisible()
  const metrics = await page.evaluate(() => {
    const logo = document.querySelector('img[alt="ለሷ"], img[alt="Lesua"]')
    const box = logo ? logo.getBoundingClientRect() : { top: -1, bottom: -1 }
    return {
      scroll: document.documentElement.scrollHeight,
      viewport: document.documentElement.clientHeight,
      logoTop: box.top,
      logoBottom: box.bottom,
    }
  })
  expect(metrics.scroll, 'the welcome screen must not scroll vertically').toBeLessThanOrEqual(
    metrics.viewport + 1,
  )
  expect(
    metrics.logoTop,
    'the logo must not be clipped at the top of the welcome screen',
  ).toBeGreaterThanOrEqual(0)
  expect(
    metrics.logoBottom,
    'the logo must not be clipped at the bottom of the welcome screen',
  ).toBeLessThanOrEqual(metrics.viewport + 1)
})

test('the USSD simulator has no sideways scroll at 360px', async ({ page }) => {
  await page.goto('/ussd-sim')
  await expect(page.getByTestId('ussd-screen')).toBeVisible()
  await expectNoSideScroll(page, 'USSD simulator')
})
