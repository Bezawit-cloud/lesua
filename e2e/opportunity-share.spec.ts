import { expect, test, type Page } from '@playwright/test'

const ADMIN_EMAIL = 'admin@example.invalid'
const ADMIN_PASSWORD = 'leswa-e2e-admin'
const TITLE = 'Sample E2E Shared Role'

async function seedApp(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('leswa.onboarded', '1')
    localStorage.setItem('leswa.language', 'en')
  })
}

test('share an opportunity, approve it, flag it and restore it', async ({ page }) => {
  await seedApp(page)
  await page.goto('/?demo=full')
  await page.getByTestId('home-opportunities').click()
  await page.getByTestId('opportunities-share').click()

  await expect(page.getByTestId('share-notice')).toContainText(
    "Sharing doesn't guarantee it will be published.",
  )
  await expect(page.getByTestId('share-phone-warning')).toContainText(
    'Do not include personal phone numbers.',
  )

  await page.getByTestId('share-title').fill(TITLE)
  await page.getByTestId('share-organization').fill('Sample Organization')
  await page.getByTestId('share-category').selectOption('job')
  await page.getByTestId('share-description').fill(
    'A synthetic role submitted by the browser test.',
  )
  await page.getByTestId('share-source').fill('https://example.invalid/e2e-shared-role')
  await page.getByTestId('share-location').fill('Sample Town')
  await page.getByTestId('share-submit').click()

  await expect(page.getByTestId('share-success')).toBeVisible()
  await expect(page.getByTestId('share-success')).toContainText('Pending')

  await page.getByTestId('share-view-submissions').click()
  await expect(page.getByTestId('submission-status-row')).toHaveCount(1)
  await expect(page.getByTestId('submission-status-row')).toHaveAttribute(
    'data-status',
    'pending',
  )

  await page.goto('/admin')
  await page.getByTestId('admin-email').fill(ADMIN_EMAIL)
  await page.getByTestId('admin-password').fill(ADMIN_PASSWORD)
  await page.getByTestId('admin-login').click()
  await expect(page.getByTestId('admin-inbox')).toBeVisible()
  await page.getByTestId('admin-view-opportunities').click()

  const submissionRow = page.getByTestId('admin-submission-row').filter({ hasText: TITLE })
  await expect(submissionRow).toHaveCount(1)
  const submissionId = await submissionRow.getAttribute('data-submission-id')
  if (!submissionId) throw new Error('submission id missing')

  const approve = page.getByTestId(`admin-approve-${submissionId}`)
  await expect(approve).toBeDisabled()
  await expect(page.getByTestId(`admin-checklist-required-${submissionId}`)).toBeVisible()

  for (const key of [
    'admin.checkSource',
    'admin.checkEmployer',
    'admin.checkNoFee',
    'admin.checkDeadline',
    'admin.checkNoPersonal',
  ]) {
    await page.getByTestId(`admin-check-${submissionId}-${key}`).check()
  }

  await expect(approve).toBeEnabled()
  await expect(page.getByTestId(`admin-checklist-required-${submissionId}`)).toHaveCount(0)
  await page.getByTestId(`admin-verified-${submissionId}`).check()
  await approve.click()
  await expect(page.getByTestId('admin-opportunities')).toContainText(
    'Opportunity review updated.',
  )

  await page.goto('/?demo=full')
  await page.getByTestId('home-opportunities').click()
  await page.getByTestId('opportunities-all').click()
  await page.getByTestId('opportunities-search').fill(TITLE)
  await expect(page.getByTestId('opportunity-card')).toHaveCount(1)
  await expect(page.getByTestId('opportunity-card')).toContainText(TITLE)

  const card = page.getByTestId('opportunity-card').first()
  const id = await card.getAttribute('data-opportunity-id')
  if (!id) throw new Error('approved opportunity id missing')
  await page.getByTestId(`opportunity-report-${id}`).click()
  for (let index = 0; index < 3; index += 1) {
    await page.getByTestId(`opportunity-report-reason-${id}-other`).click()
    if (index < 2) {
      await expect(page.getByTestId(`opportunity-report-thanks-${id}`)).toBeVisible()
    }
  }
  await expect(page.locator(`[data-opportunity-id="${id}"]`)).toHaveCount(0)

  await page.goto('/admin')
  await expect(page.getByTestId('admin-inbox')).toBeVisible()
  await page.getByTestId('admin-view-opportunities').click()

  const flaggedRow = page.getByTestId('admin-flagged-row').filter({ hasText: TITLE })
  await expect(flaggedRow).toHaveCount(1)
  await flaggedRow.getByTestId(/^admin-restore-/).click()
  await expect(flaggedRow).toHaveCount(0)

  await page.goto('/?demo=full')
  await page.getByTestId('home-opportunities').click()
  await page.getByTestId('opportunities-all').click()
  await page.getByTestId('opportunities-search').fill(TITLE)
  await expect(page.getByTestId('opportunity-card')).toHaveCount(1)
})
