import { expect, test, type Page } from '@playwright/test'

/**
 * Binawkew: one card per 3-hour Addis slot. Deterministic for every user,
 * no timers, no polling. Demo overrides: ?card=<id> with ?demo=full.
 */
async function seed(page: Page, language = 'en') {
  await page.addInitScript(
    ({ language }) => {
      localStorage.setItem('leswa.onboarded', '1')
      localStorage.setItem('leswa.language', language)
    },
    { language },
  )
}

function pool(): Promise<Array<Record<string, unknown>>> {
  return fetch('http://127.0.0.1:4173/cards?lang=en').then((r) => r.json()).then((b) => b.cards)
}

async function homeCardText(page: Page): Promise<string> {
  await expect(page.getByTestId('home-binawkew')).toBeVisible()
  return page.getByTestId('home-binawkew').innerText()
}

test('exactly eight cards exist and every card has a working source URL', async ({ request }) => {
  const response = await request.get('/cards?lang=en')
  expect(response.status()).toBe(200)
  const body = await response.json()
  expect(body.cards).toHaveLength(8)
  for (const card of body.cards) {
    expect(String(card.source_url)).toMatch(/^https:\/\//)
    expect(String(card.source_note).length).toBeGreaterThan(0)
    expect(card.content_warning).toBe(false)
  }
})

test('the home card is the same within a slot and changes across slots (fake clock)', async ({
  page,
}) => {
  await seed(page)
  const cards = await pool()
  expect(cards).toHaveLength(8)

  // Slot 0: any 3-hour block early in the Addis day.
  await page.addInitScript(() => {
    const RealDate = Date
    const fixed = new RealDate('2026-03-01T02:00:00Z') // 05:00 Addis → slot 1
    ;(window as unknown as { Date: DateConstructor }).Date = class extends RealDate {
      constructor(...args: unknown[]) {
        if (args.length === 0) {
          super(fixed.getTime())
        } else {
          // @ts-expect-error passthrough
          super(...(args as []))
        }
      }
      static now() {
        return fixed.getTime()
      }
    } as DateConstructor
  })
  await page.goto('/?demo=full')
  const first = await homeCardText(page)

  // Same slot: reload shows the same card, no timers involved.
  await page.reload()
  const second = await homeCardText(page)
  expect(second).toBe(first)

  // A different 3-hour slot: 6 hours later.
  await page.addInitScript(() => {
    const RealDate = Date
    const fixed = new RealDate('2026-03-01T08:00:00Z') // 11:00 Addis → slot 3
    ;(window as unknown as { Date: DateConstructor }).Date = class extends RealDate {
      constructor(...args: unknown[]) {
        if (args.length === 0) {
          super(fixed.getTime())
        } else {
          // @ts-expect-error passthrough
          super(...(args as []))
        }
      }
      static now() {
        return fixed.getTime()
      }
    } as DateConstructor
  })
  await page.reload()
  const third = await homeCardText(page)
  expect(third).not.toBe(first)
  void cards
})

test('the ?card override pins the requested card with ?demo=full', async ({ page }) => {
  await seed(page)
  const cards = await pool()
  const target = cards.find((card) => card.kind === 'rights')!
  await page.goto(`/?demo=full&card=${target.id}`)
  await expect(page.getByTestId('home-binawkew')).toContainText(String(target.title))
})

test('the Binawkew screen shows one card with note, source and Listen, and no list', async ({
  page,
}) => {
  await seed(page)
  await page.goto('/?demo=full')
  await page.getByTestId('home-binawkew-read-more').click()
  await expect(page.getByTestId('binawkew')).toBeVisible()

  // One card, no list screen and no More stories link anywhere.
  await expect(page.getByTestId('binawkew-card')).toBeVisible()
  await expect(page.getByTestId('binawkew-more')).toHaveCount(0)
  await expect(page.getByTestId('home-binawkew-more')).toHaveCount(0)

  // Stories carry the note; every card carries its source outside the app.
  await expect(page.locator('[data-testid="binawkew-source"] a')).toHaveAttribute(
    'target',
    '_blank',
  )
  const text = await page.getByTestId('binawkew-card').innerText()
  expect(text.toLowerCase()).not.toContain('draft')
  expect(text.toLowerCase()).not.toContain('verified')
  expect(text.toLowerCase()).not.toContain('reviewed')

  await expect(page.getByTestId('binawkew-listen')).toBeVisible()
})

test('no card text tells her what to do or carries phone-like digits', async ({ request }) => {
  const body = await request.get('/cards?lang=en').then((r) => r.json())
  const banned = ['must', 'should report', "don't give up", 'be strong', 'forgive']
  for (const card of body.cards) {
    const text = [card.card_text, card.detail_text, card.motivation].join(' ').toLowerCase()
    for (const word of banned) expect(text).not.toContain(word)
    expect(/[0-9]{7,}/.test(text)).toBe(false)
  }
})
