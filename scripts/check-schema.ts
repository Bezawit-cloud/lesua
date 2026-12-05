/**
 * Schema check without Docker or a running Postgres.
 *
 * PGlite is Postgres compiled to WASM. It applies the real migration and the
 * real seed, then asserts the shape. This is a validation of the SQL, not a
 * substitute for running against the Docker database.
 */
import { PGlite } from '@electric-sql/pglite'
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  parseVerifiedProviderFile,
  upsertVerifiedProviders,
} from '../apps/api/src/providers/verified.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const migrationsDir = path.join(root, 'db', 'migrations')
const seed = await readFile(path.join(root, 'db', 'seed.sql'), 'utf8')

const db = new PGlite()

const failures: string[] = []
function check(name: string, ok: boolean) {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}`)
  if (!ok) failures.push(name)
}

try {
  const migrations = (await readdir(migrationsDir))
    .filter((file) => file.endsWith('.sql'))
    .sort()
  for (const file of migrations) {
    await db.exec(await readFile(path.join(migrationsDir, file), 'utf8'))
    console.log(`applied ${file}`)
  }

  await db.exec(seed)
  console.log('applied seed.sql')

  // The confirmed contact records are part of the expected directory state.
  const verifiedRaw: unknown = JSON.parse(
    await readFile(path.join(root, 'db', 'providers.verified.json'), 'utf8'),
  )
  await upsertVerifiedProviders({ query: (sql, params) => db.query(sql, params), transaction: (fn) => fn({ query: (sql, params) => db.query(sql, params) }) } as never, parseVerifiedProviderFile(verifiedRaw))
  console.log('loaded db/providers.verified.json')

  const tables = await db.query<{ table_name: string }>(`
    select table_name from information_schema.tables
    where table_schema = 'public' and table_type = 'BASE TABLE'
    order by table_name
  `)
  const names = tables.rows.map((row) => row.table_name)
  const expected = [
    'audit_log',
    'blocks',
    'comments',
    'consent_records',
    'content_flags',
    'knowledge_cards',
    'knowledge_entries',
    'opportunities',
    'opportunity_flags',
    'opportunity_submissions',
    'partner_organizations',
    'posts',
    'providers',
    'reactions',
    'referrals',
    'reports',
    'saved_opportunities',
    'status_events',
    'users',
  ]
  check(`all ${expected.length} B4 tables exist`, expected.every((name) => names.includes(name)))

  const counts = await db.query<{
    providers: number
    reports: number
    referrals: number
    consents: number
    statuses: number
  }>(`
    select
      (select count(*)::int from providers) as providers,
      (select count(*)::int from reports) as reports,
      (select count(*)::int from referrals) as referrals,
      (select count(*)::int from consent_records) as consents,
      (select count(*)::int from status_events) as statuses
  `)
  const row = counts.rows[0]
  check('13 providers: the simulated recipient plus the 12 confirmed records', row.providers === 13)
  check('3 reports seeded', row.reports === 3)
  check('4 referrals seeded', row.referrals === 4)
  check('one consent per referral', row.consents === row.referrals)
  check('one status event per referral', row.statuses === row.referrals)

  const knowledge = await db.query<{
    count: number
    amharic: number
    english: number
    drafts: number
    unreviewed: number
    tiles: number
    bad_tiles: number
    with_digits: number
    empty: number
  }>(`
    select
      count(*)::int as count,
      count(*) filter (where language = 'am')::int as amharic,
      count(*) filter (where language = 'en')::int as english,
      count(*) filter (where status = 'draft')::int as drafts,
      count(*) filter (where reviewed_by is null and reviewed_on is null)::int as unreviewed,
      count(distinct topic_tile)::int as tiles,
      count(*) filter (where topic_tile is null or topic_tile not in
        ('understanding', 'rights', 'advice', 'finding_help', 'reporting', 'supporting')
      )::int as bad_tiles,
      count(*) filter (where
        (coalesce(title, '') || ' ' || body || ' ' ||
         coalesce(array_to_string(keywords, ' '), '') || ' ' ||
         coalesce(source, '')) ~ '[0-9]'
      )::int as with_digits,
      count(*) filter (where btrim(coalesce(title, '')) = '' or btrim(body) = '')::int as empty
    from knowledge_entries
  `)
  const knowledgeRow = knowledge.rows[0]
  check('50 starter knowledge entries seeded', knowledgeRow.count === 50)
  check(
    'starter knowledge has twenty-five Amharic and twenty-five English entries',
    knowledgeRow.amharic === 25 && knowledgeRow.english === 25,
  )
  check('every starter knowledge entry is a draft', knowledgeRow.drafts === 50)
  check('no starter knowledge entry is reviewed', knowledgeRow.unreviewed === 50)
  check('starter knowledge covers all six tiles', knowledgeRow.tiles === 6)
  check('every knowledge tile is valid', knowledgeRow.bad_tiles === 0)
  check('knowledge text has no digits or phone-like numbers', knowledgeRow.with_digits === 0)
  check('knowledge titles and bodies are not empty', knowledgeRow.empty === 0)

  const cards = await db.query<{
    count: number
    stories: number
    motivations: number
    am_stories: number
    en_stories: number
    am_motivations: number
    en_motivations: number
    draft_stories: number
    warnings: number
    missing_motivation: number
    empty: number
    banned: number
    missing_source: number
  }>(`
    select
      count(*)::int as count,
      count(*) filter (where kind = 'story')::int as stories,
      count(*) filter (where kind = 'motivation')::int as motivations,
      count(*) filter (where kind = 'story' and language = 'am')::int as am_stories,
      count(*) filter (where kind = 'story' and language = 'en')::int as en_stories,
      count(*) filter (where kind = 'motivation' and language = 'am')::int as am_motivations,
      count(*) filter (where kind = 'motivation' and language = 'en')::int as en_motivations,
      count(*) filter (where kind = 'story' and review_status = 'draft')::int as draft_stories,
      count(*) filter (where kind = 'story' and content_warning)::int as warnings,
      count(*) filter (where kind <> 'motivation' and (source_url is null or source_url not like 'http%'))::int as missing_source,
      count(*) filter (where kind = 'story' and motivation_id is null)::int as missing_motivation,
      count(*) filter (where btrim(coalesce(card_text, '')) = '')::int as empty,
      count(*) filter (where
        position('97%' in coalesce(card_text, '') || ' ' || coalesce(detail_text, '')) > 0
        or position('13 girls' in coalesce(card_text, '') || ' ' || coalesce(detail_text, '')) > 0
        or position('7711' in coalesce(card_text, '') || ' ' || coalesce(detail_text, '')) > 0
        or position('6388' in coalesce(card_text, '') || ' ' || coalesce(detail_text, '')) > 0
        or position('8044' in coalesce(card_text, '') || ' ' || coalesce(detail_text, '')) > 0
        or position('7200' in coalesce(card_text, '') || ' ' || coalesce(detail_text, '')) > 0
        or position('The last sentence' in coalesce(card_text, '') || ' ' || coalesce(detail_text, '')) > 0
        or position('97 በመቶ' in coalesce(card_text, '') || ' ' || coalesce(detail_text, '')) > 0
        or position('13 ልጃገረዶች' in coalesce(card_text, '') || ' ' || coalesce(detail_text, '')) > 0
        or position('የካርዱ የመጨረሻ' in coalesce(card_text, '') || ' ' || coalesce(detail_text, '')) > 0
      )::int as banned
    from knowledge_cards
  `)
  const cardsRow = cards.rows[0]
  check('22 Binawkew rows seeded', cardsRow.count === 22)
  check('six story rows seeded', cardsRow.stories === 6)
  check('six motivation lines seeded', cardsRow.motivations === 6)
  check(
    'three story cards and three motivation lines per language',
    cardsRow.am_stories === 3 &&
      cardsRow.en_stories === 3 &&
      cardsRow.am_motivations === 3 &&
      cardsRow.en_motivations === 3,
  )
  check('every story row is a draft', cardsRow.draft_stories === 6)
  check('no content warnings are seeded', cardsRow.warnings === 0)
  check('every shipped card has a source URL', cardsRow.missing_source === 0)
  check('every story card has a motivation line', cardsRow.missing_motivation === 0)
  check('every card has card text', cardsRow.empty === 0)
  check('removed or unverified text is absent from cards', cardsRow.banned === 0)

  const opportunities = await db.query<{
    total: number
    samples: number
    approved: number
    visible: number
    jobs: number
    education: number
    training: number
    entrepreneurship: number
    fees: number
    no_degree: number
    expired: number
    with_url: number
    with_partner: number
    missing_bilingual: number
    bad_text: number
  }>(`
    select
      count(*)::int as total,
      count(*) filter (where is_sample)::int as samples,
      count(*) filter (where status = 'approved')::int as approved,
      count(*) filter (where deadline is null or deadline >= current_date)::int as visible,
      count(*) filter (where category = 'job')::int as jobs,
      count(*) filter (where category = 'education')::int as education,
      count(*) filter (where category = 'training')::int as training,
      count(*) filter (where category = 'entrepreneurship')::int as entrepreneurship,
      count(*) filter (where charges_fee)::int as fees,
      count(*) filter (where education_required = 'none')::int as no_degree,
      count(*) filter (where deadline < current_date)::int as expired,
      count(*) filter (where btrim(coalesce(apply_url, '')) <> '')::int as with_url,
      count(*) filter (where partner_id is not null)::int as with_partner,
      count(*) filter (where
        btrim(coalesce(title_am, '')) = '' or btrim(coalesce(title_en, '')) = ''
        or btrim(coalesce(organization_am, '')) = '' or btrim(coalesce(organization_en, '')) = ''
        or btrim(coalesce(description_am, '')) = '' or btrim(coalesce(description_en, '')) = ''
      )::int as missing_bilingual,
      count(*) filter (where
        (coalesce(title, '') || ' ' || coalesce(description, '') || ' ' ||
         coalesce(title_am, '') || ' ' || coalesce(description_am, '') || ' ' ||
         coalesce(organization, '') || ' ' || coalesce(organization_am, ''))
        ~ '(https?://|www\\.|[0-9]{3,})'
      )::int as bad_text
    from opportunities
  `)
  const oppsRow = opportunities.rows[0]
  check('12 synthetic opportunities seeded', oppsRow.total === 12)
  check('every opportunity is a sample', oppsRow.samples === 12)
  check('every opportunity is approved', oppsRow.approved === 12)
  check('one opportunity is expired and eleven are visible', oppsRow.expired === 1 && oppsRow.visible === 11)
  check(
    'opportunities mix six jobs, two education, two training and two entrepreneurship',
    oppsRow.jobs === 6 &&
      oppsRow.education === 2 &&
      oppsRow.training === 2 &&
      oppsRow.entrepreneurship === 2,
  )
  check('one opportunity charges a fee', oppsRow.fees === 1)
  check('at least one opportunity needs no degree', oppsRow.no_degree >= 1)
  check('opportunities have no application URLs', oppsRow.with_url === 0)
  check('no opportunity is linked to a partner', oppsRow.with_partner === 0)
  check('every opportunity has bilingual text', oppsRow.missing_bilingual === 0)
  check('opportunity text has no URLs or phone-like numbers', oppsRow.bad_text === 0)

  const partners = await db.query<{ count: number; none: number; linked: number }>(`
    select
      (select count(*)::int from partner_organizations) as count,
      (select count(*)::int from partner_organizations
        where is_hackathon_partner and relationship_with_leswa = 'none' and website is null) as none,
      (select count(*)::int from opportunities where partner_id is not null) as linked
  `)
  const partnerRow = partners.rows[0]
  check('six hackathon partners seeded with no relationship', partnerRow.count === 6 && partnerRow.none === 6)
  check('no partner is used as a listing source', partnerRow.linked === 0)

  const submissions = await db.query<{
    total: number
    pending: number
    no_identity: number
    approved: number
    rejected: number
    published: number
  }>(`
    select
      count(*)::int as total,
      count(*) filter (where status = 'pending')::int as pending,
      count(*) filter (where submitted_by is null)::int as no_identity,
      count(*) filter (where status = 'approved')::int as approved,
      count(*) filter (where status = 'rejected')::int as rejected,
      count(*) filter (where published_opportunity_id is not null)::int as published
    from opportunity_submissions
  `)
  const submissionRow = submissions.rows[0]
  check(
    'one pending synthetic submission seeded',
    submissionRow.total === 1 && submissionRow.pending === 1,
  )
  check('the submission has no account identity', submissionRow.no_identity === 1)
  check(
    'a pending submission is never published',
    submissionRow.approved === 0 && submissionRow.rejected === 0 && submissionRow.published === 0,
  )

  const unpublished = await db.query<{ count: number }>(
    `select count(*)::int as count from opportunities where title = 'Sample Community Role'`,
  )
  check('the pending submission has no published listing', unpublished.rows[0].count === 0)

  const openFlags = await db.query<{ count: number }>(
    `select count(*)::int as count from opportunity_flags where status = 'open'`,
  )
  check('no opportunity flags are seeded', openFlags.rows[0].count === 0)

  const community = await db.query<{
    posts: number
    experiences: number
    questions: number
    comments: number
    users: number
    bad_users: number
    bad_posts: number
    flags: number
  }>(`
    select
      (select count(*)::int from posts where status = 'visible') as posts,
      (select count(*)::int from posts where status = 'visible' and type = 'experience') as experiences,
      (select count(*)::int from posts where status = 'visible' and type = 'question') as questions,
      (select count(*)::int from comments where status = 'visible') as comments,
      (select count(*)::int from users) as users,
      (select count(*)::int from users
        where tg_hash not like 'demo-hash-%'
           or pseudonym not like 'Example member %') as bad_users,
      (select count(*)::int from posts
        where status = 'visible'
          and (btrim(coalesce(body_am, '')) = '' or btrim(coalesce(body_en, '')) = '')) as bad_posts,
      (select count(*)::int from content_flags) as flags
  `)
  const communityRow = community.rows[0]
  check('10 visible community posts seeded', communityRow.posts === 10)
  check(
    'community has six experiences and four questions',
    communityRow.experiences === 6 && communityRow.questions === 4,
  )
  check('eight visible community replies seeded', communityRow.comments === 8)
  check('six synthetic example members seeded', communityRow.users === 6)
  check('all community members use fake hashes and example pseudonyms', communityRow.bad_users === 0)
  check('every community post has Amharic and English text', communityRow.bad_posts === 0)
  check('no content flags are seeded', communityRow.flags === 0)

  const phoneRecords = await db.query<{ phones: string[]; with_date: number; missing_how: number; banned: number }>(`
    select
      array_agg(phone order by phone) as phones,
      count(*) filter (where verified_on is not null)::int as with_date,
      count(*) filter (where phone is not null and btrim(coalesce(verified_how,'')) = '')::int as missing_how,
      count(*) filter (where
        position('5508783' in coalesce(phone,'')) > 0
        or position('5508759' in coalesce(phone,'')) > 0
        or position('116672290' in coalesce(phone,'')) > 0
        or position('7200' in coalesce(phone,'')) > 0
        or position('6388' in coalesce(phone,'')) > 0
        or position('5508394' in coalesce(phone,'')) > 0
      )::int as banned
    from providers
    where phone is not null
  `)
  const phoneRow = phoneRecords.rows[0]
  check(
    'the only provider numbers are 991, 907, 7711 and 8797',
    JSON.stringify([...new Set(phoneRow.phones ?? [])].sort()) === JSON.stringify(['7711', '8797', '907', '991']),
  )
  check('no provider stores a confirmation date', phoneRow.with_date === 0)
  check('every provider number carries verified_how', phoneRow.missing_how === 0)
  check('no candidate or excluded number is stored', phoneRow.banned === 0)

  const crisisColumn = await db.query<{ count: number }>(`
    select count(*)::int as count from information_schema.columns
    where table_schema = 'public' and table_name = 'providers'
      and column_name = 'crisis_card' and data_type = 'boolean'
  `)
  check('providers has a crisis_card boolean column', crisisColumn.rows[0].count === 1)

  const crisisRows = await db.query<{ phones: string[] }>(`
    select array_agg(phone order by phone) as phones from providers where crisis_card = true
  `)
  check(
    'the crisis card carries exactly 991, 907 and 7711',
    JSON.stringify(crisisRows.rows[0].phones ?? []) === JSON.stringify(['7711', '907', '991']),
  )

  const simulatedRecipient = await db.query<{
    count: number
    accepts: boolean
    no_phone: boolean
    unverified: boolean
  }>(`
    select count(*)::int as count,
           coalesce(bool_and(accepts_referrals), false) as accepts,
           coalesce(bool_and(phone is null), false) as no_phone,
           coalesce(bool_and(verified_on is null), false) as unverified
      from providers
     where name = 'Simulated Recipient (demo)'
  `)
  const simulatedRow = simulatedRecipient.rows[0]
  check(
    'exactly one simulated recipient, accepting and unverified with no phone',
    simulatedRow.count === 1 && simulatedRow.accepts && simulatedRow.no_phone && simulatedRow.unverified,
  )

  const reportUserId = await db.query<{ count: number }>(`
    select count(*)::int as count from information_schema.columns
    where table_schema = 'public' and table_name = 'reports' and column_name = 'user_id'
  `)
  check('reports has no user_id column', reportUserId.rows[0].count === 0)

  const reportTimestamps = await db.query<{ count: number }>(`
    select count(*)::int as count from information_schema.columns
    where table_schema = 'public'
      and table_name in ('reports', 'referrals', 'consent_records', 'status_events', 'audit_log')
      and data_type like 'timestamp%'
  `)
  check('report tables store days, not clock times', reportTimestamps.rows[0].count === 0)

  const payloads = await db.query<{ bad: number }>(`
    select count(*)::int as bad from referrals where payload_enc is not null
  `)
  check('no encrypted payload in the seed', payloads.rows[0].bad === 0)

  const consentMatch = await db.query<{ bad: number }>(`
    select count(*)::int as bad
    from consent_records c
    join referrals r on r.id = c.referral_id
    where c.fields_consented <> r.fields_shared
  `)
  check('consent fields match shared fields', consentMatch.rows[0].bad === 0)

  const simulated = await db.query<{ bad: number }>(`
    select count(*)::int as bad from reports where not is_simulated
  `)
  check('every report is marked simulated', simulated.rows[0].bad === 0)

  const orphans = await db.query<{ bad: number }>(`
    select count(*)::int as bad
    from referrals r
    left join reports rep on rep.id = r.report_id
    left join providers p on p.id = r.destination_id
    where rep.id is null or p.id is null
  `)
  check('every referral joins a report and a provider', orphans.rows[0].bad === 0)

  const rls = await db.query<{ count: number }>(`
    select count(*)::int as count
    from pg_tables
    where schemaname = 'public' and not rowsecurity
  `)
  check('row level security is enabled on every public table', rls.rows[0].count === 0)
} catch (error) {
  console.error(`schema check failed: ${error instanceof Error ? error.message : String(error)}`)
  failures.push('sql execution')
} finally {
  await db.close()
}

if (failures.length > 0) {
  console.error(`\n${failures.length} check(s) failed`)
  process.exit(1)
}

console.log('\nschema check passed')
