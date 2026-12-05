import { useState, type ReactNode } from 'react'
import { ChatIcon, EraserIcon, HelpIcon, LockIcon } from './Icons'
import { Button, Card } from './ui'
import type { PrivateEntryRecord } from '../lib/privateEntry'
import { readBlockedMembers, unblockMember, type BlockedMember } from '../lib/community'

interface ProfileProps {
  entry: PrivateEntryRecord
  t: (key: string) => string
  onPrivateEntry: () => void
  onTelegram: () => void
  onUnder18: () => void
  onClearSession: () => void
}

export function Profile({
  entry,
  t,
  onPrivateEntry,
  onTelegram,
  onUnder18,
  onClearSession,
}: ProfileProps) {
  const [blocked, setBlocked] = useState<BlockedMember[]>(() => readBlockedMembers())

  function unblock(id: string) {
    unblockMember(id)
    setBlocked(readBlockedMembers())
  }

  return (
    <section data-testid="profile-screen" className="space-y-4 pb-8">
      <h1 className="font-headline text-display-lg-mobile text-on-surface">{t('profile.title')}</h1>

      <Card tone="white" className="divide-y divide-outline p-0">
        <ProfileRow
          icon={<LockIcon className="h-5 w-5" />}
          title={t('profile.private')}
          detail={entry.status === 'set_up' ? t('private.statusSetUp') : t('private.statusOff')}
          onClick={onPrivateEntry}
          testId="profile-private-entry"
        />
        <ProfileRow
          icon={<ChatIcon className="h-5 w-5" />}
          title={t('profile.telegram')}
          onClick={onTelegram}
          testId="profile-telegram"
        />
        <ProfileRow
          icon={<HelpIcon className="h-5 w-5" />}
          title={t('profile.under18')}
          onClick={onUnder18}
          testId="profile-under18"
        />
      </Card>

      <section className="space-y-2">
        <h2 className="font-label text-label-md font-semibold text-secondary-text">
          {t('profile.blockedMembers')}
        </h2>
        <div data-testid="profile-blocked-list" className="space-y-2">
          {blocked.length === 0 ? (
            <p className="rounded-lg border border-outline bg-surface-card px-4 py-3 text-body-md text-secondary-text">
              {t('profile.noBlocked')}
            </p>
          ) : (
            blocked.map((member) => (
              <div
                key={member.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-outline bg-surface-card px-4 py-3"
              >
                <span className="font-label text-label-lg text-on-surface">{member.pseudonym}</span>
                <button
                  type="button"
                  onClick={() => unblock(member.id)}
                  data-testid={`profile-unblock-${member.id}`}
                  className="min-h-[48px] rounded-full border border-outline bg-surface px-4 py-2 font-label text-label-md text-on-surface"
                >
                  {t('profile.unblock')}
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      <Button
        full
        variant="rose"
        onClick={onClearSession}
        data-testid="profile-clear-session"
        icon={<EraserIcon className="h-5 w-5" />}
      >
        {t('profile.clear')}
      </Button>

      <p className="text-label-md leading-relaxed text-secondary-text">{t('profile.privacyNote')}</p>
    </section>
  )
}

function ProfileRow({
  icon,
  title,
  detail,
  onClick,
  testId,
}: {
  icon: ReactNode
  title: string
  detail?: string
  onClick: () => void
  testId: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testId}
      className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors first:rounded-t-lg last:rounded-b-lg hover:bg-surface-peach"
    >
      <span className="flex min-w-0 items-center gap-3">
        <span className="text-secondary-text">{icon}</span>
        <span className="font-body text-body-md text-on-surface">{title}</span>
      </span>
      {detail && <span className="font-label text-label-md text-secondary-text">{detail}</span>}
    </button>
  )
}
