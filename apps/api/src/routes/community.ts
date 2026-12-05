import { Hono } from 'hono'
import type { Db } from '../db.js'
import { readJsonBody } from '../http.js'
import { matchesCrisis } from '../assistant/crisis.js'
import { extractPhoneCandidates } from '../assistant/guard.js'
import {
  communityDeviceHash,
  createCommunityComment,
  createCommunityPost,
  createContentFlag,
  deleteCommunityComment,
  deleteCommunityPost,
  ensureCommunityUser,
  findCommunityUser,
  isCommunityReaction,
  listCommunityPosts,
  setCommunityCommentsDisabled,
  setCommunityReaction,
  type CommunityPostType,
} from '../community/store.js'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const TYPES = new Set<CommunityPostType>(['experience', 'question'])
const LANGUAGES = new Set(['am', 'en', 'om', 'ti'])
const DEVICE_TOKEN = /^[A-Za-z0-9_-]{16,200}$/
const MAX_BODY = 1000

export interface CommunityRouteDeps {
  db: Db
  deviceSecret: Buffer
  /** One production switch for every community write. Reads stay available. */
  writeEnabled?: boolean
}

function deviceToken(c: { req: { header: (name: string) => string | undefined } }): string | null {
  const token = c.req.header('x-leswa-community')
  return token && DEVICE_TOKEN.test(token) ? token : null
}

function hasContactDetails(body: string): boolean {
  return (
    extractPhoneCandidates(body).length > 0 ||
    /https?:\/\/|www\.|@[A-Za-z0-9._%+-]+\.[A-Za-z]{2,}/i.test(body)
  )
}

function bodyFrom(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

export function createCommunityRoutes(deps: CommunityRouteDeps): Hono {
  const routes = new Hono()
  const writeEnabled = deps.writeEnabled !== false

  routes.use('*', async (c, next) => {
    if (
      !writeEnabled &&
      (c.req.method === 'POST' ||
        c.req.method === 'PUT' ||
        c.req.method === 'PATCH' ||
        c.req.method === 'DELETE')
    ) {
      return c.json(
        {
          error: 'community_writes_disabled',
          message: 'Community writing is turned off right now.',
        },
        403,
      )
    }
    return next()
  })

  routes.get('/posts', async (c) => {
    const rawType = c.req.query('type')
    if (rawType !== undefined && rawType !== '' && !TYPES.has(rawType as CommunityPostType)) {
      return c.json({ error: 'invalid_type', message: 'Choose experience or question.' }, 400)
    }
    const rawLanguage = c.req.query('lang') ?? 'am'
    if (!LANGUAGES.has(rawLanguage)) {
      return c.json(
        { error: 'invalid_language', message: 'Choose one of am, en, om or ti.' },
        400,
      )
    }

    const token = deviceToken(c)
    const viewer = token
      ? await findCommunityUser(deps.db, communityDeviceHash(deps.deviceSecret, token))
      : null
    const posts = await listCommunityPosts(deps.db, {
      ...(rawType ? { type: rawType as CommunityPostType } : {}),
      language: rawLanguage,
      viewerId: viewer?.id ?? null,
    })
    return c.json({ posts })
  })

  routes.post('/posts', async (c) => {
    const json = await readJsonBody(c)
    if (!json.ok) return json.response
    const body = json.body
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      return c.json({ error: 'invalid_post', message: 'Send a type and body.' }, 400)
    }
    const record = body as Record<string, unknown>
    const type = record.type
    const text = bodyFrom(record.body)
    const language = typeof record.language === 'string' ? record.language : 'am'
    if (!TYPES.has(type as CommunityPostType)) {
      return c.json({ error: 'invalid_type', message: 'Choose experience or question.' }, 400)
    }
    if (!LANGUAGES.has(language)) {
      return c.json({ error: 'invalid_language', message: 'Choose a supported language.' }, 400)
    }
    if (text.length === 0 || text.length > MAX_BODY) {
      return c.json({ error: 'invalid_body', message: 'Write between 1 and 1000 characters.' }, 400)
    }
    if (hasContactDetails(text)) {
      return c.json(
        { error: 'contact_details_not_allowed', message: 'Remove phone numbers, links and addresses.' },
        400,
      )
    }
    if (matchesCrisis(text)) {
      // Do not publish or store crisis content.
      return c.json({ held: true, crisis: true }, 200)
    }

    const token = deviceToken(c)
    if (!token) {
      return c.json({ error: 'missing_device', message: 'Open the demo again.' }, 400)
    }
    const user = await ensureCommunityUser(
      deps.db,
      communityDeviceHash(deps.deviceSecret, token),
    )
    const created = await createCommunityPost(deps.db, {
      type: type as CommunityPostType,
      body: text,
      language,
      authorId: user.id,
    })
    return c.json({ ok: true, id: created.id }, 201)
  })

  routes.post('/posts/:id/comments', async (c) => {
    const postId = c.req.param('id')
    if (!UUID.test(postId)) {
      return c.json({ error: 'not_found', message: 'Question not found.' }, 404)
    }
    const json = await readJsonBody(c)
    if (!json.ok) return json.response
    const body = json.body
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      return c.json({ error: 'invalid_comment', message: 'Send a comment body.' }, 400)
    }
    const record = body as Record<string, unknown>
    const text = bodyFrom(record.body)
    const language = typeof record.language === 'string' ? record.language : 'am'
    if (!LANGUAGES.has(language)) {
      return c.json({ error: 'invalid_language', message: 'Choose a supported language.' }, 400)
    }
    if (text.length === 0 || text.length > MAX_BODY) {
      return c.json({ error: 'invalid_body', message: 'Write between 1 and 1000 characters.' }, 400)
    }
    if (hasContactDetails(text)) {
      return c.json(
        { error: 'contact_details_not_allowed', message: 'Remove phone numbers, links and addresses.' },
        400,
      )
    }
    if (matchesCrisis(text)) {
      return c.json({ held: true, crisis: true }, 200)
    }

    const token = deviceToken(c)
    if (!token) {
      return c.json({ error: 'missing_device', message: 'Open the demo again.' }, 400)
    }
    const user = await ensureCommunityUser(
      deps.db,
      communityDeviceHash(deps.deviceSecret, token),
    )
    const created = await createCommunityComment(deps.db, {
      postId,
      body: text,
      language,
      authorId: user.id,
    })
    if (created === 'closed') {
      return c.json(
        { error: 'comments_disabled', message: 'The author has turned comments off for this post.' },
        403,
      )
    }
    if (!created) {
      return c.json({ error: 'not_found', message: 'Question not found.' }, 404)
    }
    return c.json({ ok: true, id: created.id }, 201)
  })

  routes.patch('/posts/:id', async (c) => {
    const id = c.req.param('id')
    const token = deviceToken(c)
    if (!UUID.test(id) || !token) {
      return c.json({ error: 'not_found', message: 'Post not found.' }, 404)
    }
    const json = await readJsonBody(c)
    if (!json.ok) return json.response
    const body = json.body
    if (
      typeof body !== 'object' ||
      body === null ||
      Array.isArray(body) ||
      typeof (body as Record<string, unknown>).comments_disabled !== 'boolean'
    ) {
      return c.json({ error: 'invalid_post', message: 'Send comments_disabled as true or false.' }, 400)
    }
    const disabled = (body as Record<string, unknown>).comments_disabled as boolean
    const user = await findCommunityUser(
      deps.db,
      communityDeviceHash(deps.deviceSecret, token),
    )
    if (!user || !(await setCommunityCommentsDisabled(deps.db, id, user.id, disabled))) {
      return c.json({ error: 'not_found', message: 'Post not found.' }, 404)
    }
    return c.json({ ok: true, comments_disabled: disabled })
  })

  routes.put('/posts/:id/reaction', async (c) => {
    const id = c.req.param('id')
    const token = deviceToken(c)
    if (!UUID.test(id) || !token) {
      return c.json({ error: 'not_found', message: 'Post not found.' }, 404)
    }
    const json = await readJsonBody(c)
    if (!json.ok) return json.response
    const body = json.body
    const kind =
      typeof body === 'object' && body !== null && !Array.isArray(body)
        ? (body as Record<string, unknown>).kind
        : undefined
    if (!isCommunityReaction(kind)) {
      return c.json({ error: 'invalid_reaction', message: 'Choose one of the two reactions.' }, 400)
    }
    const user = await ensureCommunityUser(
      deps.db,
      communityDeviceHash(deps.deviceSecret, token),
    )
    if (!(await setCommunityReaction(deps.db, { postId: id, userId: user.id, reaction: kind }))) {
      return c.json({ error: 'not_found', message: 'Question not found.' }, 404)
    }
    return c.json({ ok: true, my_reaction: kind })
  })

  routes.delete('/posts/:id/reaction', async (c) => {
    const id = c.req.param('id')
    const token = deviceToken(c)
    if (!UUID.test(id) || !token) {
      return c.json({ error: 'not_found', message: 'Question not found.' }, 404)
    }
    const user = await findCommunityUser(
      deps.db,
      communityDeviceHash(deps.deviceSecret, token),
    )
    if (!user || !(await setCommunityReaction(deps.db, { postId: id, userId: user.id, reaction: null }))) {
      return c.json({ error: 'not_found', message: 'Question not found.' }, 404)
    }
    return c.json({ ok: true, my_reaction: null })
  })

  routes.delete('/posts/:id', async (c) => {
    const id = c.req.param('id')
    const token = deviceToken(c)
    if (!UUID.test(id) || !token) {
      return c.json({ error: 'not_found', message: 'Post not found.' }, 404)
    }
    const user = await findCommunityUser(
      deps.db,
      communityDeviceHash(deps.deviceSecret, token),
    )
    if (!user || !(await deleteCommunityPost(deps.db, id, user.id))) {
      return c.json({ error: 'not_found', message: 'Post not found.' }, 404)
    }
    return c.json({ ok: true })
  })

  routes.delete('/comments/:id', async (c) => {
    const id = c.req.param('id')
    const token = deviceToken(c)
    if (!UUID.test(id) || !token) {
      return c.json({ error: 'not_found', message: 'Comment not found.' }, 404)
    }
    const user = await findCommunityUser(
      deps.db,
      communityDeviceHash(deps.deviceSecret, token),
    )
    if (!user || !(await deleteCommunityComment(deps.db, id, user.id))) {
      return c.json({ error: 'not_found', message: 'Comment not found.' }, 404)
    }
    return c.json({ ok: true })
  })

  routes.post('/flags', async (c) => {
    const json = await readJsonBody(c)
    if (!json.ok) return json.response
    const body = json.body
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      return c.json({ error: 'invalid_flag', message: 'Send target_type, target_id and reason.' }, 400)
    }
    const record = body as Record<string, unknown>
    const targetType = record.target_type
    const targetId = record.target_id
    const reason = record.reason
    if (
      typeof targetType !== 'string' ||
      (targetType !== 'post' && targetType !== 'comment' && targetType !== 'user') ||
      typeof targetId !== 'string' ||
      !UUID.test(targetId) ||
      typeof reason !== 'string'
    ) {
      return c.json({ error: 'invalid_flag', message: 'Send a valid target and reason.' }, 400)
    }

    const result = await createContentFlag(deps.db, {
      target_type: targetType,
      target_id: targetId.toLowerCase(),
      reason,
    })
    if (!result.ok) {
      if (result.error === 'invalid_reason') {
        return c.json({ error: 'invalid_reason', message: 'Choose a listed reason.' }, 400)
      }
      if (result.error === 'invalid_target') {
        return c.json({ error: 'invalid_target', message: 'That content was not found.' }, 404)
      }
      return c.json(
        { error: 'duplicate_flag', message: 'This report was already submitted.' },
        409,
      )
    }

    // No reporter identity is stored. The response contains no target text.
    return c.json({ ok: true }, 201)
  })

  return routes
}
