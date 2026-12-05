import { expect, test, type Page } from '@playwright/test'

const FINAL_ID = 'c1000000-0000-4000-8000-000000000012'
const FEE_ID = 'c1000000-0000-4000-8000-000000000009'
const SAVED_KEY = 'leswa.opportunities.saved'

async function seedApp(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('leswa.onboarded', '1')
    localStorage.setItem('leswa.language', 'en')
  })
}

async function openOpportunities(page: Page) {
  await page.goto('/?demo=full')
  await expect(page.getByTestId('full-home')).toBeVisible()
  await page.getByTestId('home-opportunities').click()
  await expect(page.getByTestId('opportunities-overview')).toBeVisible()
}

async function openAll(page: Page) {
  await openOpportunities(page)
  await page.getByTestId('opportunities-all').click()
  await expect(page.getByTestId('opportunities-list')).toBeVisible()
}

test('browse, filter, save and open details', async ({ page }) => {
  await seedApp(page)
  await openOpportunities(page)

  await expect(page.getByTestId('opportunities-share')).toBeEnabled()

  const overviewText = await page.locator('body').innerText()
  for (const partner of [
    'Ministry of Labour',
    'MiNT',
    'Enat Bank',
    'ALX Ethiopia',
    'UN Women',
    'GIZ',
  ]) {
    expect(overviewText).not.toContain(partner)
  }

  await page.getByTestId('opportunities-tile-job').click()
  await expect(page.getByTestId('opportunities-list')).toBeVisible()
  await expect(page.getByTestId('opportunity-card')).toHaveCount(5)

  const cards = await page.getByTestId('opportunity-card').allInnerTexts()
  expect(cards.every((text) => text.includes('Sample (demo)'))).toBe(true)

  await page.getByTestId('opportunities-employment').selectOption('part_time')
  await expect(page.getByTestId('opportunity-card')).toHaveCount(1)
  await expect(page.getByTestId('opportunity-card')).toContainText('Sample Shop Assistant')

  await page.getByTestId('opportunities-clear-filters').click()
  await expect(page.getByTestId('opportunity-card')).toHaveCount(5)

  await page.getByTestId('opportunities-remote').selectOption('remote')
  await expect(page.getByTestId('opportunity-card')).toHaveCount(1)
  await expect(page.getByTestId('opportunity-card')).toContainText('Sample Data Entry Clerk')

  await page.getByTestId('opportunities-clear-filters').click()
  await page.getByTestId('opportunities-search').fill('tailoring')
  await expect(page.getByTestId('opportunity-card')).toHaveCount(1)
  await expect(page.getByTestId('opportunity-card')).toContainText('Sample Tailoring Apprentice')

  await page.getByTestId('opportunities-clear-filters').click()
  await page.getByTestId('opportunities-education').selectOption('none')
  await expect(page.getByTestId('opportunity-card')).toHaveCount(2)

  await page.getByTestId('opportunities-clear-filters').click()
  const first = page.getByTestId('opportunity-card').first()
  const firstId = await first.getAttribute('data-opportunity-id')
  if (!firstId) throw new Error('opportunity id missing')
  await page.getByTestId(`opportunity-save-${firstId}`).click()
  await expect(page.getByTestId(`opportunity-save-${firstId}`)).toHaveText('Saved')

  await page.getByTestId('opportunities-back').click()
  await page.getByTestId('opportunities-saved-link').click()
  await expect(page.getByTestId('opportunities-saved')).toBeVisible()
  await expect(page.getByTestId('opportunity-card')).toHaveCount(1)

  await page.getByTestId('opportunities-back').click()
  await page.getByTestId('opportunities-all').click()
  await page.getByTestId(`opportunity-details-${FEE_ID}`).click()
  await expect(page.getByTestId('opportunity-detail')).toBeVisible()
  await expect(page.getByTestId('opportunity-detail')).toContainText('Sample Digital Skills Course')
  await expect(page.getByTestId('opportunity-fee-badge')).toContainText('Fee required')
  await expect(page.getByTestId('opportunity-standing-notice')).toContainText(
    "Never pay to apply. Lesua doesn't guarantee any job, grant or loan.",
  )
  await expect(page.getByTestId('opportunity-apply')).toHaveText('Sample, no link')
  await expect(page.getByTestId('opportunity-detail')).toContainText('A small materials fee')
})

test('saved listings persist across reload and Clear my session wipes them', async ({ page }) => {
  await seedApp(page)
  await openOpportunities(page)

  const card = page.getByTestId('opportunity-card').first()
  const id = await card.getAttribute('data-opportunity-id')
  if (!id) throw new Error('opportunity id missing')
  await page.getByTestId(`opportunity-save-${id}`).click()
  await expect(page.getByTestId(`opportunity-save-${id}`)).toHaveText('Saved')

  await page.getByTestId('opportunities-saved-link').click()
  await expect(page.getByTestId('opportunity-card')).toHaveCount(1)

  await page.reload()
  await expect(page.getByTestId('full-home')).toBeVisible()
  await page.getByTestId('home-opportunities').click()
  await page.getByTestId('opportunities-saved-link').click()
  await expect(page.getByTestId('opportunity-card')).toHaveCount(1)

  await page.getByTestId('privacy-chip').click()
  await page.getByTestId('privacy-clear-session').click()
  await page.getByTestId('clear-session-dialog').getByRole('button', { name: 'Clear' }).click()

  const stored = await page.evaluate((key) => localStorage.getItem(key), SAVED_KEY)
  expect(stored).toBeNull()

  await page.goto('/?demo=full')
  await page.getByTestId('home-opportunities').click()
  await page.getByTestId('opportunities-saved-link').click()
  await expect(page.getByTestId('opportunities-saved')).toBeVisible()
  await expect(page.getByTestId('opportunity-card')).toHaveCount(0)
})

test('three flags hide a listing from the board', async ({ page }) => {
  await seedApp(page)
  await openAll(page)

  const target = page.locator(`[data-opportunity-id="${FINAL_ID}"]`)
  await expect(target).toHaveCount(1)
  await page.getByTestId(`opportunity-report-${FINAL_ID}`).click()

  for (let index = 0; index < 3; index += 1) {
    await page.getByTestId(`opportunity-report-reason-${FINAL_ID}-other`).click()
    if (index < 2) {
      await expect(page.getByTestId(`opportunity-report-thanks-${FINAL_ID}`)).toBeVisible()
    }
  }

  await expect(page.locator(`[data-opportunity-id="${FINAL_ID}"]`)).toHaveCount(0)

  await page.reload()
  await page.getByTestId('home-opportunities').click()
  await page.getByTestId('opportunities-all').click()
  await expect(page.locator(`[data-opportunity-id="${FINAL_ID}"]`)).toHaveCount(0)
})
