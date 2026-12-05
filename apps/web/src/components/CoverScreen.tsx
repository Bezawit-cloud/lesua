import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { LanguageSwitcher } from './LanguageSwitcher'
import { Logo } from './Logo'
import { ConfirmDialog } from './ConfirmDialog'
import { ChevronIcon } from './Icons'
import {
  LaptopWoman,
  MarketStall,
  SavingsNotebook,
  SewingWorkshop,
  StudentBooks,
} from './CoverArt'
import { verifyPin, type PrivateEntryRecord } from '../lib/privateEntry'
import type { Language } from '../i18n'

type CoverTab = 'home' | 'opportunities' | 'learn' | 'profile'

interface CoverScreenProps {
  language: Language
  onLanguageChange: (language: Language) => void
  entry: PrivateEntryRecord
  onUnlock: () => void
  onReset: () => void
  t: (key: string) => string
}

const LONG_PRESS_MS = 2000

export function CoverScreen({
  language,
  onLanguageChange,
  entry,
  onUnlock,
  onReset,
  t,
}: CoverScreenProps) {
  const [tab, setTab] = useState<CoverTab>('home')
  const [pinOpen, setPinOpen] = useState(false)
  const [pin, setPin] = useState('')
  const [resetOpen, setResetOpen] = useState(false)
  const timer = useRef<number | null>(null)

  function clearTimer() {
    if (timer.current !== null) {
      window.clearTimeout(timer.current)
      timer.current = null
    }
  }

  // The only unlock gesture is a long press. With a PIN, it opens the PIN
  // sheet; with gesture-only, it unlocks directly. A short tap does nothing,
  // so the cover never flashes a PIN prompt at a casual tap.
  function handlePointerDown() {
    clearTimer()
    timer.current = window.setTimeout(() => {
      timer.current = null
      if (entry.method === 'pin') setPinOpen(true)
      else onUnlock()
    }, LONG_PRESS_MS)
  }

  function handlePointerUp() {
    clearTimer()
  }

  async function submitPin(event: FormEvent) {
    event.preventDefault()
    const ok = await verifyPin(pin)
    setPin('')
    setPinOpen(false)
    // A wrong PIN closes silently. No error, no hint, same cover screen.
    if (ok) onUnlock()
  }

  return (
    <div className="min-h-dvh bg-surface text-on-surface" data-testid="cover-screen">
      <header className="border-b border-outline">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-3">
          <button
            type="button"
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            onPointerLeave={clearTimer}
            onPointerCancel={clearTimer}
            onContextMenu={(event) => event.preventDefault()}
            data-testid="cover-logo"
            aria-label={t('app.name')}
            className="flex items-center gap-2 rounded-lg"
          >
            <Logo loading="eager" />
            <span className="font-title text-title-md text-on-surface">{t('app.name')}</span>
          </button>
          <LanguageSwitcher
            language={language}
            onChange={onLanguageChange}
            label={t('language.label')}
            previewLabel={t('language.preview')}
            compact
          />
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 pb-24 pt-5">
        {tab === 'home' && <CoverHome t={t} onSeeAll={() => setTab('opportunities')} />}
        {tab === 'opportunities' && <CoverOpportunities t={t} />}
        {tab === 'learn' && <CoverLearn t={t} />}
        {tab === 'profile' && <CoverProfile t={t} onReset={() => setResetOpen(true)} />}
      </main>

      <nav className="safe-bottom fixed inset-x-0 bottom-0 border-t border-outline bg-surface/95 backdrop-blur">
        <div className="mx-auto grid max-w-2xl grid-cols-4">
          <NavButton
            label={t('cover.navHome')}
            active={tab === 'home'}
            onClick={() => setTab('home')}
            testId="cover-nav-home"
          />
          <NavButton
            label={t('cover.navOpportunities')}
            active={tab === 'opportunities'}
            onClick={() => setTab('opportunities')}
            testId="cover-nav-opportunities"
          />
          <NavButton
            label={t('cover.navLearn')}
            active={tab === 'learn'}
            onClick={() => setTab('learn')}
            testId="cover-nav-learn"
          />
          <NavButton
            label={t('cover.navProfile')}
            active={tab === 'profile'}
            onClick={() => setTab('profile')}
            testId="cover-nav-profile"
          />
        </div>
      </nav>

      {pinOpen && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-on-surface/40 p-4 sm:items-center">
          <form
            onSubmit={submitPin}
            role="dialog"
            aria-modal="true"
            aria-label={t('pin.title')}
            data-testid="cover-pin-sheet"
            className="w-full max-w-sm rounded-lg border border-outline bg-surface-card p-5 shadow-soft"
          >
            <h2 className="font-title text-title-md text-on-surface">{t('pin.title')}</h2>
            <label className="mt-3 block">
              <span className="font-label text-label-md text-secondary-text">{t('pin.enter')}</span>
              <input
                type="password"
                inputMode="numeric"
                autoComplete="off"
                pattern="\d*"
                maxLength={6}
                value={pin}
                onChange={(event) => setPin(event.target.value.replace(/\D/g, '').slice(0, 6))}
                data-testid="cover-pin-input"
                autoFocus
                className="mt-1 w-full rounded-md border border-outline bg-surface px-4 py-3 font-mono text-mono-md tracking-[0.4em] text-on-surface"
              />
            </label>
            <div className="mt-4 flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setPin('')
                  setPinOpen(false)
                }}
                data-testid="cover-pin-cancel"
                className="min-h-[48px] flex-1 rounded-full border border-outline bg-surface-card px-4 py-3 font-label text-label-md text-on-surface"
              >
                {t('pin.cancel')}
              </button>
              <button
                type="submit"
                data-testid="cover-pin-submit"
                className="min-h-[48px] flex-1 rounded-full bg-primary px-4 py-3 font-label text-label-md font-semibold text-on-primary"
              >
                {t('private.unlock')}
              </button>
            </div>
          </form>
        </div>
      )}

      {resetOpen && (
        <ConfirmDialog
          testId="cover-reset-dialog"
          title={t('cover.resetConfirm')}
          body={t('cover.resetBody')}
          confirmLabel={t('cover.resetYes')}
          cancelLabel={t('cover.resetCancel')}
          onConfirm={() => {
            setResetOpen(false)
            onReset()
          }}
          onCancel={() => setResetOpen(false)}
        />
      )}
    </div>
  )
}

function NavButton({
  label,
  active,
  onClick,
  testId,
}: {
  label: string
  active: boolean
  onClick: () => void
  testId: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testId}
      aria-current={active ? 'page' : undefined}
      className={[
        'min-h-[48px] px-1 py-2 text-center text-label-md',
        active ? 'font-semibold text-primary' : 'text-secondary-text',
      ].join(' ')}
    >
      {label}
    </button>
  )
}

function SampleTag({ t }: { t: (key: string) => string }) {
  return (
    <span className="rounded-full bg-surface px-2.5 py-0.5 font-label text-label-md text-secondary-text">
      {t('cover.sample')}
    </span>
  )
}

function CoverHome({ t, onSeeAll }: { t: (key: string) => string; onSeeAll: () => void }) {
  return (
    <div>
      <p className="font-label text-label-md text-secondary-text">{t('cover.greeting')}</p>
      <h1 className="mt-1 font-headline text-display-lg-mobile text-on-surface leading-snug">{t('cover.intro')}</h1>

      <section className="mt-5 overflow-hidden rounded-lg border border-outline bg-surface-card">
        <LaptopWoman className="h-40 w-full object-cover" alt={t('illustration.laptop')} />
        <div className="p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-title text-title-md text-on-surface">{t('cover.heroTitle')}</h2>
            <SampleTag t={t} />
          </div>
          <p className="mt-1 text-body-md leading-relaxed text-secondary-text">{t('cover.heroBody')}</p>
          <button
            type="button"
            onClick={onSeeAll}
            className="mt-3 inline-flex min-h-[48px] items-center gap-1 font-label text-label-md font-semibold text-primary"
          >
            {t('cover.viewAll')}
            <ChevronIcon className="h-4 w-4" />
          </button>
        </div>
      </section>

      <section className="mt-5 space-y-3">
        <OpportunityCard
          title={t('cover.job1')}
          meta={t('cover.job1meta')}
          art={<SewingWorkshop className="h-16 w-24 rounded-lg" alt={t('illustration.sewing')} />}
          tag={<SampleTag t={t} />}
        />
        <OpportunityCard
          title={t('cover.job2')}
          meta={t('cover.job2meta')}
          art={<MarketStall className="h-16 w-24 rounded-lg" alt={t('illustration.market')} />}
          tag={<SampleTag t={t} />}
        />
        <OpportunityCard
          title={t('cover.job3')}
          meta={t('cover.job3meta')}
          art={<StudentBooks className="h-16 w-24 rounded-lg" alt={t('illustration.books')} />}
          tag={<SampleTag t={t} />}
        />
      </section>

      <section className="mt-6">
        <h2 className="font-label text-label-md font-semibold text-secondary-text">
          {t('cover.learnTitle')}
        </h2>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <LearnChip label={t('cover.learnMoney')} />
          <LearnChip label={t('cover.learnCv')} />
          <LearnChip label={t('cover.learnDigital')} />
          <LearnChip label={t('cover.learnHealth')} />
        </div>
      </section>

      <p className="mt-6 text-label-md text-secondary-text">{t('cover.illustrationCredit')}</p>
    </div>
  )
}

function CoverOpportunities({ t }: { t: (key: string) => string }) {
  return (
    <div>
      <h1 className="font-headline text-display-lg-mobile text-on-surface">{t('cover.oppsTitle')}</h1>
      <p className="mt-1 text-body-md text-secondary-text">{t('cover.oppsBody')}</p>

      <div className="mt-4 space-y-3">
        <OpportunityCard
          title={t('cover.job1')}
          meta={t('cover.job1meta')}
          art={<SewingWorkshop className="h-20 w-28 rounded-lg" alt={t('illustration.sewing')} />}
          tag={<SampleTag t={t} />}
        />
        <OpportunityCard
          title={t('cover.job2')}
          meta={t('cover.job2meta')}
          art={<MarketStall className="h-20 w-28 rounded-lg" alt={t('illustration.market')} />}
          tag={<SampleTag t={t} />}
        />
        <OpportunityCard
          title={t('cover.job3')}
          meta={t('cover.job3meta')}
          art={<LaptopWoman className="h-20 w-28 rounded-lg" alt={t('illustration.laptop')} />}
          tag={<SampleTag t={t} />}
        />
      </div>
    </div>
  )
}

function CoverLearn({ t }: { t: (key: string) => string }) {
  const lessons = [
    { key: 'cover.learnMoney', art: <SavingsNotebook className="h-16 w-24 rounded-lg" alt={t('illustration.savings')} /> },
    { key: 'cover.learnCv', art: <StudentBooks className="h-16 w-24 rounded-lg" alt={t('illustration.books')} /> },
    { key: 'cover.learnDigital', art: <LaptopWoman className="h-16 w-24 rounded-lg" alt={t('illustration.laptop')} /> },
    { key: 'cover.learnHealth', art: <SewingWorkshop className="h-16 w-24 rounded-lg" alt={t('illustration.sewing')} /> },
  ]
  return (
    <div>
      <h1 className="font-headline text-display-lg-mobile text-on-surface">{t('cover.learnTitle')}</h1>
      <p className="mt-1 font-label text-label-md text-secondary-text">{t('cover.learnBody')}</p>
      <div className="mt-4 space-y-3">
        {lessons.map((lesson) => (
          <div
            key={lesson.key}
            className="flex items-center gap-3 rounded-lg border border-outline bg-surface-card p-3 shadow-card"
          >
            {lesson.art}
            <div className="flex-1">
              <p className="font-label text-label-lg text-on-surface">{t(lesson.key)}</p>
              <SampleTag t={t} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function CoverProfile({ t, onReset }: { t: (key: string) => string; onReset: () => void }) {
  return (
    <div>
      <h1 className="font-headline text-display-lg-mobile text-on-surface">{t('cover.profileTitle')}</h1>
      <p className="mt-1 font-label text-label-md text-secondary-text">{t('cover.profileBody')}</p>

      <button
        type="button"
        onClick={onReset}
        data-testid="cover-reset"
        className="mt-6 min-h-[48px] w-full rounded-lg border border-outline bg-rose-tint px-4 py-3 text-left font-label text-label-lg text-on-surface"
      >
        {t('cover.reset')}
      </button>

      <p className="mt-6 font-label text-label-md text-secondary-text">{t('cover.illustrationCredit')}</p>
    </div>
  )
}

function OpportunityCard({
  title,
  meta,
  art,
  tag,
}: {
  title: string
  meta: string
  art: ReactNode
  tag: ReactNode
}) {
  return (
    <article className="flex items-center gap-3 rounded-lg border border-outline bg-surface-card p-3">
      {art}
      <div className="min-w-0 flex-1">
        <p className="truncate font-label text-label-lg text-on-surface">{title}</p>
        <p className="mt-0.5 text-label-md text-secondary-text">{meta}</p>
        <div className="mt-1">{tag}</div>
      </div>
    </article>
  )
}

function LearnChip({ label }: { label: string }) {
  return (
    <div className="min-h-[48px] rounded-lg border border-outline bg-surface-card px-3 py-3 font-label text-label-md leading-snug text-on-surface">
      {label}
    </div>
  )
}
