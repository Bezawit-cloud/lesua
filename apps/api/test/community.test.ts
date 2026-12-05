import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import bcrypt from 'bcryptjs'
import type { Hono } from 'hono'
import { createApp } from '../src/app.js'
import type { Db } from '../src/db.js'
import { createTestDb, type TestDb } from './helpers/pglite.js'

const ADMIN_EMAIL = 'admin@example.invalid'
const ADMIN_PASSWORD = 'community-admin-password'
const REPORT_KEY = Buffer.alloc(32, 33)
const POST_EXPERIENCE = 'f2000000-0000-4000-8000-000000000001'
const POST_QUESTION = 'f2000000-0000-4000-8000-000000000007'
const POST_USER_FIVE = 'f2000000-0000-4000-8000-000000000005'
const POST_USER_SIX = 'f2000000-0000-4000-8000-000000000006'
const SEED_CASE = 'LESUA-DEMO-001'
const PHONE = '0911000300'

let db: TestDb
let app: Hono
let adminHash: string

beforeEach(async () => {
  db = await createTestDb({ seed: true })
  adminHash = adminHash ?? (await bcrypt.hash(ADMIN_PASSWORD, 4))
  app = createApp({
    db,
    webDist: '/nonexistent',
    reportKey: REPORT_KEY,
    adminEmail: ADMIN_EMAIL,
    adminPasswordHash: adminHash,
    adminSessionSecret: Buffer.alloc(32, 9),
    pinHashRounds: 4,
    clock: () => new Date('2026-12-03T12:00:00Z'),
    rateLimit: false,
  })
})

afterEach(async () => {
  await db.close()
})

async function postJson(
  path: string,
  body: unknown,
  headers: Record<string, string> = {},
): Promise<Response> {
  return app.request(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })
}

async function login(): Promise<string> {
  const response = await postJson('/admin/login', {
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
  })
  const cookie = response.headers.get('set-cookie')
  if (!cookie) throw new Error(`login failed with ${response.status}`)
  return cookie.split(';')[0]
}

async function flag(targetType: 'post' | 'comment' | 'user', targetId: string, reason: string) {
  return postJson('/flags', { target_type: targetType, target_id: targetId, reason })
}

describe('read-only community API', () => {
  it('returns visible posts and replies without a session and never leaks tg_hash', async () => {
    const response = await app.request('/posts')
    expect(response.status).toBe(200)
    const body = (await response.json()) as {
      posts: Array<{
        type: string
        body: string
        author: { id: string; pseudonym: string }
        replies: Array<{ body: string; author: { pseudonym: string } }>
      }>
    }
    expect(body.posts).toHaveLength(10)
    expect(body.posts.filter((post) => post.type === 'experience')).toHaveLength(6)
    expect(body.posts.filter((post) => post.type === 'question')).toHaveLength(4)
    expect(JSON.stringify(body)).not.toContain('demo-hash')
    expect(body.posts.every((post) => post.author.pseudonym.startsWith('Example member'))).toBe(
      true,
    )
    expect(body.posts.every((post) => post.body.length > 0)).toBe(true)

    const questions = await app.request('/posts?type=question&lang=en')
    const questionBody = (await questions.json()) as {
      posts: Array<{ replies: Array<{ body: string; author: { pseudonym: string } }> }>
    }
    expect(questionBody.posts).toHaveLength(4)
    expect(questionBody.posts.every((post) => post.replies.length === 2)).toBe(true)
    expect(
      questionBody.posts.every((post) =>
        post.replies.every((reply) => reply.author.pseudonym.startsWith('Example member')),
      ),
    ).toBe(true)
    expect(JSON.stringify(questionBody)).toContain('How do you take care of yourself')
  })

  it('has no write routes for comments, reactions, blocks or users', async () => {
    for (const path of ['/comments', '/reactions', '/blocks', '/users']) {
      for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
        const response = await app.request(path, { method })
        expect([404, 405]).toContain(response.status)
      }
    }
  })

  it('posts, comments and deletes only its own demo content', async () => {
    const token = 'device-token-abcdefghijklmnop'
    const headers = {
      'content-type': 'application/json',
      'x-leswa-community': token,
    }

    const post = await app.request('/posts', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        type: 'experience',
        body: 'A new synthetic experience from this device.',
        language: 'en',
      }),
    })
    expect(post.status).toBe(201)
    const postBody = (await post.json()) as { id: string }

    const list = await app.request('/posts?type=experience&lang=en', { headers })
    const listBody = (await list.json()) as {
      posts: Array<{ id: string; author: { pseudonym: string }; can_delete: boolean }>
    }
    const created = listBody.posts.find((item) => item.id === postBody.id)
    expect(created?.can_delete).toBe(true)
    expect(created?.author.pseudonym).toMatch(/^Example member /)

    const anonymous = await app.request('/posts?type=experience&lang=en')
    const anonymousBody = (await anonymous.json()) as {
      posts: Array<{ id: string; can_delete: boolean }>
    }
    expect(anonymousBody.posts.find((item) => item.id === postBody.id)?.can_delete).toBe(false)

    const comment = await app.request(`/posts/${POST_QUESTION}/comments`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ body: 'A gentle synthetic comment.', language: 'en' }),
    })
    expect(comment.status).toBe(201)
    const commentBody = (await comment.json()) as { id: string }

    const withComment = await app.request('/posts?type=question&lang=en', { headers })
    const withCommentBody = (await withComment.json()) as {
      posts: Array<{
        replies: Array<{ id: string; can_delete: boolean; author: { pseudonym: string } }>
      }>
    }
    const reply = withCommentBody.posts
      .flatMap((item) => item.replies)
      .find((item) => item.id === commentBody.id)
    expect(reply?.can_delete).toBe(true)

    const otherDevice = await app.request(`/posts/${postBody.id}`, {
      method: 'DELETE',
      headers: { 'x-leswa-community': 'another-device-token-12345' },
    })
    expect(otherDevice.status).toBe(404)

    const deletePost = await app.request(`/posts/${postBody.id}`, {
      method: 'DELETE',
      headers: { 'x-leswa-community': token },
    })
    expect(deletePost.status).toBe(200)
    const deleteComment = await app.request(`/comments/${commentBody.id}`, {
      method: 'DELETE',
      headers: { 'x-leswa-community': token },
    })
    expect(deleteComment.status).toBe(200)

    const after = await app.request('/posts?type=experience&lang=en')
    const afterBody = (await after.json()) as { posts: Array<{ id: string }> }
    expect(afterBody.posts.some((item) => item.id === postBody.id)).toBe(false)
  })

  it('rejects contact details and holds crisis content without publishing it', async () => {
    const token = 'device-token-abcdefghijklmnop'
    const headers = {
      'content-type': 'application/json',
      'x-leswa-community': token,
    }

    const phone = await app.request('/posts', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        type: 'experience',
        body: `Call me on ${PHONE}`,
        language: 'en',
      }),
    })
    expect(phone.status).toBe(400)

    const dangerous = await app.request('/posts', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        type: 'experience',
        body: 'He is going to kill me',
        language: 'en',
      }),
    })
    expect(dangerous.status).toBe(200)
    expect(((await dangerous.json()) as { held: boolean }).held).toBe(true)

    const stored = await db.query<{ count: number }>(
      `select count(*)::int as count from posts where body like '%kill me%'`,
    )
    expect(stored.rows[0].count).toBe(0)
  })

  it('flags a target with NULL reporter and rejects invalid or duplicate flags', async () => {
    const first = await flag('post', POST_EXPERIENCE, 'harassment_threats')
    expect(first.status).toBe(201)
    const stored = await db.query<{
      reporter_id: string | null
      target_type: string
      reason: string
      status: string
    }>('select reporter_id, target_type, reason, status from content_flags')
    expect(stored.rows).toEqual([
      {
        reporter_id: null,
        target_type: 'post',
        reason: 'harassment_threats',
        status: 'open',
      },
    ])

    const duplicate = await flag('post', POST_EXPERIENCE, 'harassment_threats')
    expect(duplicate.status).toBe(409)

    const invalidReason = await flag('post', POST_EXPERIENCE, 'not-a-reason')
    expect(invalidReason.status).toBe(400)

    const missing = await flag(
      'post',
      'ffffffff-ffff-4fff-8fff-ffffffffffff',
      'other',
    )
    expect(missing.status).toBe(404)
  })

  it('does not log the flag reason, target or body', async () => {
    const marker = 'FLAG-REASON-MARKER-DO-NOT-LOG'
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {})
    try {
      // The marker is an invalid reason, but it must still not appear in logs.
      const response = await flag('post', POST_EXPERIENCE, marker)
      expect(response.status).toBe(400)
      const logged = spy.mock.calls.map((args) => args.map(String).join(' ')).join('\n')
      expect(logged).not.toContain(marker)
      expect(logged).not.toContain(POST_EXPERIENCE)
    } finally {
      spy.mockRestore()
    }
  })

  it('rate limits /flags', async () => {
    const limited = createApp({
      db,
      webDist: '/nonexistent',
      reportKey: REPORT_KEY,
      rateLimit: { limit: 1, windowMs: 60_000 },
      clock: () => new Date('2026-12-03T12:00:00Z'),
    })
    const first = await limited.request('/flags', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        target_type: 'post',
        target_id: POST_EXPERIENCE,
        reason: 'other',
      }),
    })
    expect([201, 409]).toContain(first.status)
    const second = await limited.request('/flags', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        target_type: 'comment',
        target_id: 'f3000000-0000-4000-8000-000000000001',
        reason: 'other',
      }),
    })
    expect(second.status).toBe(429)
  })
})

describe('community moderation', () => {
  it('requires an admin session for flags', async () => {
    const response = await app.request('/admin/flags')
    expect(response.status).toBe(401)
  })

  it('dismisses, warns, restricts and removes with audit rows', async () => {
    await flag('post', POST_EXPERIENCE, 'other')
    await flag('post', 'f2000000-0000-4000-8000-000000000002', 'harassment_threats')
    await flag('post', POST_USER_FIVE, 'victim_blaming')
    await flag('post', POST_USER_SIX, 'pressure_to_stay')

    const cookie = await login()
    const list = await app.request('/admin/flags', { headers: { cookie } })
    expect(list.status).toBe(200)
    const listBody = (await list.json()) as {
      flags: Array<{
        id: string
        target_type: string
        target_text: string
        reason: string
        created_on: string
      }>
    }
    expect(listBody.flags).toHaveLength(4)
    expect(listBody.flags[0].created_on).toMatch(/^\d{4}-\d{2}-\d{2}$/)

    const byReason = (reason: string) =>
      listBody.flags.find((entry) => entry.reason === reason)!

    const dismiss = await app.request(`/admin/flags/${byReason('other').id}/dismiss`, {
      method: 'POST',
      headers: { cookie },
    })
    expect(dismiss.status).toBe(200)
    const dismissed = await db.query<{ status: string }>(
      'select status from content_flags where id = $1',
      [byReason('other').id],
    )
    expect(dismissed.rows[0].status).toBe('dismissed')

    const warn = await app.request(`/admin/flags/${byReason('harassment_threats').id}/warn`, {
      method: 'POST',
      headers: { cookie },
    })
    expect(warn.status).toBe(200)

    const restrict = await app.request(`/admin/flags/${byReason('victim_blaming').id}/restrict`, {
      method: 'POST',
      headers: { cookie },
    })
    expect(restrict.status).toBe(200)
    const restricted = await db.query<{ status: string }>(
      'select status from users where id = $1',
      ['f1000000-0000-4000-8000-000000000005'],
    )
    expect(restricted.rows[0].status).toBe('restricted')
    const flagsAfterRestrict = await app.request('/admin/flags', { headers: { cookie } })
    const flagsAfterRestrictBody = (await flagsAfterRestrict.json()) as {
      flags: Array<{ reason: string; target_author_status: string | null }>
    }
    expect(
      flagsAfterRestrictBody.flags.find((entry) => entry.reason === 'victim_blaming')
        ?.target_author_status,
    ).toBe('restricted')
    const afterRestrict = await app.request('/posts')
    const afterRestrictBody = (await afterRestrict.json()) as {
      posts: Array<{ id: string }>
    }
    expect(afterRestrictBody.posts.some((post) => post.id === POST_USER_FIVE)).toBe(false)

    const remove = await app.request(`/admin/flags/${byReason('pressure_to_stay').id}/remove`, {
      method: 'POST',
      headers: { cookie },
    })
    expect(remove.status).toBe(200)
    const afterRemove = await app.request('/posts')
    const afterRemoveBody = (await afterRemove.json()) as {
      posts: Array<{ id: string }>
    }
    expect(afterRemoveBody.posts.some((post) => post.id === POST_USER_SIX)).toBe(false)

    const audits = await db.query<{ action: string }>(
      `select action from audit_log where action like 'content_flag.%' order by seq`,
    )
    const actions = audits.rows.map((row) => row.action)
    expect(actions).toContain('content_flag.dismiss')
    expect(actions).toContain('content_flag.warn')
    expect(actions).toContain('content_flag.restrict')
    expect(actions).toContain('content_flag.remove')
  })

  it('does not allow Remove for a user-target flag', async () => {
    await flag('user', 'f1000000-0000-4000-8000-000000000001', 'other')
    const cookie = await login()
    const list = await app.request('/admin/flags', { headers: { cookie } })
    const body = (await list.json()) as { flags: Array<{ id: string; target_type: string }> }
    const userFlag = body.flags.find((entry) => entry.target_type === 'user')!
    const response = await app.request(`/admin/flags/${userFlag.id}/remove`, {
      method: 'POST',
      headers: { cookie },
    })
    expect(response.status).toBe(400)
  })
})

describe('community and report isolation', () => {
  it('never mixes report-table and community-table queries', async () => {
    const queries: string[] = []
    const wrapped: Db = {
      query: async <T = Record<string, unknown>>(
        sql: string,
        params: readonly unknown[] = [],
      ) => {
        queries.push(sql)
        return db.query<T>(sql, params)
      },
      transaction: (fn) => db.transaction(fn),
    }
    const isolated = createApp({
      db: wrapped,
      webDist: '/nonexistent',
      reportKey: REPORT_KEY,
      rateLimit: false,
      clock: () => new Date('2026-12-03T12:00:00Z'),
    })

    const posts = await isolated.request('/posts')
    expect(posts.status).toBe(200)
    const communitySql = queries.join('\n')
    expect(communitySql).not.toMatch(/reports|referrals|consent_records|status_events/)

    queries.length = 0
    const status = await isolated.request('/reports/status', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ case_code: SEED_CASE, pin: '0000' }),
    })
    expect([401, 403]).toContain(status.status)
    const reportSql = queries.join('\n')
    expect(reportSql).not.toMatch(/\bposts\b|\bcomments\b|\busers\b|content_flags/)
  })
})

describe('community sections, reactions and comment switch', () => {
  const AUTHOR = 'author-device-token-0001'
  const OTHER = 'other-device-token-0002'
  const jsonHeaders = (token: string) => ({
    'content-type': 'application/json',
    'x-leswa-community': token,
  })

  async function createPost(token: string, type: 'experience' | 'question', body: string) {
    const response = await app.request('/posts', {
      method: 'POST',
      headers: jsonHeaders(token),
      body: JSON.stringify({ type, body, language: 'en' }),
    })
    expect(response.status).toBe(201)
    return ((await response.json()) as { id: string }).id
  }

  async function listed(type: 'experience' | 'question', token?: string) {
    const response = await app.request(`/posts?type=${type}&lang=en`, {
      headers: token ? { 'x-leswa-community': token } : {},
    })
    return (await response.json()) as {
      posts: Array<{
        id: string
        body: string
        comments_disabled: boolean
        my_reaction: string | null
      }>
    }
  }

  it('saves each post under the section it was written in', async () => {
    await createPost(AUTHOR, 'question', 'A question saved under Amakirgni.')
    await createPost(AUTHOR, 'experience', 'A story saved under Kagatemegn.')

    const questions = await listed('question')
    const experiences = await listed('experience')
    expect(questions.posts.map((post) => post.body)).toContain('A question saved under Amakirgni.')
    expect(questions.posts.map((post) => post.body)).not.toContain('A story saved under Kagatemegn.')
    expect(experiences.posts.map((post) => post.body)).toContain('A story saved under Kagatemegn.')
    expect(experiences.posts.map((post) => post.body)).not.toContain(
      'A question saved under Amakirgni.',
    )
  })

  it('stores one of two reactions per member on an Amakirgni post and removes it', async () => {
    const put = (token: string, kind: string) =>
      app.request(`/posts/${POST_QUESTION}/reaction`, {
        method: 'PUT',
        headers: jsonHeaders(token),
        body: JSON.stringify({ kind }),
      })

    expect((await put(AUTHOR, 'hear_you')).status).toBe(200)
    expect((await put(OTHER, 'thank_you')).status).toBe(200)

    let posts = (await listed('question', AUTHOR)).posts
    expect(posts.find((post) => post.id === POST_QUESTION)?.my_reaction).toBe('hear_you')
    posts = (await listed('question', OTHER)).posts
    expect(posts.find((post) => post.id === POST_QUESTION)?.my_reaction).toBe('thank_you')

    expect((await put(AUTHOR, 'thank_you')).status).toBe(200)
    posts = (await listed('question', AUTHOR)).posts
    expect(posts.find((post) => post.id === POST_QUESTION)?.my_reaction).toBe('thank_you')

    expect((await put(AUTHOR, 'thumbs_up')).status).toBe(400)
    expect((await put(AUTHOR, '❤️')).status).toBe(400)

    const removed = await app.request(`/posts/${POST_QUESTION}/reaction`, {
      method: 'DELETE',
      headers: { 'x-leswa-community': AUTHOR },
    })
    expect(removed.status).toBe(200)
    posts = (await listed('question', AUTHOR)).posts
    expect(posts.find((post) => post.id === POST_QUESTION)?.my_reaction).toBeNull()
    expect(await db.count('select count(*)::int as count from reactions where user_id is not null')).toBe(1)
  })

  it('refuses reactions and comments on Kagatemegn posts', async () => {
    const reaction = await app.request(`/posts/${POST_EXPERIENCE}/reaction`, {
      method: 'PUT',
      headers: jsonHeaders(AUTHOR),
      body: JSON.stringify({ kind: 'hear_you' }),
    })
    expect(reaction.status).toBe(404)

    const comment = await app.request(`/posts/${POST_EXPERIENCE}/comments`, {
      method: 'POST',
      headers: jsonHeaders(AUTHOR),
      body: JSON.stringify({ body: 'A comment on a story.', language: 'en' }),
    })
    expect(comment.status).toBe(404)
  })

  it('reactions need a device token', async () => {
    const response = await app.request(`/posts/${POST_QUESTION}/reaction`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind: 'hear_you' }),
    })
    expect(response.status).toBe(404)
  })

  it('lets only the author switch comments off, and blocks new comments while off', async () => {
    const postId = await createPost(AUTHOR, 'question', 'Is it normal to feel stuck?')
    const patch = (token: string, value: unknown) =>
      app.request(`/posts/${postId}`, {
        method: 'PATCH',
        headers: jsonHeaders(token),
        body: JSON.stringify({ comments_disabled: value }),
      })
    const comment = (token: string, text: string) =>
      app.request(`/posts/${postId}/comments`, {
        method: 'POST',
        headers: jsonHeaders(token),
        body: JSON.stringify({ body: text, language: 'en' }),
      })

    expect((await patch(OTHER, true)).status).toBe(404)
    expect((await patch(AUTHOR, 'yes')).status).toBe(400)
    expect((await patch(AUTHOR, true)).status).toBe(200)

    const closed = (await listed('question', OTHER)).posts.find((post) => post.id === postId)
    expect(closed?.comments_disabled).toBe(true)

    const refused = await comment(OTHER, 'A reply that should not be saved.')
    expect(refused.status).toBe(403)
    expect(((await refused.json()) as { error: string }).error).toBe('comments_disabled')
    expect(
      await db.count(`select count(*)::int as count from comments where body like '%should not be saved%'`),
    ).toBe(0)

    expect((await patch(AUTHOR, false)).status).toBe(200)
    expect((await comment(OTHER, 'A gentle reply after reopening.')).status).toBe(201)
  })

  it('keeps comment safety checks: contact details are refused and crisis text is held', async () => {
    const phone = await app.request(`/posts/${POST_QUESTION}/comments`, {
      method: 'POST',
      headers: jsonHeaders(AUTHOR),
      body: JSON.stringify({ body: `Call me on ${PHONE}`, language: 'en' }),
    })
    expect(phone.status).toBe(400)

    const crisis = await app.request(`/posts/${POST_QUESTION}/comments`, {
      method: 'POST',
      headers: jsonHeaders(AUTHOR),
      body: JSON.stringify({ body: 'He is going to kill me', language: 'en' }),
    })
    expect(((await crisis.json()) as { held: boolean }).held).toBe(true)
    expect(
      await db.count(`select count(*)::int as count from comments where body like '%kill me%'`),
    ).toBe(0)
  })
})
