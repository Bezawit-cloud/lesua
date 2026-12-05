import { expect, test, type Page } from '@playwright/test'

async function openAssistant(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('leswa.onboarded', '1')
    localStorage.setItem('leswa.language', 'en')
    ;(window as unknown as { __leswaSpoken: number }).__leswaSpoken = 0
    if ('speechSynthesis' in window) {
      const original = window.speechSynthesis.speak.bind(window.speechSynthesis)
      window.speechSynthesis.speak = (utterance: SpeechSynthesisUtterance) => {
        ;(window as unknown as { __leswaSpoken: number }).__leswaSpoken += 1
        original(utterance)
      }
    }
  })

  await page.goto('/?demo=full')
  await expect(page.getByTestId('full-home')).toBeVisible()
  await page.getByTestId('home-ask').click()
  await expect(page.getByTestId('assistant')).toBeVisible()
}

test('typing gets a grounded answer with Listen, without autoplay', async ({ page }) => {
  await openAssistant(page)

  await expect(page.getByTestId('assistant-invitation')).toBeVisible()
  await page.getByTestId('assistant-input').fill('What counts as violence?')
  await page.getByTestId('assistant-send').click()

  await expect(page.getByTestId('assistant-answer-text')).toContainText(
    'Violence can take many forms',
  )
  await expect(page.getByTestId('assistant-listen')).toBeVisible()

  // Nothing auto-plays: the user must tap Listen.
  const spoken = await page.evaluate(
    () => (window as unknown as { __leswaSpoken: number }).__leswaSpoken,
  )
  expect(spoken).toBe(0)

  // The assistant offers at most two next actions.
  const actions = page.getByTestId('assistant-actions').locator('button')
  expect(await actions.count()).toBeLessThanOrEqual(2)
})

test('a crisis phrase shows the crisis card and never reaches the model', async ({ page }) => {
  await openAssistant(page)

  await page.getByTestId('assistant-input').fill('He is going to kill me')
  await page.getByTestId('assistant-send').click()

  await expect(page.getByTestId('assistant-crisis-note')).toBeVisible()
  await expect(page.getByTestId('crisis-card')).toBeVisible()
  await expect(page.getByTestId('assistant-answer-text').last()).toContainText(
    'It sounds like you may be in danger right now',
  )

  const spoken = await page.evaluate(
    () => (window as unknown as { __leswaSpoken: number }).__leswaSpoken,
  )
  expect(spoken).toBe(0)
})

test('voice records, previews and sends a transcript', async ({ page }) => {
  await page.context().grantPermissions(['microphone'], {
    origin: 'http://127.0.0.1:4173',
  })
  await openAssistant(page)

  await page.getByTestId('assistant-voice').click()
  await expect(page.getByTestId('assistant-stop')).toBeVisible({ timeout: 15_000 })
  await page.waitForTimeout(600)
  await page.getByTestId('assistant-stop').click()

  await expect(page.getByTestId('assistant-transcript')).toBeVisible({ timeout: 15_000 })
  await expect(page.getByTestId('assistant-transcript')).toHaveValue('Mock transcription.')
  await page.getByTestId('assistant-send-transcript').click()
  await expect(page.getByTestId('assistant-answer-text').first()).toBeVisible()
})
