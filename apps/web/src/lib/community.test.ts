import { beforeEach, describe, expect, it } from 'vitest'
import {
  blockMember,
  hideComment,
  hidePost,
  markReported,
  readBlockedMembers,
  readHiddenCommentIds,
  readHiddenPostIds,
  unblockMember,
  wasReported,
} from './community'
import { clearDraftAndSessionStorage, clearEverything } from './session'

describe('community device-local preferences', () => {
  beforeEach(() => {
    window.localStorage.clear()
    window.sessionStorage.clear()
  })

  it('persists hidden posts, hidden replies, blocked members and report dedupe keys', () => {
    hidePost('post-1')
    hideComment('comment-1')
    blockMember({ id: 'user-1', pseudonym: 'Example member 1' })
    markReported('post', 'post-1', 'other')

    expect(readHiddenPostIds()).toEqual(['post-1'])
    expect(readHiddenCommentIds()).toEqual(['comment-1'])
    expect(readBlockedMembers()).toEqual([
      { id: 'user-1', pseudonym: 'Example member 1' },
    ])
    expect(wasReported('post', 'post-1', 'other')).toBe(true)
    expect(wasReported('post', 'post-1', 'harassment_threats')).toBe(false)
  })

  it('unblocks a member', () => {
    blockMember({ id: 'user-1', pseudonym: 'Example member 1' })
    unblockMember('user-1')
    expect(readBlockedMembers()).toEqual([])
  })

  it('keeps community preferences on quick exit and wipes them on clear session', () => {
    hidePost('post-1')
    blockMember({ id: 'user-1', pseudonym: 'Example member 1' })

    clearDraftAndSessionStorage(window.sessionStorage)
    expect(readHiddenPostIds()).toEqual(['post-1'])
    expect(readBlockedMembers()).toHaveLength(1)

    clearEverything(window.localStorage, window.sessionStorage)
    expect(readHiddenPostIds()).toEqual([])
    expect(readBlockedMembers()).toEqual([])
  })
})
