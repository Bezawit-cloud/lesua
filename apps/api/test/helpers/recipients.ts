import type { TestDb } from './pglite.js'

/**
 * Accepting test recipients for reporting tests. The production seed has only
 * the simulated recipient, so these are created per test database. They carry
 * no phone number and no confirmation record, so they never reach the directory
 * or the crisis card.
 */
export const TEST_RECIPIENTS = {
  legal: '11111111-1111-4111-8111-111111111111',
  psychosocial: '22222222-2222-4222-8222-222222222222',
  medical: '33333333-3333-4333-8333-333333333333',
  protection: '44444444-4444-4444-8444-444444444444',
  second: '77777777-7777-4777-8777-777777777777',
} as const

export async function seedTestRecipients(db: TestDb): Promise<void> {
  for (const [key, id] of Object.entries(TEST_RECIPIENTS)) {
    await db.query(
      `insert into providers
         (id, name, category, description, services, languages, phone, website, hours,
          public_location, city, accepts_referrals, verified_on, verified_how, is_active)
       values ($1, $2, array['legal','medical','psychosocial','protection'],
          '{"am":"የሙከራ ተቀባይ።","en":"Test recipient for automated tests."}'::jsonb,
          array['support_request'], array['am','en'], null, null, null, null,
          'Addis Ababa', true, null, null, true)
       on conflict (id) do nothing`,
      [id, `Test recipient (${key})`],
    )
  }
}
