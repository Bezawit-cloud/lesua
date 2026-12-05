import { useEffect, useMemo, useState } from 'react'
import type { Language } from '../i18n'
import {
  blockMember,
  COMMUNITY_REACTIONS,
  createCommunityComment,
  createCommunityPost,
  deleteCommunityComment,
  deleteCommunityPost,
  fetchCommunityPosts,
  FLAG_REASONS,
  hideComment,
  hidePost,
  markReported,
  readBlockedMembers,
  readHiddenCommentIds,
  readHiddenPostIds,
  setCommunityCommentsDisabled,
  setCommunityReaction,
  submitCommunityFlag,
  wasReported,
  type BlockedMember,
  type CommunityPost,
  type CommunityPostType,
  type CommunityReaction,
  type CommunityReply,
  type FlagReason,
  type FlagTargetType,
} from '../lib/community'
import { ApiError } from '../lib/reportApi'
import { Sheet } from './ui'

interface CommunityProps {
  section: CommunityPostType
  language: Language
  t: (key: string) => string
  onBack: () => void
  onOpenCrisis: () => void
}

type ReportTarget =
  | { kind: 'post'; targetId: string; menuId: string }
  | { kind: 'reply'; targetId: string; menuId: string }
  | { kind: 'person'; targetId: string; menuId: string }

type ReportStatus = 'idle' | 'sending' | 'thanks' | 'error'

type WriteError = 'contact' | 'held' | 'error' | 'closed'

const REACTION_EMOJI: Record<CommunityReaction, string> = {
  hear_you: '💛',
  thank_you: '🙏',
}

/**
 * One community section: Kagatemegn (experiences, no comments or reactions) or
 * Amakirgni (questions, with comments, two reactions and a comments switch).
 * Moderation, blocking, hiding, reporting and contact-detail checks are shared.
 */
export function Community({
  section,
  language,
  t,
  onBack,
  onOpenCrisis,
}: CommunityProps) {
  const isQuestion = section === 'question'
  const [posts, setPosts] = useState<CommunityPost[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [hiddenPosts, setHiddenPosts] = useState<string[]>([])
  const [hiddenComments, setHiddenComments] = useState<string[]>([])
  const [blocked, setBlocked] = useState<BlockedMember[]>([])
  const [menuOpen, setMenuOpen] = useState<string | null>(null)
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null)
  const [reportReason, setReportReason] = useState<FlagReason | null>(null)
  const [reportStatus, setReportStatus] = useState<ReportStatus>('idle')
  const [composerOpen, setComposerOpen] = useState(false)
  const [composer, setComposer] = useState('')
  const [posting, setPosting] = useState(false)
  const [postError, setPostError] = useState<WriteError | null>(null)
  const [openThreads, setOpenThreads] = useState<string[]>([])
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({})
  const [commentingId, setCommentingId] = useState<string | null>(null)
  const [commentErrors, setCommentErrors] = useState<Record<string, WriteError | undefined>>({})
  const [actionErrorId, setActionErrorId] = useState<string | null>(null)

  useEffect(() => {
    setHiddenPosts(readHiddenPostIds())
    setHiddenComments(readHiddenCommentIds())
    setBlocked(readBlockedMembers())
  }, [])

  useEffect(() => {
    let active = true
    setLoading(true)
    setLoadError(false)
    setMenuOpen(null)
    fetchCommunityPosts(language, section)
      .then((next) => {
        if (active) setPosts(next)
      })
      .catch(() => {
        if (active) setLoadError(true)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [language, section])

  const blockedIds = useMemo(() => new Set(blocked.map((item) => item.id)), [blocked])
  const hiddenPostSet = useMemo(() => new Set(hiddenPosts), [hiddenPosts])
  const hiddenCommentSet = useMemo(() => new Set(hiddenComments), [hiddenComments])

  async function refresh() {
    const next = await fetchCommunityPosts(language, section)
    setPosts(next)
  }

  function closeComposer() {
    setComposerOpen(false)
    setPostError(null)
  }

  async function submitPost() {
    const text = composer.trim()
    if (text === '' || posting) return
    setPosting(true)
    setPostError(null)
    try {
      const result = await createCommunityPost({ type: section, body: text, language })
      if (result.held) {
        setPostError('held')
        return
      }
      setComposer('')
      setComposerOpen(false)
      await refresh()
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.body?.error === 'contact_details_not_allowed'
      ) {
        setPostError('contact')
      } else {
        setPostError('error')
      }
    } finally {
      setPosting(false)
    }
  }

  function toggleThread(postId: string) {
    setOpenThreads((current) =>
      current.includes(postId) ? current.filter((id) => id !== postId) : [...current, postId],
    )
  }

  async function submitComment(postId: string) {
    const text = (commentDrafts[postId] ?? '').trim()
    if (text === '' || commentingId !== null) return
    setCommentingId(postId)
    setCommentErrors((current) => ({ ...current, [postId]: undefined }))
    try {
      const result = await createCommunityComment({ postId, body: text, language })
      if (result.held) {
        setCommentErrors((current) => ({ ...current, [postId]: 'held' }))
        return
      }
      setCommentDrafts((current) => ({ ...current, [postId]: '' }))
      await refresh()
    } catch (error) {
      let kind: WriteError = 'error'
      if (error instanceof ApiError && error.body?.error === 'contact_details_not_allowed') {
        kind = 'contact'
      } else if (error instanceof ApiError && error.body?.error === 'comments_disabled') {
        kind = 'closed'
      }
      setCommentErrors((current) => ({ ...current, [postId]: kind }))
    } finally {
      setCommentingId(null)
    }
  }

  async function react(post: CommunityPost, reaction: CommunityReaction) {
    setActionErrorId(null)
    try {
      await setCommunityReaction(post.id, post.my_reaction === reaction ? null : reaction)
      await refresh()
    } catch {
      setActionErrorId(post.id)
    }
  }

  async function toggleCommentsSwitch(post: CommunityPost) {
    setActionErrorId(null)
    try {
      await setCommunityCommentsDisabled(post.id, !post.comments_disabled)
      await refresh()
    } catch {
      setActionErrorId(post.id)
    }
  }

  async function removePost(postId: string) {
    try {
      await deleteCommunityPost(postId)
      closeMenu()
      await refresh()
    } catch {
      closeMenu()
    }
  }

  async function removeReply(commentId: string) {
    try {
      await deleteCommunityComment(commentId)
      closeMenu()
      await refresh()
    } catch {
      closeMenu()
    }
  }

  const visiblePosts = posts.filter(
    (post) => !hiddenPostSet.has(post.id) && !blockedIds.has(post.author.id),
  )

  function closeMenu() {
    setMenuOpen(null)
  }

  function hide(post: CommunityPost) {
    hidePost(post.id)
    setHiddenPosts(readHiddenPostIds())
    closeMenu()
  }

  function hideReply(reply: CommunityReply) {
    hideComment(reply.id)
    setHiddenComments(readHiddenCommentIds())
    closeMenu()
  }

  function block(author: BlockedMember) {
    blockMember(author)
    setBlocked(readBlockedMembers())
    closeMenu()
  }

  function openReport(target: ReportTarget) {
    setReportTarget(target)
    setReportReason(null)
    setReportStatus('idle')
    closeMenu()
  }

  async function sendReport() {
    if (!reportTarget || !reportReason || reportStatus === 'sending') return
    const targetType: FlagTargetType =
      reportTarget.kind === 'person' ? 'user' : reportTarget.kind === 'reply' ? 'comment' : 'post'
    const targetId = reportTarget.targetId

    if (wasReported(targetType, targetId, reportReason)) {
      setReportStatus('thanks')
      return
    }

    setReportStatus('sending')
    try {
      await submitCommunityFlag({
        target_type: targetType,
        target_id: targetId,
        reason: reportReason,
      })
      markReported(targetType, targetId, reportReason)
      setReportStatus('thanks')
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        markReported(targetType, targetId, reportReason)
        setReportStatus('thanks')
        return
      }
      setReportStatus('error')
    }
  }

  function reportMenu(post: CommunityPost, author: BlockedMember, reply?: CommunityReply) {
    const kind = reply ? 'reply' : 'post'
    const targetId = reply ? reply.id : post.id
    const menuId = reply ? `reply-${reply.id}` : `post-${post.id}`
    return (
      <div className="relative">
        <button
          type="button"
          data-testid={`community-menu-${menuId}`}
          aria-label={t('community.menu')}
          onClick={() => setMenuOpen((current) => (current === menuId ? null : menuId))}
          className="min-h-[48px] min-w-[48px] rounded-full text-lg leading-none text-secondary-text hover:bg-surface-peach"
        >
          ⋯
        </button>
        {menuOpen === menuId && (
          <div
            role="menu"
            className="absolute right-0 z-20 mt-1 w-56 rounded-lg border border-outline bg-surface-card p-1 shadow-soft"
          >
            <MenuButton
              label={t('community.hide')}
              testId={`community-hide-${menuId}`}
              onClick={() => (reply ? hideReply(reply) : hide(post))}
            />
            <MenuButton
              label={t('community.block')}
              testId={`community-block-${menuId}`}
              onClick={() => block(author)}
            />
            <MenuButton
              label={t(kind === 'reply' ? 'community.reportReply' : 'community.reportPost')}
              testId={`community-report-${menuId}`}
              onClick={() => openReport({ kind, targetId, menuId })}
            />
            <MenuButton
              label={t('community.reportPerson')}
              testId={`community-report-user-${menuId}`}
              onClick={() =>
                openReport({ kind: 'person', targetId: author.id, menuId })
              }
            />
            {(reply ? reply.can_delete : post.can_delete) && (
              <MenuButton
                label={t('community.delete')}
                testId={`community-delete-${menuId}`}
                onClick={() => (reply ? void removeReply(reply.id) : void removePost(post.id))}
              />
            )}
          </div>
        )}
      </div>
    )
  }

  const title = t(isQuestion ? 'community.tabQuestions' : 'community.tabExperiences')
  const intro = t(isQuestion ? 'community.questionsIntro' : 'community.experiencesIntro')

  return (
    <section data-testid="community" data-section={section} className="space-y-4 pb-8">
      <button
        type="button"
        onClick={onBack}
        data-testid="community-back"
        className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface"
      >
        {t('community.back')}
      </button>

      <div className="flex items-start justify-between gap-3">
        <h1 className="min-w-0 flex-1 font-headline text-display-lg-mobile text-on-surface leading-snug">
          {title}
        </h1>
        <button
          type="button"
          onClick={() => setComposerOpen(true)}
          data-testid="community-new-post"
          aria-label={t('community.newPost')}
          className="inline-flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-full bg-primary font-label text-display-lg-mobile leading-none text-on-primary"
        >
          <span aria-hidden="true">+</span>
        </button>
      </div>

      <p
        data-testid="community-intro"
        className="text-body-md leading-relaxed text-secondary-text"
      >
        {intro}
      </p>

      <p
        data-testid="community-banner"
        className="rounded-lg border border-outline bg-surface-peach px-4 py-3 text-body-md leading-relaxed text-on-surface"
      >
        {t('community.banner')}
      </p>

      {isQuestion && (
        <p
          data-testid="community-pinned-note"
          className="rounded-lg border border-outline bg-sage-tint px-4 py-3 text-body-md leading-relaxed text-on-surface"
        >
          {t('community.pinnedNote')}
        </p>
      )}

      {loading && <p className="rounded-lg border border-outline bg-surface-card px-4 py-3 text-body-md text-secondary-text">{t('community.loading')}</p>}
      {loadError && (
        <p role="alert" className="rounded-lg border border-outline bg-surface-card px-4 py-3 text-body-md text-secondary-text">
          {t('community.error')}
        </p>
      )}
      {!loading && !loadError && visiblePosts.length === 0 && (
        <p className="rounded-lg border border-outline bg-surface-card px-4 py-3 text-body-md text-secondary-text">{t('community.empty')}</p>
      )}

      <div className="space-y-3">
        {visiblePosts.map((post) => {
          const replies = post.replies.filter(
            (reply) =>
              !hiddenCommentSet.has(reply.id) && !blockedIds.has(reply.author.id),
          )
          const threadOpen = openThreads.includes(post.id)
          return (
            <article
              key={post.id}
              data-testid="community-post"
              data-post-id={post.id}
              data-author-id={post.author.id}
              className="rounded-lg border border-outline bg-surface-card p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 font-label text-label-lg text-on-surface">
                  {post.author.pseudonym}
                </p>
                {reportMenu(post, post.author)}
              </div>
              <p className="mt-3 text-body-md leading-relaxed text-on-surface">{post.body}</p>

              {isQuestion && (
                <div className="mt-3 space-y-3 border-t border-outline pt-3">
                  <div className="flex flex-wrap gap-2">
                    {COMMUNITY_REACTIONS.map((reaction) => {
                      const pressed = post.my_reaction === reaction
                      return (
                        <button
                          key={reaction}
                          type="button"
                          aria-label={t(`community.react.${reaction}`)}
                          aria-pressed={pressed}
                          title={t(`community.react.${reaction}`)}
                          data-testid={`community-react-${reaction}-${post.id}`}
                          onClick={() => void react(post, reaction)}
                          className={
                            pressed
                              ? 'inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full border border-primary bg-sage-tint text-xl leading-none'
                              : 'inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full border border-outline bg-surface text-xl leading-none'
                          }
                        >
                          <span aria-hidden="true">{REACTION_EMOJI[reaction]}</span>
                        </button>
                      )
                    })}
                    <button
                      type="button"
                      aria-expanded={threadOpen}
                      data-testid={`community-comments-toggle-${post.id}`}
                      onClick={() => toggleThread(post.id)}
                      className="min-h-[48px] rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface"
                    >
                      {threadOpen
                        ? t('community.hideComments')
                        : `${t('community.comments')} (${replies.length})`}
                    </button>
                  </div>

                  {actionErrorId === post.id && (
                    <p role="alert" className="text-label-md text-secondary-text">
                      {t('community.actionError')}
                    </p>
                  )}

                  {threadOpen && (
                    <>
                      {post.can_delete && (
                        <button
                          type="button"
                          onClick={() => void toggleCommentsSwitch(post)}
                          data-testid={`community-comments-switch-${post.id}`}
                          className="min-h-[48px] rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface"
                        >
                          {post.comments_disabled
                            ? t('community.turnCommentsOn')
                            : t('community.turnCommentsOff')}
                        </button>
                      )}

                      {replies.map((reply) => (
                        <div
                          key={reply.id}
                          data-testid="community-reply"
                          data-reply-id={reply.id}
                          className="rounded-md border border-outline bg-surface p-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <p className="min-w-0 font-label text-label-md text-secondary-text">
                              {reply.author.pseudonym}
                            </p>
                            {reportMenu(post, reply.author, reply)}
                          </div>
                          <p className="mt-2 text-base leading-relaxed text-on-surface">
                            {reply.body}
                          </p>
                        </div>
                      ))}

                      {post.comments_disabled ? (
                        <p
                          data-testid={`community-comments-off-${post.id}`}
                          className="rounded-md border border-outline bg-surface p-3 text-label-md leading-relaxed text-secondary-text"
                        >
                          {t('community.commentsOff')}
                        </p>
                      ) : (
                        <div>
                          <label
                            htmlFor={`community-comment-${post.id}`}
                            className="font-label text-label-md text-on-surface"
                          >
                            {t('community.commentButton')}
                          </label>
                          <textarea
                            id={`community-comment-${post.id}`}
                            data-testid={`community-comment-input-${post.id}`}
                            value={commentDrafts[post.id] ?? ''}
                            onChange={(event) => {
                              setCommentDrafts((current) => ({
                                ...current,
                                [post.id]: event.target.value,
                              }))
                              setCommentErrors((current) => ({
                                ...current,
                                [post.id]: undefined,
                              }))
                            }}
                            rows={2}
                            maxLength={1000}
                            placeholder={t('community.commentPlaceholder')}
                            className="mt-1 w-full rounded-md border border-outline bg-surface p-3 text-body-md text-on-surface placeholder:text-secondary-text"
                          />
                          <button
                            type="button"
                            onClick={() => void submitComment(post.id)}
                            disabled={
                              commentingId !== null ||
                              (commentDrafts[post.id] ?? '').trim() === ''
                            }
                            data-testid={`community-comment-submit-${post.id}`}
                            className="mt-2 min-h-[48px] rounded-full bg-primary px-4 py-2 font-label text-label-md font-semibold text-on-primary disabled:opacity-60"
                          >
                            {commentingId === post.id
                              ? t('community.commenting')
                              : t('community.commentButton')}
                          </button>
                          {commentErrors[post.id] === 'contact' && (
                            <p role="alert" className="mt-2 text-label-md text-secondary-text">
                              {t('community.contactWarning')}
                            </p>
                          )}
                          {commentErrors[post.id] === 'closed' && (
                            <p role="alert" className="mt-2 text-label-md text-secondary-text">
                              {t('community.commentsOff')}
                            </p>
                          )}
                          {commentErrors[post.id] === 'error' && (
                            <p role="alert" className="mt-2 text-label-md text-secondary-text">
                              {t('community.writeError')}
                            </p>
                          )}
                          {commentErrors[post.id] === 'held' && (
                            <div className="mt-2 rounded-lg border border-outline bg-rose-tint p-3 text-body-md leading-relaxed text-on-surface">
                              <p>{t('community.heldDanger')}</p>
                              <button
                                type="button"
                                onClick={onOpenCrisis}
                                className="mt-2 min-h-[48px] rounded-full bg-primary px-4 py-2 font-label text-label-md text-on-primary"
                              >
                                {t('community.heldDangerCta')}
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </article>
          )
        })}
      </div>

      {composerOpen && (
        <Sheet
          open
          onClose={closeComposer}
          title={t(isQuestion ? 'community.composeQuestion' : 'community.composeExperience')}
          testId="community-composer-sheet"
          closeLabel={t('community.close')}
        >
          <p className="text-body-md leading-relaxed text-on-surface">
            {t('community.encourage')}
          </p>
          <p className="text-label-md leading-relaxed text-secondary-text">
            {t('community.composeHint')}
          </p>
          <textarea
            id="community-composer"
            aria-label={t(isQuestion ? 'community.composeQuestion' : 'community.composeExperience')}
            data-testid="community-composer"
            value={composer}
            onChange={(event) => {
              setComposer(event.target.value)
              if (postError) setPostError(null)
            }}
            rows={4}
            maxLength={1000}
            placeholder={t(
              isQuestion
                ? 'community.composePlaceholderQuestion'
                : 'community.composePlaceholderExperience',
            )}
            className="w-full rounded-md border border-outline bg-surface p-3 text-body-md text-on-surface placeholder:text-secondary-text"
          />
          <div className="flex items-center justify-between gap-3">
            <span className="font-label text-label-md text-secondary-text">{composer.length}/1000</span>
            <button
              type="button"
              onClick={() => void submitPost()}
              disabled={posting || composer.trim() === ''}
              data-testid="community-post-submit"
              className="min-h-[48px] rounded-full bg-primary px-4 py-2 font-label text-label-lg font-semibold text-on-primary disabled:opacity-60"
            >
              {posting ? t('community.posting') : t('community.postButton')}
            </button>
          </div>
          {postError === 'contact' && (
            <p role="alert" className="text-label-md text-secondary-text">
              {t('community.contactWarning')}
            </p>
          )}
          {postError === 'error' && (
            <p role="alert" className="text-label-md text-secondary-text">
              {t('community.writeError')}
            </p>
          )}
          {postError === 'held' && (
            <div
              data-testid="community-held-danger"
              className="rounded-lg border border-outline bg-rose-tint p-3 text-body-md leading-relaxed text-on-surface"
            >
              <p>{t('community.heldDanger')}</p>
              <button
                type="button"
                onClick={onOpenCrisis}
                data-testid="community-held-danger-cta"
                className="mt-2 min-h-[48px] rounded-full bg-primary px-4 py-2 font-label text-label-md text-on-primary"
              >
                {t('community.heldDangerCta')}
              </button>
            </div>
          )}
        </Sheet>
      )}

      {reportTarget && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-on-surface/40 p-4 sm:items-center"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setReportTarget(null)
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t('community.reportTitle')}
            data-testid="community-report-dialog"
            className="w-full max-w-md rounded-lg border border-outline bg-surface-card p-5 shadow-soft"
          >
            {reportStatus === 'thanks' ? (
              <>
                <p data-testid="community-report-thanks" role="status" className="text-base leading-relaxed">
                  {t('community.reportThanks')}
                </p>
                <button
                  type="button"
                  onClick={() => setReportTarget(null)}
                  className="mt-4 min-h-[48px] w-full rounded-full bg-primary px-4 py-3 font-label text-label-lg font-semibold text-on-primary"
                >
                  {t('community.close')}
                </button>
              </>
            ) : (
              <>
                <h2 className="font-headline text-headline-md text-on-surface">{t('community.reportTitle')}</h2>
                <p className="mt-1 text-body-md leading-relaxed text-secondary-text">
                  {t('community.reportBody')}
                </p>
                <div className="mt-3 space-y-2">
                  {FLAG_REASONS.map((reason) => (
                    <button
                      key={reason.key}
                      type="button"
                      aria-pressed={reportReason === reason.key}
                      data-testid={`community-reason-${reason.key}`}
                      onClick={() => setReportReason(reason.key)}
                      className={
                        reportReason === reason.key
                          ? 'min-h-[48px] w-full rounded-md border border-primary bg-sage-tint px-3 py-2 text-left font-label text-label-md text-on-surface'
                          : 'min-h-[48px] w-full rounded-lg border border-outline bg-surface-card px-3 py-2 text-left font-label text-label-md text-on-surface'
                      }
                    >
                      {t(reason.label)}
                    </button>
                  ))}
                </div>
                {reportStatus === 'error' && (
                  <p role="alert" className="mt-3 font-label text-label-md text-secondary-text">
                    {t('community.reportError')}
                  </p>
                )}
                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setReportTarget(null)}
                    className="min-h-[48px] flex-1 rounded-full border border-outline bg-surface-card px-3 py-2 font-label text-label-md text-on-surface"
                  >
                    {t('community.reportCancel')}
                  </button>
                  <button
                    type="button"
                    onClick={() => void sendReport()}
                    disabled={!reportReason || reportStatus === 'sending'}
                    data-testid="community-report-send"
                    className="min-h-[48px] flex-1 rounded-full bg-primary px-3 py-2 font-label text-label-md font-semibold text-on-primary disabled:opacity-60"
                  >
                    {reportStatus === 'sending'
                      ? t('community.reportSending')
                      : t('community.reportSend')}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  )
}

function MenuButton({
  label,
  testId,
  onClick,
}: {
  label: string
  testId: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      data-testid={testId}
      className="block min-h-[48px] w-full rounded-md px-3 py-2 text-left font-label text-label-md text-on-surface hover:bg-surface-peach"
    >
      {label}
    </button>
  )
}
