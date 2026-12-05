import type { Language } from '../i18n'
import { ApiError } from './reportApi'
import { KEYS, readJson, readString, writeJson, writeString } from './storage'

export type CommunityPostType = 'experience' | 'question'
export type FlagTargetType = 'post' | 'comment' | 'user'
export type FlagReason =
  | 'pressure_to_stay'
  | 'harassment_threats'
  | 'victim_blaming'
  | 'identifying_information'
  | 'promotion_fake_offer'
  | 'other'

export const FLAG_REASONS: ReadonlyArray<{ key: FlagReason; label: string }> = [
  { key: 'pressure_to_stay', label: 'community.reason.pressure_to_stay' },
  { key: 'harassment_threats', label: 'community.reason.harassment_threats' },
  { key: 'victim_blaming', label: 'community.reason.victim_blaming' },
  { key: 'identifying_information', label: 'community.reason.identifying_information' },
  { key: 'promotion_fake_offer', label: 'community.reason.promotion_fake_offer' },
  { key: 'other', label: 'community.reason.other' },
]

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

export type CommunityReaction = 'hear_you' | 'thank_you'

export const COMMUNITY_REACTIONS: ReadonlyArray<CommunityReaction> = ['hear_you', 'thank_you']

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

export interface BlockedMember {
  id: string
  pseudonym: string
}

function readStrings(key: string): string[] {
  const value = readJson<unknown>(window.localStorage, key)
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
}

function writeStrings(key: string, values: string[]): void {
  writeJson(window.localStorage, key, [...new Set(values)])
}

export function readHiddenPostIds(): string[] {
  return readStrings(KEYS.communityHiddenPosts)
}

export function hidePost(postId: string): void {
  writeStrings(KEYS.communityHiddenPosts, [...readHiddenPostIds(), postId])
}

export function readHiddenCommentIds(): string[] {
  return readStrings(KEYS.communityHiddenComments)
}

export function hideComment(commentId: string): void {
  writeStrings(KEYS.communityHiddenComments, [...readHiddenCommentIds(), commentId])
}

export function readBlockedMembers(): BlockedMember[] {
  const value = readJson<unknown>(window.localStorage, KEYS.communityBlockedUsers)
  if (!Array.isArray(value)) return []
  return value.filter(
    (item): item is BlockedMember =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as BlockedMember).id === 'string' &&
      typeof (item as BlockedMember).pseudonym === 'string',
  )
}

export function blockMember(member: BlockedMember): void {
  const existing = readBlockedMembers().filter((item) => item.id !== member.id)
  writeJson(window.localStorage, KEYS.communityBlockedUsers, [...existing, member])
}

export function unblockMember(id: string): void {
  writeJson(
    window.localStorage,
    KEYS.communityBlockedUsers,
    readBlockedMembers().filter((item) => item.id !== id),
  )
}

export function reportDedupeKey(
  targetType: FlagTargetType,
  targetId: string,
  reason: FlagReason,
): string {
  return `${targetType}:${targetId}:${reason}`
}

export function wasReported(
  targetType: FlagTargetType,
  targetId: string,
  reason: FlagReason,
): boolean {
  return readStrings(KEYS.communityReported).includes(
    reportDedupeKey(targetType, targetId, reason),
  )
}

export function markReported(
  targetType: FlagTargetType,
  targetId: string,
  reason: FlagReason,
): void {
  writeStrings(KEYS.communityReported, [
    ...readStrings(KEYS.communityReported),
    reportDedupeKey(targetType, targetId, reason),
  ])
}

/** A random demo-device token. It is not a Telegram identity or an account. */
export function getCommunityDeviceToken(): string {
  const existing = readString(window.localStorage, KEYS.communityDevice)
  if (existing && existing.length >= 16) return existing
  const token =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `demo-device-${Date.now()}-${Math.random().toString(36).slice(2, 14)}`
  writeString(window.localStorage, KEYS.communityDevice, token)
  return token
}

function communityHeaders(extra: Record<string, string> = {}): Record<string, string> {
  return {
    accept: 'application/json',
    'x-leswa-community': getCommunityDeviceToken(),
    ...extra,
  }
}

async function postWrite<T>(
  path: string,
  body: unknown,
  method: 'POST' | 'DELETE' | 'PATCH' | 'PUT' = 'POST',
): Promise<T> {
  const sendsBody = method !== 'DELETE'
  const response = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: communityHeaders(sendsBody ? { 'content-type': 'application/json' } : {}),
    ...(sendsBody ? { body: JSON.stringify(body) } : {}),
  })
  let parsed: unknown = null
  try {
    parsed = await response.json()
  } catch {
    parsed = null
  }
  if (!response.ok) {
    throw new ApiError(
      response.status,
      typeof parsed === 'object' && parsed !== null
        ? (parsed as Record<string, unknown>)
        : null,
    )
  }
  return parsed as T
}

export async function createCommunityPost(input: {
  type: CommunityPostType
  body: string
  language: Language
}): Promise<{ held: boolean }> {
  const result = await postWrite<{ held?: boolean }>('/posts', input)
  return { held: result.held === true }
}

export async function createCommunityComment(input: {
  postId: string
  body: string
  language: Language
}): Promise<{ held: boolean }> {
  const result = await postWrite<{ held?: boolean }>(`/posts/${input.postId}/comments`, {
    body: input.body,
    language: input.language,
  })
  return { held: result.held === true }
}

export async function deleteCommunityPost(postId: string): Promise<void> {
  await postWrite(`/posts/${postId}`, null, 'DELETE')
}

/** Only the author can change this, and only on Amakirgni posts. */
export async function setCommunityCommentsDisabled(
  postId: string,
  disabled: boolean,
): Promise<void> {
  await postWrite(`/posts/${postId}`, { comments_disabled: disabled }, 'PATCH')
}

export async function setCommunityReaction(
  postId: string,
  reaction: CommunityReaction | null,
): Promise<void> {
  if (reaction === null) {
    await postWrite(`/posts/${postId}/reaction`, null, 'DELETE')
    return
  }
  await postWrite(`/posts/${postId}/reaction`, { kind: reaction }, 'PUT')
}

export async function deleteCommunityComment(commentId: string): Promise<void> {
  await postWrite(`/comments/${commentId}`, null, 'DELETE')
}

export async function fetchCommunityPosts(
  language: Language,
  type: CommunityPostType,
): Promise<CommunityPost[]> {
  const params = new URLSearchParams({ type, lang: language })
  const response = await fetch(`/posts?${params.toString()}`, {
    credentials: 'same-origin',
    headers: communityHeaders(),
  })
  let body: unknown = null
  try {
    body = await response.json()
  } catch {
    body = null
  }
  if (!response.ok) {
    throw new ApiError(
      response.status,
      typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : null,
    )
  }
  const posts = (body as { posts?: unknown } | null)?.posts
  return Array.isArray(posts) ? (posts as CommunityPost[]) : []
}

export async function submitCommunityFlag(input: {
  target_type: FlagTargetType
  target_id: string
  reason: FlagReason
}): Promise<void> {
  const response = await fetch('/flags', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify(input),
  })
  if (response.ok) return
  let body: unknown = null
  try {
    body = await response.json()
  } catch {
    body = null
  }
  throw new ApiError(
    response.status,
    typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : null,
  )
}
