import { webcrypto } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'

const PRIVATE_ENTRY_KEY = 'leswa.private_entry'
const PIN_ITERATIONS = 210_000

const BLOCKED = /\b(violence|abuse|gbv|report|survivor|shelter|safe|support)\b/i

async function makePinRecord(pin: string) {
  const salt = webcrypto.getRandomValues(new Uint8Array(16))
  const key = await webcrypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(pin),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await webcrypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: PIN_ITERATIONS, hash: 'SHA-256' },
    key,
    256,
  )

  return {
    status: 'set_up',
    method: 'pin',
    salt: Buffer.from(salt).toString('base64'),
    hash: Buffer.from(new Uint8Array(bits)).toString('base64'),
    iterations: PIN_ITERATIONS,
  }
}

async function seed(
  page: Page,
  options: { language: string; entry: Record<string, unknown> },
) {
  await page.addInitScript(
    ({ language, entry, key }) => {
      localStorage.setItem(key, JSON.stringify(entry))
      localStorage.setItem('leswa.language', language)
    },
    { ...options, key: PRIVATE_ENTRY_KEY },
  )
}

async function scanCover(page: Page) {
  const text = await page.locator('body').innerText()
  expect(text, 'blocked word on the cover screen').not.toMatch(BLOCKED)
  expect(text, 'community content on the cover screen').not.toMatch(
    /community|kagatemegn|amakirgni|binawkew/i,
  )
}

async function longPressLogo(page: Page) {
  const logo = page.getByTestId('cover-logo')
  const box = await logo.boundingBox()
  if (!box) throw new Error('cover logo is not visible')
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.waitForTimeout(2100)
  await page.mouse.up()
}

test('first load writes nothing to localStorage before she chooses', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByTestId('onboarding-language')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('እንኳን')

  const keys = await page.evaluate(() => Object.keys(localStorage))
  expect(keys).toEqual([])
})

test('onboarding reaches the full home without a demo banner there', async ({ page }) => {
  await page.goto('/')

  await page.getByTestId('language-am').click()
  await page.getByTestId('onboarding-language-continue').click()
  await expect(page.getByTestId('onboarding-promises')).toBeVisible()

  await page.getByTestId('onboarding-promises-continue').click()
  await expect(page.getByTestId('onboarding-private')).toBeVisible()

  await page.getByTestId('private-not-now').click()
  await expect(page.getByTestId('onboarding-telegram')).toBeVisible()

  await page.getByTestId('telegram-later').click()
  await expect(page.getByTestId('full-home')).toBeVisible()
  // The banner belongs to reporting, USSD and admin — not to the calm home.
  await expect(page.getByTestId('simulated-banner')).toHaveCount(0)

  expect(await page.evaluate(() => localStorage.getItem('leswa.onboarded'))).toBe('1')
})

for (const language of ['am', 'en'] as const) {
  test(`the cover screen has no blocked word and no safety control (${language})`, async ({
    page,
  }) => {
    await seed(page, {
      language,
      entry: {
        status: 'set_up',
        method: 'gesture',
        salt: null,
        hash: null,
        iterations: PIN_ITERATIONS,
      },
    })
    await page.goto('/')

    await expect(page.getByTestId('cover-screen')).toBeVisible()
    await scanCover(page)

    await page.getByTestId('cover-nav-opportunities').click()
    await scanCover(page)

    await page.getByTestId('cover-nav-learn').click()
    await scanCover(page)

    await page.getByTestId('cover-nav-profile').click()
    await scanCover(page)

    // The cover profile has Reset app, and nothing from the safety layer.
    await expect(page.getByTestId('cover-reset')).toBeVisible()
    await expect(page.getByTestId('quick-exit')).toHaveCount(0)
    await expect(page.getByTestId('privacy-chip')).toHaveCount(0)
    await expect(page.getByTestId('switch-to-cover')).toHaveCount(0)
    await expect(page.getByTestId('privacy-sheet')).toHaveCount(0)
  })
}

test('a wrong PIN looks exactly like no PIN, then the right PIN unlocks', async ({ page }) => {
  const record = await makePinRecord('1234')
  await seed(page, { language: 'am', entry: record })
  await page.goto('/')

  await expect(page.getByTestId('cover-screen')).toBeVisible()
  const before = await page.locator('body').innerText()

  // A short tap does nothing; only the long press opens the PIN sheet.
  await page.getByTestId('cover-logo').click()
  await expect(page.getByTestId('cover-pin-sheet')).toHaveCount(0)

  await longPressLogo(page)
  await expect(page.getByTestId('cover-pin-sheet')).toBeVisible()

  await page.getByTestId('cover-pin-input').fill('9999')
  await page.getByTestId('cover-pin-submit').click()

  // The sheet closes, the cover is unchanged and nothing explains the failure.
  await expect(page.getByTestId('cover-pin-sheet')).toHaveCount(0)
  await expect(page.getByTestId('cover-screen')).toBeVisible()
  expect(await page.locator('body').innerText()).toBe(before)
  expect(await page.locator('body').innerText()).not.toMatch(/wrong|incorrect|ስህተት/i)

  await longPressLogo(page)
  await page.getByTestId('cover-pin-input').fill('1234')
  await page.getByTestId('cover-pin-submit').click()

  await expect(page.getByTestId('full-home')).toBeVisible()
})

test('the crisis card opens offline through the service worker', async ({ page, context }) => {
  await page.goto('/?demo=full&crisis=1')
  await expect(page.getByTestId('crisis-card')).toBeVisible()
  // The numbers arrive from an async fetch of the cached endpoint.
  await expect(page.getByTestId('crisis-number')).toHaveCount(3, { timeout: 15_000 })

  // Wait for the service worker to install its shell cache and take control.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller))

  await context.setOffline(true)
  await page.reload()

  await expect(page.getByTestId('crisis-card')).toBeVisible()
  await expect(page.getByTestId('crisis-number')).toHaveCount(3, { timeout: 15_000 })
  const text = await page.locator('body').innerText()
  expect(text).toContain('991')
  expect(text).toContain('907')
  expect(text).toContain('7711')
  expect(text).not.toContain('8797')
})
