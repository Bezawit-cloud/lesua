import type { ReactNode } from 'react'
import { BinawkewHomeCard } from './BinawkewHomeCard'
import { Logo } from './Logo'
import {
  ChatIcon,
  ChevronIcon,
  HelpIcon,
  HomeIcon,
  MicIcon,
  PhoneIcon,
  UserIcon,
  WorkIcon,
} from './Icons'
import { BottomNav, Button, Card } from './ui'
import type { Language } from '../i18n'
import type { CommunityPostType } from '../lib/community'

interface FullHomeProps {
  t: (key: string) => string
  language: Language
  caseCode: string
  onOpenAssistant: () => void
  onOpenCommunity: (section: CommunityPostType) => void
  onOpenOpportunities: () => void
  onOpenBinawkew: (mode: 'list' | 'current') => void
  onOpenHelpReport: () => void
  onOpenFindSupport: () => void
  onOpenStatus: () => void
  onOpenCrisis: () => void
  onOpenProfile: () => void
}

export function FullHome({
  t,
  language,
  caseCode,
  onOpenAssistant,
  onOpenCommunity,
  onOpenOpportunities,
  onOpenBinawkew,
  onOpenHelpReport,
  onOpenFindSupport,
  onOpenStatus,
  onOpenCrisis,
  onOpenProfile,
}: FullHomeProps) {
  return (
    <section data-testid="full-home" className="pb-2">
      {/* Hero: the greeting she reads first, her case code if she has one. */}
      <Card tone="white" lift className="mt-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <h1 className="font-headline text-display-lg-mobile leading-snug text-on-surface">
              {t('home.greeting')}
            </h1>
            <p className="text-body-md leading-relaxed text-secondary-text">{t('home.welcome')}</p>
          </div>
          <Logo className="mt-0.5" />
        </div>
        {caseCode && (
          <p className="mt-3 inline-flex max-w-full items-center gap-2 rounded-full border border-outline bg-surface px-3 py-1.5 font-label text-label-md text-secondary-text">
            {t('home.caseCode')}:
            <span className="truncate font-mono text-mono-md text-on-surface">{caseCode}</span>
          </p>
        )}
      </Card>

      <div className="mt-4 space-y-3">
        <Card tone="peach" className="p-5">
          <p className="font-label text-label-md text-on-surface">{t('home.ask')}</p>
          <h2 className="mt-1 font-headline text-headline-lg text-on-surface">
            {t('home.askBody')}
          </h2>
          <div className="mt-4 flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                onClick={onOpenAssistant}
                data-testid="home-ask"
                icon={<MicIcon className="h-5 w-5" />}
              >
                {t('home.ask')}
              </Button>
              <button
                type="button"
                onClick={onOpenAssistant}
                className="min-h-[48px] px-2 font-label text-label-md text-on-surface underline"
              >
                {t('home.askWrite')}
              </button>
            </div>
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary">
              <MicIcon className="h-6 w-6" />
            </span>
          </div>
        </Card>

        <div className="grid grid-cols-2 gap-3">
          <HomeTile
            icon={<HelpIcon className="h-5 w-5" />}
            tone="bg-rose-tint"
            title={t('home.help')}
            body={t('home.helpBody')}
            testId="home-help-report"
            onClick={onOpenHelpReport}
          />
          <Card
            id="home-community"
            testId="home-community"
            tone="peach"
            aria-labelledby="home-community-title"
            className="flex min-h-[128px] flex-col gap-2 p-4"
          >
            <div className="flex items-center gap-2">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-card">
                <ChatIcon className="h-5 w-5" />
              </span>
              <h2
                id="home-community-title"
                className="min-w-0 font-title text-title-md text-on-surface"
              >
                {t('home.community')}
              </h2>
            </div>
            <p className="text-label-md leading-snug text-on-surface">
              {t('home.communityIntro')}
            </p>
            <div className="mt-auto grid gap-1.5">
              <button
                type="button"
                onClick={() => onOpenCommunity('experience')}
                data-testid="home-community-kagatemegn"
                className="flex min-h-[48px] items-center justify-between gap-2 rounded-md border border-outline bg-surface-card px-2.5 text-left transition-colors hover:bg-surface"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-peach">
                    <ChatIcon className="h-3.5 w-3.5" />
                  </span>
                  <span className="truncate font-label text-label-md text-on-surface">
                    {t('community.tabExperiences')}
                  </span>
                </span>
                <ChevronIcon className="h-4 w-4 shrink-0 text-secondary-text" />
              </button>
              <button
                type="button"
                onClick={() => onOpenCommunity('question')}
                data-testid="home-community-amakirgni"
                className="flex min-h-[48px] items-center justify-between gap-2 rounded-md border border-outline bg-surface-card px-2.5 text-left transition-colors hover:bg-surface"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sage-tint">
                    <HelpIcon className="h-3.5 w-3.5" />
                  </span>
                  <span className="truncate font-label text-label-md text-on-surface">
                    {t('community.tabQuestions')}
                  </span>
                </span>
                <ChevronIcon className="h-4 w-4 shrink-0 text-secondary-text" />
              </button>
            </div>
          </Card>
          <HomeTile
            icon={<PhoneIcon className="h-5 w-5" />}
            tone="bg-sage-tint"
            title={t('home.findSupport')}
            body={t('home.findSupportBody')}
            testId="home-find-support"
            onClick={onOpenFindSupport}
          />
          <HomeTile
            icon={<WorkIcon className="h-5 w-5" />}
            tone="bg-sage-tint"
            title={t('home.opportunities')}
            body={t('home.opportunitiesBody')}
            testId="home-opportunities"
            onClick={onOpenOpportunities}
          />
        </div>

        <Card tone="white" className="flex items-center justify-between gap-3">
          <div>
            <p className="font-title text-title-md text-on-surface">{t('home.help')}</p>
            <p className="mt-0.5 text-label-md text-secondary-text">{t('home.helpBody')}</p>
          </div>
          <Button
            variant="rose"
            onClick={onOpenCrisis}
            data-testid="home-crisis"
            className="shrink-0"
          >
            {t('home.openNow')}
          </Button>
        </Card>

        <BinawkewHomeCard
          language={language}
          t={t}
          onReadMore={() => onOpenBinawkew('current')}
        />

        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={onOpenStatus} data-testid="home-check-status">
            {t('helpReport.status')}
          </Button>
          <Button variant="secondary" onClick={onOpenProfile} data-testid="home-profile">
            {t('home.profile')}
          </Button>
        </div>

      </div>

      <BottomNav
        label={t('cover.navHome')}
        items={[
          {
            key: 'home',
            label: t('cover.navHome'),
            icon: <HomeIcon className="h-5 w-5" />,
            active: true,
            onClick: () => window.scrollTo({ top: 0 }),
            testId: 'nav-home',
          },
          {
            key: 'community',
            label: t('home.community'),
            icon: <ChatIcon className="h-5 w-5" />,
            onClick: () =>
              document.getElementById('home-community')?.scrollIntoView({ block: 'start' }),
            testId: 'nav-community',
          },
          {
            key: 'help',
            label: t('help.button'),
            icon: <HelpIcon className="h-5 w-5" />,
            onClick: onOpenHelpReport,
            testId: 'nav-help',
          },
          {
            key: 'opportunities',
            label: t('opportunities.tileJob'),
            icon: <WorkIcon className="h-5 w-5" />,
            onClick: onOpenOpportunities,
            testId: 'nav-opportunities',
          },
          {
            key: 'profile',
            label: t('cover.navProfile'),
            icon: <UserIcon className="h-5 w-5" />,
            onClick: onOpenProfile,
            testId: 'nav-profile',
          },
        ]}
      />
    </section>
  )
}

function HomeTile({
  icon,
  tone,
  title,
  body,
  testId,
  onClick,
}: {
  icon: ReactNode
  tone: string
  title: string
  body: string
  testId: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testId}
      className="flex min-h-[128px] flex-col gap-3 rounded-lg border border-outline bg-surface-card p-4 text-left transition-colors hover:bg-surface-peach"
    >
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${tone}`}>
        {icon}
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="font-title text-title-md text-on-surface">{title}</span>
        <span className="font-label text-label-md text-secondary-text">{body}</span>
      </span>
    </button>
  )
}
