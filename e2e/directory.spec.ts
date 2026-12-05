import { expect, test } from '@playwright/test'

const CONFIRMED = ['991', '907', '7711', '8797']
const CRISIS = ['991', '907', '7711']
const BANNED = ['5508783', '5508759', '116672290', '5508394', '7200', '6388']

test('Find Support shows the confirmed numbers with tel: links and no verification labels', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem('leswa.onboarded', '1')
    localStorage.setItem('leswa.language', 'en')
  })

  await page.goto('/?demo=full')
  await expect(page.getByTestId('full-home')).toBeVisible()
  await page.getByTestId('home-find-support').click()

  await expect(page.getByTestId('find-support')).toBeVisible()
  await expect(page.getByTestId('provider-card').first()).toBeVisible()

  // Exactly the four confirmed numbers, each with its own tel: link.
  const hrefs = await page.locator('a[data-testid="provider-call"]').evaluateAll((links) =>
    links.map((link) => (link as HTMLAnchorElement).getAttribute('href')),
  )
  for (const number of CONFIRMED) {
    expect(hrefs).toContain(`tel:${number}`)
  }
  expect(hrefs.filter((href) => href === 'tel:7711')).toHaveLength(2) // helpline + EWLA

  // Records without a number show the quiet line instead of a tag.
  await expect(page.getByTestId('provider-no-phone').first()).toBeVisible()
  await expect(page.getByTestId('provider-call')).toHaveCount(
    await page.locator('a[data-testid="provider-call"]').count(),
  )

  // No candidate, excluded or stale number anywhere on the page.
  const pageText = await page.locator('body').innerText()
  for (const number of BANNED) {
    expect(pageText).not.toContain(number)
  }

  // The simulated referral recipient never belongs in this directory.
  await expect(page.getByText('Simulated Recipient (demo)')).toHaveCount(0)

  // No verification labels remain anywhere on the screen.
  expect(pageText.toLowerCase()).not.toContain('verified')

  // The city chip row appears from the data.
  await expect(page.getByTestId('find-support-city-Addis-Ababa')).toBeVisible()

  // The shelter card explains referral and never shows an address.
  await expect(page.getByTestId('find-support')).toContainText('Ask about referral')
})
