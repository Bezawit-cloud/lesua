import { expect, test, type Page } from '@playwright/test'

/**
 * Every Listen button runs one shared chain: pre-generated file, then /tts,
 * then the device voice. In mock mode on a headless device nothing may be
 * audible, so the button must always end in a playing state or the calm
 * inline fallback — never an unhandled error, and never without a click.
 */
async function seedOnboarded(page: Page, language = 'en') {
  await page.addInitScript(
    ({ language }) => {
      localStorage.setItem('leswa.onboarded', '1')
      localStorage.setItem('leswa.language', language)
    },
    { language },
  )
}

async function expectPlayingOrFallback(page: Page, buttonId: string, fallbackId: string) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.waitForFunction(
    ([button, fallback]) => {
      const element = document.querySelector(`[data-testid="${button}"]`)
      const notice = document.querySelector(`[data-testid="${fallback}"]`)
      return Boolean(notice) || /stop|አቁሚ/i.test(element?.textContent ?? '')
    },
    [buttonId, fallbackId],
    { timeout: 20_000 },
  )
  expect(errors).toEqual([])
}

test('the answer Listen button never throws and shows playing or the fallback', async ({
  page,
}) => {
  await seedOnboarded(page)
  await page.goto('/?demo=full')
  await expect(page.getByTestId('full-home')).toBeVisible()
  await page.getByTestId('home-ask').click()
  await expect(page.getByTestId('assistant')).toBeVisible()

  await page.getByTestId('assistant-input').fill('What counts as violence?')
  await page.getByTestId('assistant-send').click()
  await expect(page.getByTestId('assistant-listen')).toBeVisible()

  await page.getByTestId('assistant-listen').click()
  await expectPlayingOrFallback(page, 'assistant-listen', 'assistant-audio-unavailable')
})

test('each promise row has a Listen button that plays or falls back calmly', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.getByTestId('onboarding-language')).toBeVisible()
  await page.getByTestId('onboarding-language-continue').click()
  await expect(page.getByTestId('onboarding-promises')).toBeVisible()

  for (const row of [1, 2, 3]) {
    await page.getByTestId(`promise-listen-${row}`).click()
    await expectPlayingOrFallback(
      page,
      `promise-listen-${row}`,
      `promise-listen-fallback-${row}`,
    )
  }
})

test('the welcome Listen button plays or falls back calmly', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('onboarding-language')).toBeVisible()
  await page.getByTestId('welcome-listen').click()
  await expectPlayingOrFallback(page, 'welcome-listen', 'welcome-listen-fallback')
})
