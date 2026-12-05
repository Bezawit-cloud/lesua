import { expect, test, type Page } from '@playwright/test'

const ADMIN_EMAIL = 'admin@example.invalid'
const ADMIN_PASSWORD = 'leswa-e2e-admin'
const PHONE = '0911000999'

async function send(page: Page, text: string) {
  await page.getByTestId('ussd-entry').fill(text)
  await page.getByTestId('ussd-send').click()
}

test('USSD-style simulator completes six screens and appears in admin with channel ussd', async ({
  page,
}) => {
  const started = Date.now()
  await page.goto('/ussd-sim')

  await expect(page.getByTestId('ussd-banner')).toContainText(
    'SIMULATED DEMO. Synthetic data only. Not connected to any operator.',
  )
  await expect(page.getByTestId('ussd-screen')).toContainText('Choose language')
  await expect(page.getByTestId('ussd-screen')).toContainText(
    'SIMULATED DEMO. Synthetic data only. Not connected to any operator.',
  )

  await send(page, '2')
  await expect(page.getByTestId('ussd-screen')).toContainText('What kind of support')

  await send(page, '1')
  await expect(page.getByTestId('ussd-screen')).toContainText('How should the simulated recipient')

  await send(page, '1')
  await expect(page.getByTestId('ussd-screen')).toContainText('Enter a phone number')

  await send(page, PHONE)
  await expect(page.getByTestId('ussd-screen')).toContainText('These are the exact fields')
  await expect(page.getByTestId('ussd-screen')).toContainText('The phone number is not saved')

  await send(page, '1')
  await expect(page.getByTestId('ussd-screen')).toContainText('Choose a 4-digit PIN')

  await send(page, '4821')
  await expect(page.getByTestId('ussd-screen')).toContainText('Summary')
  await expect(page.getByTestId('ussd-screen')).toContainText('PIN set')

  await send(page, '1')
  await expect(page.getByTestId('ussd-screen')).toContainText('Case code:')
  await expect(page.getByTestId('ussd-screen')).toContainText('Keep the 4-digit PIN')
  expect(Date.now() - started).toBeLessThan(60_000)

  await page.goto('/admin')
  await expect(page.getByTestId('admin-login-form')).toBeVisible()
  await page.getByTestId('admin-email').fill(ADMIN_EMAIL)
  await page.getByTestId('admin-password').fill(ADMIN_PASSWORD)
  await page.getByTestId('admin-login').click()

  await expect(page.getByTestId('admin-inbox')).toBeVisible()
  const row = page.locator(
    '[data-testid="admin-referral-row"][data-channel="ussd"][data-need="medical"]',
  )
  await expect(row).toHaveCount(1)
  await row.click()

  await expect(page.getByTestId('admin-referral-detail')).toBeVisible()
  await expect(page.getByTestId('admin-detail-channel')).toHaveText('USSD-style simulator')
})
