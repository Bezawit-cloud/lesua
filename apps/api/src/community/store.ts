import { createHmac } from 'node:crypto'
import type { Db } from '../db.js'

export type CommunityPostType = 'experience' | 'question'
export type FlagTargetType = 'post' | 'comment' | 'user'
export type FlagReason =
  | 'pressure_to_stay'
  | 'harassment_threats'
  | 'victim_blaming'
  | 'identifying_information'
  | 'promotion_fake_offer'
  | 'other'

export const FLAG_REASONS: ReadonlyArray<FlagReason> = [
  'pressure_to_stay',
  'harassment_threats',
  'victim_blaming',
  'identifying_information',
  'promotion_fake_offer',
  'other',
]

export const FLAG_TARGET_TYPES: ReadonlyArray<FlagTargetType> = [
  'post',
  'comment',
  'user',
]

export function isFlagReason(value: unknown): value is FlagReason {
  return typeof value === 'string' && FLAG_REASONS.includes(value as FlagReason)
}

export function isFlagTargetType(value: unknown): value is FlagTargetType {
  return typeof value === 'string' && FLAG_TARGET_TYPES.includes(value as FlagTargetType)
}

export interface CommunityAuthor {
  id: string
  pseudonym: string
}

export interface CommunityReply {
  id: string
  post_id: string
  body: string
  created_on: string
  author: CommunityAuthor
  can_delete: boolean
}

export const COMMUNITY_REACTIONS = ['hear_you', 'thank_you'] as const
export type CommunityReaction = (typeof COMMUNITY_REACTIONS)[number]

export function isCommunityReaction(value: unknown): value is CommunityReaction {
  return typeof value === 'string' && (COMMUNITY_REACTIONS as readonly string[]).includes(value)
}

export interface CommunityPost {
  id: string
  type: CommunityPostType
  body: string
  created_on: string
  author: CommunityAuthor
  can_delete: boolean
  comments_disabled: boolean
  my_reaction: CommunityReaction | null
  replies: CommunityReply[]
}

interface PostRow {
  id: string
  type: CommunityPostType
  body: string
  body_am: string | null
  body_en: string | null
  created_on: string
  author_id: string
  pseudonym: string
  comments_disabled: boolean
}

interface CommentRow {
  id: string
  post_id: string
  body: string
  body_am: string | null
  body_en: string | null
  created_on: string
  author_id: string
  pseudonym: string
}

function bodyFor(
  language: string,
  row: { body: string; body_am: string | null; body_en: string | null },
): string {
  if (language === 'am') return row.body_am?.trim() || row.body
  return row.body_en?.trim() || row.body
}

export function communityDeviceHash(secret: Buffer, token: string): string {
  return createHmac('sha256', secret).update(`community-device:${token}`).digest('hex')
}

export async function findCommunityUser(
  db: Db,
  deviceHash: string,
): Promise<{ id: string; pseudonym: string } | null> {
  const stored = `device:${deviceHash}`
  const existing = await db.query<{ id: string; pseudonym: string }>(
    'select id, pseudonym from users where tg_hash = $1',
    [stored],
  )
  return existing.rows[0] ?? null
}

/**
 * A pseudonymous demo identity for one browser/device. The raw device token is
 * never stored; only its HMAC is written to users.tg_hash.
 */
export async function ensureCommunityUser(
  db: Db,
  deviceHash: string,
): Promise<{ id: string; pseudonym: string }> {
  const existing = await findCommunityUser(db, deviceHash)
  if (existing) return existing
  const stored = `device:${deviceHash}`
  const count = await db.query<{ count: number }>('select count(*)::int as count from users')
  const pseudonym = `Example member ${Number(count.rows[0]?.count ?? 0) + 1}`
  try {
    const created = await db.query<{ id: string; pseudonym: string }>(
      `insert into users (tg_hash, pseudonym, language, status)
       values ($1, $2, 'am', 'active')
       returning id, pseudonym`,
      [stored, pseudonym],
    )
    return created.rows[0]
  } catch {
    const retry = await db.query<{ id: string; pseudonym: string }>(
      'select id, pseudonym from users where tg_hash = $1',
      [stored],
    )
    if (retry.rows[0]) return retry.rows[0]
    throw new Error('could not create demo identity')
  }
}

function bodyColumns(body: string, language: string): {
  bodyAm: string | null
  bodyEn: string | null
} {
  return language === 'am'
    ? { bodyAm: body, bodyEn: null }
    : { bodyAm: null, bodyEn: body }
}

export async function createCommunityPost(
  db: Db,
  input: {
    type: CommunityPostType
    body: string
    language: string
    authorId: string
  },
): Promise<{ id: string }> {
  const columns = bodyColumns(input.body, input.language)
  const result = await db.query<{ id: string }>(
    `insert into posts
       (type, author_id, category, body, body_am, body_en, status, contains_danger)
     values ($1, $2, $3, $4, $5, $6, 'visible', false)
     returning id`,
    [
      input.type,
      input.authorId,
      input.type === 'question' ? 'questions' : 'experiences',
      input.body,
      columns.bodyAm,
      columns.bodyEn,
    ],
  )
  return result.rows[0]
}

export async function createCommunityComment(
  db: Db,
  input: { postId: string; body: string; language: string; authorId: string },
): Promise<{ id: string } | 'closed' | null> {
  const target = await db.query<{ comments_disabled: boolean }>(
    `select comments_disabled from posts
      where id = $1 and type = 'question' and status = 'visible'`,
    [input.postId],
  )
  if (target.rows.length === 0) return null
  if (target.rows[0].comments_disabled) return 'closed'

  const columns = bodyColumns(input.body, input.language)
  const result = await db.query<{ id: string }>(
    `insert into comments (post_id, author_id, body, body_am, body_en, status)
     values ($1, $2, $3, $4, $5, 'visible')
     returning id`,
    [input.postId, input.authorId, input.body, columns.bodyAm, columns.bodyEn],
  )
  return result.rows[0]
}

export async function deleteCommunityPost(
  db: Db,
  postId: string,
  authorId: string,
): Promise<boolean> {
  const result = await db.query<{ id: string }>(
    `update posts set status = 'deleted_by_author'
      where id = $1 and author_id = $2 and status = 'visible'
      returning id`,
    [postId, authorId],
  )
  return result.rows.length > 0
}

/** Only the author can switch comments on or off, and only on Amakirgni posts. */
export async function setCommunityCommentsDisabled(
  db: Db,
  postId: string,
  authorId: string,
  disabled: boolean,
): Promise<boolean> {
  const result = await db.query<{ id: string }>(
    `update posts set comments_disabled = $3
      where id = $1 and author_id = $2 and type = 'question' and status = 'visible'
      returning id`,
    [postId, authorId, disabled],
  )
  return result.rows.length > 0
}

/**
 * One supportive reaction per member per Amakirgni post, from a fixed list.
 * Setting a reaction replaces the member's previous one. No text is stored.
 */
export async function setCommunityReaction(
  db: Db,
  input: { postId: string; userId: string; reaction: CommunityReaction | null },
): Promise<boolean> {
  const target = await db.query(
    `select 1 from posts
      where id = $1 and type = 'question' and status = 'visible'`,
    [input.postId],
  )
  if (target.rows.length === 0) return false

  if (input.reaction === null) {
    await db.query(`delete from reactions where post_id = $1 and user_id = $2`, [
      input.postId,
      input.userId,
    ])
    return true
  }
  await db.query(
    `insert into reactions (post_id, user_id, kind)
     values ($1, $2, $3)
     on conflict (post_id, user_id) do update set kind = excluded.kind`,
    [input.postId, input.userId, input.reaction],
  )
  return true
}

export async function deleteCommunityComment(
  db: Db,
  commentId: string,
  authorId: string,
): Promise<boolean> {
  const result = await db.query<{ id: string }>(
    `update comments set status = 'deleted_by_author'
      where id = $1 and author_id = $2 and status = 'visible'
      returning id`,
    [commentId, authorId],
  )
  return result.rows.length > 0
}

export async function listCommunityPosts(
  db: Db,
  options: { type?: CommunityPostType; language?: string; viewerId?: string | null } = {},
): Promise<CommunityPost[]> {
  const language = options.language ?? 'am'
  const viewerId = options.viewerId ?? null
  const posts = await db.query<PostRow>(
    `select p.id, p.type, p.body, p.body_am, p.body_en,
            to_char(p.created_at, 'YYYY-MM-DD') as created_on,
            p.comments_disabled,
            u.id as author_id, u.pseudonym
       from posts p
       join users u on u.id = p.author_id
      where p.status = 'visible'
        and u.status = 'active'
        and ($1::text is null or p.type = $1)
      order by p.created_at, p.id`,
    [options.type ?? null],
  )
  if (posts.rows.length === 0) return []

  const ids = posts.rows.map((post) => post.id)
  const ownReactions = new Map<string, CommunityReaction>()
  if (viewerId !== null) {
    const mine = await db.query<{ post_id: string; kind: string }>(
      `select post_id, kind from reactions
        where user_id = $1 and post_id = any($2::uuid[])`,
      [viewerId, ids],
    )
    for (const row of mine.rows) {
      if (isCommunityReaction(row.kind)) ownReactions.set(row.post_id, row.kind)
    }
  }
  const comments = await db.query<CommentRow>(
    `select c.id, c.post_id, c.body, c.body_am, c.body_en,
            to_char(c.created_at, 'YYYY-MM-DD') as created_on,
            u.id as author_id, u.pseudonym
       from comments c
       join users u on u.id = c.author_id
      where c.post_id = any($1::uuid[])
        and c.status = 'visible'
        and u.status = 'active'
      order by c.created_at, c.id`,
    [ids],
  )

  const repliesByPost = new Map<string, CommunityReply[]>()
  for (const row of comments.rows) {
    const list = repliesByPost.get(row.post_id) ?? []
    list.push({
      id: row.id,
      post_id: row.post_id,
      body: bodyFor(language, row),
      created_on: row.created_on,
      author: { id: row.author_id, pseudonym: row.pseudonym },
      can_delete: viewerId !== null && row.author_id === viewerId,
    })
    repliesByPost.set(row.post_id, list)
  }

  return posts.rows.map((row) => ({
    id: row.id,
    type: row.type,
    body: bodyFor(language, row),
    created_on: row.created_on,
    author: { id: row.author_id, pseudonym: row.pseudonym },
    can_delete: viewerId !== null && row.author_id === viewerId,
    comments_disabled: row.comments_disabled,
    my_reaction: ownReactions.get(row.id) ?? null,
    replies: repliesByPost.get(row.id) ?? [],
  }))
}

export type FlagCreateResult =
  | { ok: true; id: string }
  | { ok: false; error: 'invalid_reason' | 'invalid_target' | 'duplicate' }

async function targetExists(
  db: Db,
  targetType: FlagTargetType,
  targetId: string,
): Promise<boolean> {
  const table =
    targetType === 'post' ? 'posts' : targetType === 'comment' ? 'comments' : 'users'
  const result = await db.query(`select 1 from ${table} where id = $1`, [targetId])
  return result.rows.length > 0
}

export async function createContentFlag(
  db: Db,
  input: { target_type: string; target_id: string; reason: string },
): Promise<FlagCreateResult> {
  if (!isFlagReason(input.reason)) return { ok: false, error: 'invalid_reason' }
  if (!isFlagTargetType(input.target_type)) return { ok: false, error: 'invalid_target' }
  if (!(await targetExists(db, input.target_type, input.target_id))) {
    return { ok: false, error: 'invalid_target' }
  }

  const existing = await db.query(
    `select 1 from content_flags
      where target_type = $1 and target_id = $2 and reason = $3 and status = 'open'
      limit 1`,
    [input.target_type, input.target_id, input.reason],
  )
  if (existing.rows.length > 0) return { ok: false, error: 'duplicate' }

  try {
    const result = await db.query<{ id: string }>(
      `insert into content_flags (target_type, target_id, reporter_id, reason, status)
       values ($1, $2, null, $3, 'open')
       returning id`,
      [input.target_type, input.target_id, input.reason],
    )
    return { ok: true, id: result.rows[0].id }
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: string }).code === '23505'
    ) {
      return { ok: false, error: 'duplicate' }
    }
    throw error
  }
}

export interface AdminFlagRow {
  id: string
  target_type: FlagTargetType
  target_id: string
  target_text: string
  target_author_id: string | null
  target_author_pseudonym: string | null
  target_author_status: string | null
  reason: FlagReason
  created_on: string
}

const FLAGS_QUERY = `
  select f.id, f.target_type, f.target_id::text,
         coalesce(p.body_en, p.body_am, c.body_en, c.body_am, u.pseudonym, '') as target_text,
         coalesce(p.author_id, c.author_id, u.id)::text as target_author_id,
         coalesce(pu.pseudonym, cu.pseudonym, u.pseudonym) as target_author_pseudonym,
         coalesce(pu.status, cu.status, u.status) as target_author_status,
         f.reason, to_char(f.created_at, 'YYYY-MM-DD') as created_on
    from content_flags f
    left join posts p on f.target_type = 'post' and p.id = f.target_id
    left join users pu on pu.id = p.author_id
    left join comments c on f.target_type = 'comment' and c.id = f.target_id
    left join users cu on cu.id = c.author_id
    left join users u on f.target_type = 'user' and u.id = f.target_id
`

export async function listOpenFlags(db: Db): Promise<AdminFlagRow[]> {
  const result = await db.query<AdminFlagRow>(
    `${FLAGS_QUERY}
     where f.status = 'open'
     order by f.created_at, f.id`,
  )
  return result.rows
}

async function getFlag(db: Db, id: string): Promise<AdminFlagRow | null> {
  const result = await db.query<AdminFlagRow>(
    `${FLAGS_QUERY}
     where f.id = $1`,
    [id],
  )
  return result.rows[0] ?? null
}

async function recordCommunityAudit(
  db: Db,
  adminId: string,
  action: string,
  target: string,
  day: string,
): Promise<void> {
  await db.query(
    `insert into audit_log (admin_id, action, target, at)
     values ($1::uuid, $2, $3, $4::date)`,
    [adminId, action, target, day],
  )
}

export async function dismissFlag(
  db: Db,
  id: string,
  adminId: string,
  day: string,
): Promise<boolean> {
  const result = await db.query<{ id: string }>(
    `update content_flags set status = 'dismissed'
      where id = $1 and status = 'open'
      returning id`,
    [id],
  )
  if (result.rows.length === 0) return false
  await recordCommunityAudit(db, adminId, 'content_flag.dismiss', id, day)
  return true
}

export async function warnFlag(
  db: Db,
  id: string,
  adminId: string,
  day: string,
): Promise<boolean> {
  const flag = await getFlag(db, id)
  if (!flag) return false
  await recordCommunityAudit(db, adminId, 'content_flag.warn', id, day)
  return true
}

export async function restrictFlagAuthor(
  db: Db,
  id: string,
  adminId: string,
  day: string,
): Promise<boolean> {
  const flag = await getFlag(db, id)
  if (!flag || !flag.target_author_id) return false
  await db.query(`update users set status = 'restricted' where id = $1`, [
    flag.target_author_id,
  ])
  await recordCommunityAudit(db, adminId, 'content_flag.restrict', id, day)
  return true
}

export async function removeFlagTarget(
  db: Db,
  id: string,
  adminId: string,
  day: string,
): Promise<'removed' | 'not_found' | 'invalid_target'> {
  const flag = await getFlag(db, id)
  if (!flag) return 'not_found'
  if (flag.target_type === 'user') return 'invalid_target'

  const table = flag.target_type === 'post' ? 'posts' : 'comments'
  await db.query(`update ${table} set status = 'removed' where id = $1`, [flag.target_id])
  await recordCommunityAudit(db, adminId, 'content_flag.remove', id, day)
  return 'removed'
}
