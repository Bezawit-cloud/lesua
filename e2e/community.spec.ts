import { expect, test, type Page } from '@playwright/test'

const ADMIN_EMAIL = 'admin@example.invalid'
const ADMIN_PASSWORD = 'leswa-e2e-admin'
const SEED_QUESTION = 'f2000000-0000-4000-8000-000000000007'

async function seedApp(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('leswa.onboarded', '1')
    localStorage.setItem('leswa.language', 'en')
  })
}

async function openSection(page: Page, section: 'kagatemegn' | 'amakirgni') {
  await page.goto('/?demo=full')
  await expect(page.getByTestId('full-home')).toBeVisible()
  await page.getByTestId(`home-community-${section}`).click()
  await expect(page.getByTestId('community')).toHaveAttribute(
    'data-section',
    section === 'kagatemegn' ? 'experience' : 'question',
  )
}

async function writeInSheet(page: Page, text: string) {
  await page.getByTestId('community-new-post').click()
  await expect(page.getByTestId('community-composer-sheet')).toBeVisible()
  await page.getByTestId('community-composer').fill(text)
  await page.getByTestId('community-post-submit').click()
  await expect(page.getByTestId('community-composer-sheet')).toHaveCount(0)
}

test('Home shows Community with one intro and both sections visible', async ({ page }) => {
  await seedApp(page)
  await page.goto('/?demo=full')
  await expect(page.getByTestId('full-home')).toBeVisible()

  await expect(page.getByRole('heading', { name: 'Community' })).toBeVisible()
  await expect(
    page.getByText('Share your experiences, ask questions, and learn from different perspectives.'),
  ).toHaveCount(1)
  await expect(page.getByTestId('home-community-kagatemegn')).toHaveText('Kagatemegn')
  await expect(page.getByTestId('home-community-amakirgni')).toHaveText('Amakirgni')
  await expect(page.getByTestId('community-new-post')).toHaveCount(0)
})

test('Kagatemegn opens directly with its intro, stories and plus, and no comments or reactions', async ({
  page,
}) => {
  await seedApp(page)
  await openSection(page, 'kagatemegn')

  await expect(
    page.getByText('Every story has something to share. Tell us about your experiences, funny moments, and life lessons.'),
  ).toBeVisible()
  await expect(page.getByTestId('community-topics')).toHaveCount(0)
  await expect(page.getByTestId('community-synthetic-label')).toHaveCount(0)
  await expect(page.getByTestId('community-banner')).toHaveText(
    'You can share an example experience or question. Do not include names, phone numbers or addresses.',
  )
  await expect(page.getByTestId('community-post')).toHaveCount(6)
  await expect(page.getByTestId('community-new-post')).toBeVisible()
  await expect(page.locator('[data-testid^="community-comments-toggle-"]')).toHaveCount(0)
  await expect(page.locator('[data-testid^="community-react-"]')).toHaveCount(0)
})

test('Amakirgni opens directly with its intro, questions, two reactions and comments', async ({
  page,
}) => {
  await seedApp(page)
  await openSection(page, 'amakirgni')

  await expect(
    page.getByText('Have something on your mind? Ask questions, share your thoughts, and hear different perspectives.'),
  ).toBeVisible()
  await expect(page.getByTestId('community-pinned-note')).toHaveText(
    'Advice from other women is not medical, legal or professional advice.',
  )
  await expect(page.getByTestId('community-post')).toHaveCount(4)
  await expect(page.getByTestId('community-new-post')).toBeVisible()
  await expect(page.locator('[data-testid^="community-comments-toggle-"]')).toHaveCount(4)
  await expect(page.locator('[data-testid^="community-react-"]')).toHaveCount(8)
  await expect(page.getByTestId(`community-react-hear_you-${SEED_QUESTION}`)).toHaveText('💛')
  await expect(page.getByTestId(`community-react-thank_you-${SEED_QUESTION}`)).toHaveText('🙏')
  await expect(page.getByTestId('community-synthetic-label')).toHaveCount(0)
  await expect(page.getByTestId('community-reply')).toHaveCount(0)

  await page.getByTestId(`community-comments-toggle-${SEED_QUESTION}`).click()
  await expect(page.getByTestId('community-reply')).toHaveCount(2)
  await expect(page.getByTestId(`community-comment-input-${SEED_QUESTION}`)).toBeVisible()
})

test('a post is saved in the section whose plus button was used', async ({ page }) => {
  await seedApp(page)
  await openSection(page, 'kagatemegn')
  await writeInSheet(page, 'A new synthetic story for Kagatemegn.')
  await expect(page.getByTestId('community-post')).toHaveCount(7)
  const story = page.getByTestId('community-post').filter({ hasText: 'A new synthetic story for Kagatemegn.' })
  await story.getByTestId(/^community-menu-post-/).click()
  await story.getByTestId(/^community-delete-post-/).click()
  await expect(page.getByTestId('community-post')).toHaveCount(6)

  await page.getByTestId('community-back').click()
  await openSection(page, 'amakirgni')
  await writeInSheet(page, 'A new synthetic question for Amakirgni?')
  await expect(page.getByTestId('community-post')).toHaveCount(5)
  const question = page.getByTestId('community-post').filter({ hasText: 'A new synthetic question for Amakirgni?' })
  await expect(question).toHaveCount(1)

  await page.getByTestId('community-back').click()
  await openSection(page, 'kagatemegn')
  await expect(page.getByTestId('community-post')).toHaveCount(6)
  await page.getByTestId('community-back').click()
  await openSection(page, 'amakirgni')
  const own = page.getByTestId('community-post').filter({ hasText: 'A new synthetic question for Amakirgni?' })
  await own.getByTestId(/^community-menu-post-/).click()
  await own.getByTestId(/^community-delete-post-/).click()
  await expect(page.getByTestId('community-post')).toHaveCount(4)
})

test('the author can turn comments off and on, and others see it closed', async ({ page }) => {
  await seedApp(page)
  await openSection(page, 'amakirgni')
  await writeInSheet(page, 'A synthetic question about comment switches?')
  const own = page.getByTestId('community-post').filter({ hasText: 'A synthetic question about comment switches?' })
  await own.getByTestId(/^community-comments-toggle-/).click()
  await own.getByTestId(/^community-comments-switch-/).click()
  await expect(own.getByTestId(/^community-comments-off-/)).toBeVisible()
  await expect(own.getByTestId(/^community-comment-input-/)).toHaveCount(0)

  await own.getByTestId(/^community-comments-switch-/).click()
  await expect(own.getByTestId(/^community-comment-input-/)).toBeVisible()

  await own.getByTestId(/^community-menu-post-/).click()
  await own.getByTestId(/^community-delete-post-/).click()
  await expect(page.getByTestId('community-post')).toHaveCount(4)
})

test('a comment can be added and deleted on an Amakirgni post', async ({ page }) => {
  await seedApp(page)
  await openSection(page, 'amakirgni')
  await page.getByTestId(`community-comments-toggle-${SEED_QUESTION}`).click()
  await page.getByTestId(`community-comment-input-${SEED_QUESTION}`).fill('A gentle synthetic comment.')
  await page.getByTestId(`community-comment-submit-${SEED_QUESTION}`).click()
  await expect(page.getByTestId('community-reply')).toHaveCount(3)

  const own = page.getByTestId('community-reply').filter({ hasText: 'A gentle synthetic comment.' })
  await own.getByTestId(/^community-menu-reply-/).click()
  await own.getByTestId(/^community-delete-reply-/).click()
  await expect(page.getByTestId('community-reply')).toHaveCount(2)
})

test('a member can report an inappropriate comment', async ({ page }) => {
  await seedApp(page)
  await openSection(page, 'amakirgni')
  await page.getByTestId(`community-comments-toggle-${SEED_QUESTION}`).click()
  const reply = page.getByTestId('community-reply').first()
  const replyId = await reply.getAttribute('data-reply-id')
  if (!replyId) throw new Error('reply id missing')
  await page.getByTestId(`community-menu-reply-${replyId}`).click()
  await page.getByTestId(`community-report-reply-${replyId}`).click()
  await expect(page.getByTestId('community-report-dialog')).toBeVisible()
  await page.getByTestId('community-reason-victim_blaming').click()
  await page.getByTestId('community-report-send').click()
  await expect(page.getByTestId('community-report-thanks')).toHaveText(
    'Thank you. Demo: nothing is sent to anyone outside this simulation.',
  )
})

test('reactions can be chosen, changed and cleared, and persist across reloads', async ({
  page,
}) => {
  await seedApp(page)
  await openSection(page, 'amakirgni')
  const hear = page.getByTestId(`community-react-hear_you-${SEED_QUESTION}`)
  const thank = page.getByTestId(`community-react-thank_you-${SEED_QUESTION}`)

  await hear.click()
  await expect(hear).toHaveAttribute('aria-pressed', 'true')
  await thank.click()
  await expect(thank).toHaveAttribute('aria-pressed', 'true')
  await expect(hear).toHaveAttribute('aria-pressed', 'false')

  await page.reload()
  await page.getByTestId('home-community-amakirgni').click()
  await expect(page.getByTestId(`community-react-thank_you-${SEED_QUESTION}`)).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  await page.getByTestId(`community-react-thank_you-${SEED_QUESTION}`).click()
  await expect(page.getByTestId(`community-react-thank_you-${SEED_QUESTION}`)).toHaveAttribute(
    'aria-pressed',
    'false',
  )
})

test('blocking a commenter hides their reply across reloads', async ({ page }) => {
  await seedApp(page)
  await openSection(page, 'amakirgni')
  await page.getByTestId(`community-comments-toggle-${SEED_QUESTION}`).click()

  const reply = page.getByTestId('community-reply').first()
  const replyId = await reply.getAttribute('data-reply-id')
  if (!replyId) throw new Error('reply id missing')
  await page.getByTestId(`community-menu-reply-${replyId}`).click()
  await page.getByTestId(`community-block-reply-${replyId}`).click()
  await expect(page.locator(`[data-reply-id="${replyId}"]`)).toHaveCount(0)

  await page.reload()
  await page.getByTestId('home-community-amakirgni').click()
  await page.getByTestId(`community-comments-toggle-${SEED_QUESTION}`).click()
  await expect(page.locator(`[data-reply-id="${replyId}"]`)).toHaveCount(0)
})

test('hide and block posts, then unblock from Profile', async ({ page }) => {
  await seedApp(page)
  await openSection(page, 'kagatemegn')

  const hidden = page.getByTestId('community-post').first()
  const hiddenId = await hidden.getAttribute('data-post-id')
  if (!hiddenId) throw new Error('post id missing')
  await page.getByTestId(`community-menu-post-${hiddenId}`).click()
  await page.getByTestId(`community-hide-post-${hiddenId}`).click()
  await expect(page.locator(`[data-post-id="${hiddenId}"]`)).toHaveCount(0)
  await expect(page.getByTestId('community-post')).toHaveCount(5)

  await page.reload()
  await page.getByTestId('home-community-kagatemegn').click()
  await expect(page.locator(`[data-post-id="${hiddenId}"]`)).toHaveCount(0)
  await expect(page.getByTestId('community-post')).toHaveCount(5)

  const blockTarget = page.getByTestId('community-post').first()
  const blockPostId = await blockTarget.getAttribute('data-post-id')
  const blockedAuthor = await blockTarget.getAttribute('data-author-id')
  if (!blockPostId || !blockedAuthor) throw new Error('post author missing')
  await page.getByTestId(`community-menu-post-${blockPostId}`).click()
  await page.getByTestId(`community-block-post-${blockPostId}`).click()
  await expect(page.locator(`[data-author-id="${blockedAuthor}"]`)).toHaveCount(0)

  await page.getByTestId('community-back').click()
  await page.getByTestId('home-profile').click()
  await expect(page.getByTestId('profile-blocked-list')).toContainText('Example member')
  await page.locator('[data-testid^="profile-unblock-"]').first().click()
})

test('a reported post reaches the admin inbox and can be dismissed', async ({ page }) => {
  await seedApp(page)
  await openSection(page, 'kagatemegn')
  const reportPost = page.getByTestId('community-post').first()
  const reportPostId = await reportPost.getAttribute('data-post-id')
  if (!reportPostId) throw new Error('report post id missing')
  await page.getByTestId(`community-menu-post-${reportPostId}`).click()
  await page.getByTestId(`community-report-post-${reportPostId}`).click()
  await expect(page.getByTestId('community-report-dialog')).toBeVisible()
  await page.getByTestId('community-reason-harassment_threats').click()
  await page.getByTestId('community-report-send').click()
  await expect(page.getByTestId('community-report-thanks')).toHaveText(
    'Thank you. Demo: nothing is sent to anyone outside this simulation.',
  )

  await page.goto('/admin')
  await page.getByTestId('admin-email').fill(ADMIN_EMAIL)
  await page.getByTestId('admin-password').fill(ADMIN_PASSWORD)
  await page.getByTestId('admin-login').click()
  await expect(page.getByTestId('admin-inbox')).toBeVisible()
  await page.getByTestId('admin-view-flags').click()
  await expect(page.getByTestId('admin-flags')).toContainText(
    'Demo moderation on synthetic content.',
  )
  await expect(page.getByTestId('admin-flag-reason').filter({ hasText: 'Harassment or threats' })).toHaveCount(1)

  const open = await page.getByTestId('admin-flag-row').count()
  for (let index = 0; index < open; index += 1) {
    await page.getByTestId('admin-flag-dismiss').first().click()
  }
  await expect(page.getByTestId('admin-flagsEmpty')).toBeVisible()
})
