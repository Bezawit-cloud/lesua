import { useCallback, useState } from 'react'
import { readUrlState } from './config'
import { AskLeswa } from './components/AskLeswa'
import { Binawkew } from './components/Binawkew'
import { Community } from './components/Community'
import { Opportunities } from './components/Opportunities'
import { ConfirmDialog } from './components/ConfirmDialog'
import { CoverScreen } from './components/CoverScreen'
import { CrisisCard } from './components/CrisisCard'
import { FindSupport } from './components/FindSupport'
import { FullHeader } from './components/FullHeader'
import { FullHome } from './components/FullHome'
import { HelpReport } from './components/HelpReport'
import { PrivacySheet } from './components/PrivacySheet'
import { PrivateEntryPanel } from './components/PrivateEntryPanel'
import { PrivateEntrySetup } from './components/PrivateEntrySetup'
import { Profile } from './components/Profile'
import {
  LanguageStep,
  PrivateEntryChoice,
  PromisesStep,
  TelegramNoteStep,
} from './components/Onboarding'
import { ReportFlow } from './components/ReportFlow'
import { ReportStatus } from './components/ReportStatus'
import { TelegramHonesty, Under18Stop } from './components/StaticScreens'
import { UnlockHint } from './components/UnlockHint'
import { useQuickExit } from './hooks/useQuickExit'
import { useReturnToCover } from './hooks/useReturnToCover'
import { translate, type Language } from './i18n'
import { readLanguage, writeLanguage } from './lib/language'
import type { CommunityPostType } from './lib/community'
import {
  readPrivateEntry,
  setPrivateEntryStatus,
  setUpGestureOnly,
  type PrivateEntryRecord,
} from './lib/privateEntry'
import { quickExit } from './lib/quickExit'
import { clearDraftAndSessionStorage, clearEverything, loadSession } from './lib/session'
import { KEYS, readString, writeString } from './lib/storage'

type Screen =
  | 'cover'
  | 'onboarding-language'
  | 'onboarding-promises'
  | 'onboarding-private'
  | 'onboarding-setup'
  | 'onboarding-telegram'
  | 'home'
  | 'assistant'
  | 'community'
  | 'binawkew'
  | 'opportunities'
  | 'profile'
  | 'private-entry'
  | 'private-setup'
  | 'crisis'
  | 'under18'
  | 'telegram'
  | 'help'
  | 'find-support'
  | 'report'
  | 'status'

interface InitialState {
  language: Language
  entry: PrivateEntryRecord
  screen: Screen
}

function computeInitial(): InitialState {
  const url = readUrlState(window.location.search)
  const entry = readPrivateEntry()
  const language = readLanguage(window.localStorage)
  const onboarded = readString(window.localStorage, KEYS.onboarded) === '1'

  let screen: Screen
  if (url.demoFull) {
    screen = 'home'
  } else if (entry.status === 'set_up') {
    screen = 'cover'
  } else if (!onboarded) {
    screen = 'onboarding-language'
  } else if (url.screen === 'under18') {
    screen = 'under18'
  } else if (url.screen === 'telegram') {
    screen = 'telegram'
  } else {
    screen = 'home'
  }

  // A crisis deep link is a deliberate safety exception, but never from cover.
  if (url.crisis && (url.demoFull || (onboarded && entry.status !== 'set_up'))) {
    screen = 'crisis'
  }

  return { language, entry, screen }
}

export default function App() {
  const [initial] = useState(computeInitial)
  const [language, setLanguage] = useState<Language>(initial.language)
  const [entry, setEntry] = useState<PrivateEntryRecord>(initial.entry)
  const [screen, setScreen] = useState<Screen>(initial.screen)
  const [communitySection, setCommunitySection] = useState<CommunityPostType>('experience')
  const [binawkewStart, setBinawkewStart] = useState<'list' | 'current'>('list')
  const [findSupportBack, setFindSupportBack] = useState<Screen>('help')
  const [caseCode, setCaseCode] = useState(() => loadSession().caseCode)
  const [privacyOpen, setPrivacyOpen] = useState(false)
  const [clearConfirm, setClearConfirm] = useState(false)
  const [hintVisible, setHintVisible] = useState(false)
  const [setupMode, setSetupMode] = useState<'create' | 'change'>('create')

  const t = useCallback((key: string) => translate(language, key).text, [language])
  const fallback = language === 'om' || language === 'ti'

  const finishOnboarding = useCallback((target: 'home' | 'cover') => {
    writeString(window.localStorage, KEYS.onboarded, '1')
    writeString(window.localStorage, KEYS.telegramNoteSeen, '1')
    setScreen(target)
  }, [])

  const switchToCover = useCallback(() => {
    if (entry.status !== 'set_up') return
    // Same local clearing as quick exit, but without closing the app.
    clearDraftAndSessionStorage()
    setCaseCode('')
    setPrivacyOpen(false)
    setScreen('cover')
  }, [entry.status])

  const clearSession = useCallback(() => {
    clearEverything()
    setLanguage('am')
    setEntry(readPrivateEntry())
    setCaseCode('')
    setHintVisible(false)
    setPrivacyOpen(false)
    setClearConfirm(false)
    setScreen('onboarding-language')
  }, [])

  const unlock = useCallback(() => {
    setHintVisible(false)
    setScreen('home')
  }, [])

  // The library clears sessionStorage; this also clears on-screen state for
  // the Telegram close path, where no page navigation happens.
  const handleQuickExit = useCallback(() => {
    setCaseCode('')
    setPrivacyOpen(false)
    setClearConfirm(false)
    quickExit()
  }, [])

  useQuickExit(screen !== 'cover', handleQuickExit)
  useReturnToCover(screen !== 'cover' && entry.status === 'set_up', switchToCover)

  const handleLanguageChange = (next: Language) => {
    setLanguage(next)
    writeLanguage(window.localStorage, next)
  }

  const handleSetupDone = (record: PrivateEntryRecord) => {
    setEntry(record)
    setHintVisible(true)
    setScreen(screen === 'onboarding-setup' ? 'onboarding-telegram' : 'private-entry')
  }

  const handleSetupCancel = () => {
    setScreen(screen === 'onboarding-setup' ? 'onboarding-private' : 'private-entry')
  }

  const handleHideNow = () => {
    if (entry.status !== 'set_up') {
      const record = setUpGestureOnly()
      setEntry(record)
    }
    finishOnboarding('cover')
  }

  const handleNotNow = () => {
    const record = setPrivateEntryStatus('later')
    setEntry(record)
    setScreen('onboarding-telegram')
  }

  const handleDecline = () => {
    const record = setPrivateEntryStatus('declined')
    setEntry(record)
    setScreen('onboarding-telegram')
  }

  const handleTurnOff = () => {
    const record = setPrivateEntryStatus('declined')
    setEntry(record)
    setScreen('profile')
  }

  const content = (() => {
    switch (screen) {
      case 'onboarding-language':
        return (
          <LanguageStep
            language={language}
            onLanguageChange={handleLanguageChange}
            onContinue={() => {
              writeLanguage(window.localStorage, language)
              setScreen('onboarding-promises')
            }}
            onHelp={() => setScreen('crisis')}
            onClose={handleQuickExit}
            t={t}
          />
        )
      case 'onboarding-promises':
        return <PromisesStep language={language} onContinue={() => setScreen('onboarding-private')} t={t} />
      case 'onboarding-private':
        return (
          <PrivateEntryChoice
            onSetUpNow={() => {
              setSetupMode('create')
              setScreen('onboarding-setup')
            }}
            onNotNow={handleNotNow}
            onDecline={handleDecline}
            t={t}
          />
        )
      case 'onboarding-setup':
      case 'private-setup':
        return (
          <PrivateEntrySetup
            mode={setupMode}
            onDone={handleSetupDone}
            onCancel={handleSetupCancel}
            t={t}
          />
        )
      case 'onboarding-telegram':
        return (
          <TelegramNoteStep
            onHideNow={handleHideNow}
            onLater={() => finishOnboarding('home')}
            t={t}
          />
        )
      case 'home':
        return (
          <>
            {hintVisible && (
              <UnlockHint
                t={t}
                onTry={() => {
                  setHintVisible(false)
                  switchToCover()
                }}
                onDismiss={() => setHintVisible(false)}
              />
            )}
            <FullHome
              t={t}
              language={language}
              caseCode={caseCode}
              onOpenAssistant={() => setScreen('assistant')}
              onOpenCommunity={(section) => {
                setCommunitySection(section)
                setScreen('community')
              }}
              onOpenOpportunities={() => setScreen('opportunities')}
              onOpenBinawkew={(mode) => {
                setBinawkewStart(mode)
                setScreen('binawkew')
              }}
              onOpenHelpReport={() => setScreen('help')}
              onOpenFindSupport={() => {
                setFindSupportBack('home')
                setScreen('find-support')
              }}
              onOpenStatus={() => setScreen('status')}
              onOpenCrisis={() => setScreen('crisis')}
              onOpenProfile={() => setScreen('profile')}
            />
          </>
        )
      case 'assistant':
        return (
          <AskLeswa
            language={language}
            t={t}
            onBack={() => setScreen('home')}
            onOpenCrisis={() => setScreen('crisis')}
            onOpenFindSupport={() => {
              setFindSupportBack('assistant')
              setScreen('find-support')
            }}
            onOpenReporting={() => {
              setFindSupportBack('assistant')
              setScreen('help')
            }}
          />
        )
      case 'community':
        return (
          <Community
            section={communitySection}
            language={language}
            t={t}
            onBack={() => setScreen('home')}
            onOpenCrisis={() => setScreen('crisis')}
          />
        )
      case 'binawkew':
        return (
          <Binawkew
            language={language}
            t={t}
            startWithCurrent={binawkewStart === 'current'}
            onBack={() => setScreen('home')}
          />
        )
      case 'opportunities':
        return (
          <Opportunities language={language} t={t} onBack={() => setScreen('home')} />
        )
      case 'profile':
        return (
          <Profile
            entry={entry}
            t={t}
            onPrivateEntry={() => setScreen('private-entry')}
            onTelegram={() => setScreen('telegram')}
            onUnder18={() => setScreen('under18')}
            onClearSession={() => setClearConfirm(true)}
          />
        )
      case 'private-entry':
        return (
          <PrivateEntryPanel
            entry={entry}
            t={t}
            onSetUp={() => {
              setSetupMode('create')
              setScreen('private-setup')
            }}
            onChangePin={() => {
              setSetupMode('change')
              setScreen('private-setup')
            }}
            onTurnOff={handleTurnOff}
            onBack={() => setScreen('profile')}
          />
        )
      case 'crisis':
        return <CrisisCard language={language} onBack={() => setScreen('home')} t={t} />
      case 'under18':
        return <Under18Stop t={t} onBack={() => setScreen('profile')} />
      case 'telegram':
        return <TelegramHonesty t={t} onBack={() => setScreen('profile')} />
      case 'help':
        return (
          <HelpReport
            t={t}
            onImmediateHelp={() => setScreen('crisis')}
            onSubmitReport={() => setScreen('report')}
            onStatus={() => setScreen('status')}
            onBack={() => setScreen('home')}
          />
        )
      case 'find-support':
        return (
          <FindSupport
            t={t}
            language={language}
            onBack={() => setScreen(findSupportBack)}
            onImmediateHelp={() => setScreen('crisis')}
          />
        )
      case 'report':
        return (
          <ReportFlow
            language={language}
            t={t}
            onCancel={() => setScreen('help')}
            onSubmitted={(code) => {
              setCaseCode(code)
            }}
            onOpenStatus={() => setScreen('status')}
            onHome={() => setScreen('home')}
          />
        )
      case 'status':
        return (
          <ReportStatus
            t={t}
            initialCaseCode={caseCode}
            onBack={() => setScreen('help')}
          />
        )
      default:
        return null
    }
  })()

  if (screen === 'cover') {
    return (
      <div className="min-h-dvh bg-surface">
        {fallback && (
          <p role="status" className="bg-surface-peach px-4 py-2 text-center font-label text-label-md text-on-surface">
            {t('language.notice')}
          </p>
        )}
        <CoverScreen
          language={language}
          onLanguageChange={handleLanguageChange}
          entry={entry}
          onUnlock={unlock}
          onReset={clearSession}
          t={t}
        />
      </div>
    )
  }

  // The welcome screen has its own header (logo, help, close) per its design;
  // the shared shell header would duplicate it.
  const showShellHeader = screen !== 'onboarding-language'

  return (
    <div
      className={
        screen === 'onboarding-language'
          ? 'flex h-dvh flex-col overflow-hidden bg-surface text-on-surface'
          : 'min-h-dvh bg-surface text-on-surface'
      }
    >
      {showShellHeader && (
        <FullHeader
          language={language}
          onLanguageChange={handleLanguageChange}
          onHelp={() => setScreen('crisis')}
          onPrivacy={() => setPrivacyOpen(true)}
          onSwitchCover={entry.status === 'set_up' ? switchToCover : undefined}
          onQuickExit={handleQuickExit}
          t={t}
        />
      )}

      {fallback && (
        <p role="status" className="bg-surface-peach px-4 py-2 text-center font-label text-label-md text-on-surface">
          {t('language.notice')}
        </p>
      )}

      <main
        className={
          screen === 'onboarding-language'
            ? 'mx-auto w-full max-w-2xl flex-1 overflow-hidden px-4 pb-2'
            : 'mx-auto max-w-2xl px-4 py-6'
        }
      >
        {content}
      </main>

      <footer className="mx-auto max-w-2xl px-4 pb-8">
        <p className="font-label text-label-md text-secondary-text">{t('footer.note')}</p>
      </footer>

      {privacyOpen && (
        <PrivacySheet
          onClose={() => setPrivacyOpen(false)}
          onQuickExit={() => {
            setPrivacyOpen(false)
            handleQuickExit()
          }}
          onSwitchCover={entry.status === 'set_up' ? switchToCover : undefined}
          onClearSession={() => {
            setPrivacyOpen(false)
            setClearConfirm(true)
          }}
          t={t}
        />
      )}

      {clearConfirm && (
        <ConfirmDialog
          testId="clear-session-dialog"
          title={t('clear.title')}
          body={t('clear.body')}
          confirmLabel={t('clear.confirm')}
          cancelLabel={t('clear.cancel')}
          onConfirm={clearSession}
          onCancel={() => setClearConfirm(false)}
        />
      )}
    </div>
  )
}
