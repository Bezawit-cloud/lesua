import { expect, test, type Page } from '@playwright/test'

const ADMIN_EMAIL = 'admin@example.invalid'
const ADMIN_PASSWORD = 'leswa-e2e-admin'

async function seedApp(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('leswa.onboarded', '1')
    localStorage.setItem('leswa.language', 'en')
  })
}

async function openReportFlow(page: Page) {
  await page.goto('/?demo=full')
  await expect(page.getByTestId('full-home')).toBeVisible()
  await page.getByTestId('home-help-report').click()
  await expect(page.getByTestId('help-report')).toBeVisible()
  await expect(page.getByTestId('simulated-banner')).toBeVisible()
  await page.getByTestId('help-submit-report').click()
  await expect(page.getByTestId('report-step-intro')).toBeVisible()
  await page.getByTestId('report-start').click()

  await page.getByTestId('report-age-25-34').click()
  await page.getByTestId('report-continue').click()
  await expect(page.getByTestId('simulated-banner')).toBeVisible()
  await page.getByTestId('report-danger-no').click()
  await page.getByTestId('report-continue').click()
  await expect(page.getByTestId('simulated-banner')).toBeVisible()
  await page.getByTestId('report-language-en').click()
  await page.getByTestId('report-continue').click()
  await expect(page.getByTestId('simulated-banner')).toBeVisible()
}

async function submitRequest(
  page: Page,
  options: { needs: string[]; description: string; pin: string },
): Promise<string> {
  await openReportFlow(page)

  for (const need of options.needs) {
    await page.getByTestId(`report-need-${need}`).click()
  }
  await page.getByTestId('report-continue').click()

  await page.getByTestId('report-contact-way').fill('Synthetic contact channel')
  await page.getByTestId('report-contact-time').fill('Synthetic contact time')
  await page.getByTestId('report-continue').click()

  await page.getByTestId('report-description').fill(options.description)
  await page.getByTestId('report-continue').click()

  await expect(page.getByTestId('report-step-readback')).toBeVisible()
  await expect(page.getByTestId('simulated-banner')).toBeVisible()
  await page.getByTestId('report-readback-continue').click()

  for (const need of options.needs) {
    await page.getByTestId(`report-consent-${need}`).click()
  }
  await page.getByTestId('report-consent-continue').click()

  await page.getByTestId('report-pin').fill(options.pin)
  await page.getByTestId('report-pin-confirm').fill(options.pin)
  await page.getByTestId('report-submit').click()

  await expect(page.getByTestId('report-submitted')).toBeVisible()
  await expect(page.getByTestId('report-submitted')).toContainText('simulated recipient')
  return (await page.getByTestId('report-case-code').innerText()).trim()
}

test('support request goes to the admin inbox, updates status, withdraws and locks', async ({
  page,
}) => {
  await seedApp(page)

  // Request A: one referral per need, withdrawn before any receipt.
  const withdrawableCode = await submitRequest(page, {
    needs: ['medical', 'legal'],
    description: 'Synthetic withdrawal request',
    pin: '1357',
  })

  await page.getByTestId('report-check-status').click()
  await expect(page.getByTestId('simulated-banner')).toBeVisible()
  await page.getByTestId('status-case-code').fill(withdrawableCode)
  await page.getByTestId('status-pin').fill('1357')
  await page.getByTestId('status-check').click()

  await expect(page.getByTestId('status-result')).toBeVisible()
  await expect(page.getByTestId('status-referral')).toHaveCount(2)
  await expect(page.getByTestId('status-withdraw')).toBeVisible()
  await page.getByTestId('status-withdraw').click()
  await expect(page.getByTestId('status-withdraw-success')).toBeVisible()

  // Request B: the admin receives it and marks it Referred.
  const referredCode = await submitRequest(page, {
    needs: ['protection'],
    description: 'Synthetic follow-up request',
    pin: '2468',
  })

  await page.goto('/admin')
  await expect(page.getByTestId('admin-login-form')).toBeVisible()
  await expect(page.getByTestId('simulated-banner')).toBeVisible()
  await page.getByTestId('admin-email').fill(ADMIN_EMAIL)
  await page.getByTestId('admin-password').fill(ADMIN_PASSWORD)
  await page.getByTestId('admin-login').click()

  await expect(page.getByTestId('admin-inbox')).toBeVisible()
  const row = page.locator(
    '[data-testid="admin-referral-row"][data-need="protection"][data-channel="telegram"][data-provider="Simulated Recipient (demo)"]',
  )
  await expect(row).toHaveCount(1)
  await row.click()

  await expect(page.getByTestId('admin-referral-detail')).toBeVisible()
  await expect(page.getByTestId('admin-referral-detail')).toContainText(
    'Synthetic follow-up request',
  )
  await page.getByTestId('admin-status-referred').click()
  await expect(page.getByTestId('admin-detail-status')).toHaveText('Referred')

  // Her status page shows the change, then the backend refuses withdrawal.
  await page.goto('/?demo=full')
  await page.getByTestId('home-check-status').click()
  await expect(page.getByTestId('simulated-banner')).toBeVisible()
  await page.getByTestId('status-case-code').fill(referredCode)
  await page.getByTestId('status-pin').fill('2468')
  await page.getByTestId('status-check').click()

  const referral = page.getByTestId('status-referral').filter({ hasText: 'Protection' })
  await expect(referral).toContainText('Referred')
  await page.getByTestId('status-withdraw').click()
  await expect(page.getByTestId('status-withdraw-refused')).toBeVisible()

  // Five wrong PINs lock lookups without saying whether the code exists.
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    await page.getByTestId('status-pin').fill('0000')
    await page.getByTestId('status-check').click()
    if (attempt < 5) {
      await expect(page.getByTestId('status-error')).toContainText('incorrect')
    }
  }
  await expect(page.getByTestId('status-error')).toContainText('Too many incorrect attempts')
})

test('quick exit clears the in-progress draft', async ({ page }) => {
  await seedApp(page)
  await openReportFlow(page)

  await page.getByTestId('report-need-medical').click()
  await page.getByTestId('report-continue').click()
  await page.getByTestId('report-contact-way').fill('Synthetic draft contact')
  await page.getByTestId('report-continue').click()
  await page.getByTestId('report-description').fill('Synthetic draft only')

  const stored = await page.evaluate(() => sessionStorage.getItem('leswa.session'))
  expect(stored).toContain('Synthetic draft only')

  await page.evaluate(() => {
    for (let index = 0; index < 3; index += 1) {
      document.body.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))
    }
  })

  await page.waitForURL((url) => url.pathname === '/' && url.search === '')
  const remaining = await page.evaluate(() => Object.keys(sessionStorage))
  expect(remaining).toEqual([])
})
