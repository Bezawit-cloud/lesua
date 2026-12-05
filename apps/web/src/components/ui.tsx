import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react'
import { ChevronIcon, CloseIcon, SpeakerIcon } from './Icons'

type ButtonVariant = 'primary' | 'secondary' | 'peach' | 'sage' | 'rose' | 'ghost'

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary font-semibold border border-transparent',
  secondary: 'bg-surface-card text-on-surface border border-outline',
  peach: 'bg-surface-peach text-on-surface-peach border border-outline',
  sage: 'bg-sage-tint text-on-sage-tint border border-outline',
  rose: 'bg-rose-tint text-on-rose-tint border border-outline',
  ghost: 'bg-transparent text-on-surface border border-transparent',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  full?: boolean
  icon?: ReactNode
}

export function Button({
  variant = 'primary',
  full = false,
  icon,
  className = '',
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={[
        'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-5 py-3',
        'font-label text-label-lg transition-colors',
        'disabled:pointer-events-none disabled:opacity-50',
        BUTTON_VARIANTS[variant],
        full ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {icon}
      {children}
    </button>
  )
}

type CardTone = 'white' | 'peach' | 'sage' | 'rose'

const CARD_TONES: Record<CardTone, string> = {
  white: 'bg-surface-card',
  peach: 'bg-surface-peach',
  sage: 'bg-sage-tint',
  rose: 'bg-rose-tint',
}

export function Card({
  tone = 'white',
  interactive = false,
  lift = false,
  className = '',
  children,
  testId,
  ...props
}: {
  tone?: CardTone
  interactive?: boolean
  lift?: boolean
  className?: string
  children: ReactNode
  testId?: string
} & Omit<HTMLAttributes<HTMLDivElement>, 'children'>) {
  return (
    <div
      data-testid={testId}
      className={[
        'rounded-lg border border-outline p-4',
        lift ? 'shadow-soft' : '',
        CARD_TONES[tone],
        interactive ? 'transition-colors hover:bg-surface-peach' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </div>
  )
}

export function Chip({
  children,
  tone = 'neutral',
  className = '',
  ...props
}: {
  children: ReactNode
  tone?: 'neutral' | 'peach' | 'sage' | 'rose'
  className?: string
} & HTMLAttributes<HTMLSpanElement>) {
  const tones = {
    neutral: 'bg-surface text-secondary-text border-outline',
    peach: 'bg-surface-peach text-on-surface-peach border-outline',
    sage: 'bg-sage-tint text-on-sage-tint border-outline',
    rose: 'bg-rose-tint text-on-rose-tint border-outline',
  }
  return (
    <span
      className={`inline-flex min-h-[28px] items-center gap-1 rounded-full border px-3 py-1 font-label text-label-md ${tones[tone]} ${className}`}
      {...props}
    >
      {children}
    </span>
  )
}

export function Tag({
  children,
  tone = 'peach',
  testId,
}: {
  children: ReactNode
  tone?: 'peach' | 'sage' | 'rose' | 'neutral'
  testId?: string
}) {
  return (
    <Chip tone={tone} data-testid={testId} className="text-label-md">
      {children}
    </Chip>
  )
}

export function Banner({
  children,
  tone = 'info',
  testId,
  role = 'note',
}: {
  children: ReactNode
  tone?: 'info' | 'warn' | 'sample' | 'demo'
  testId?: string
  role?: 'note' | 'status' | 'alert'
}) {
  const tones = {
    info: 'bg-sage-tint text-on-surface border-outline',
    warn: 'bg-surface-peach text-on-surface border-outline',
    sample: 'bg-surface text-secondary-text border-outline',
    demo: 'bg-surface-peach text-on-surface border-outline',
  }
  return (
    <p
      role={role}
      data-testid={testId}
      className={`rounded-lg border px-3 py-2 text-center font-label text-label-md ${tones[tone]}`}
    >
      {children}
    </p>
  )
}

/**
 * Shared full-screen header: back affordance, optional overline, headline and
 * supporting copy. Every content screen uses it so navigation feels identical.
 */
export function ScreenHeader({
  onBack,
  backLabel,
  backTestId,
  overline,
  title,
  body,
  right,
}: {
  onBack: () => void
  backLabel: string
  backTestId?: string
  overline?: string
  title: string
  body?: string
  right?: ReactNode
}) {
  return (
    <header className="space-y-3">
      <button
        type="button"
        onClick={onBack}
        data-testid={backTestId}
        className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface"
      >
        <ChevronIcon className="h-4 w-4 rotate-180" />
        {backLabel}
      </button>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-2">
          {overline && (
            <p className="font-label text-label-md font-medium text-secondary-text">{overline}</p>
          )}
          <h1 className="font-headline text-display-lg-mobile leading-snug text-on-surface">
            {title}
          </h1>
          {body && (
            <p className="text-body-md leading-relaxed text-secondary-text">{body}</p>
          )}
        </div>
        {right}
      </div>
    </header>
  )
}

/** Section heading with an optional overline and trailing action. */
export function SectionHeader({
  overline,
  title,
  action,
}: {
  overline?: string
  title: string
  action?: ReactNode
}) {
  return (
    <div className="space-y-2">
      {overline && (
        <p className="font-label text-label-md font-medium text-secondary-text">{overline}</p>
      )}
      <div className="flex items-end justify-between gap-3">
        <h2 className="min-w-0 font-headline text-headline-md text-on-surface">{title}</h2>
        {action}
      </div>
    </div>
  )
}

/** Warm, calm empty state. Never an error, never an accusation. */
export function EmptyState({
  icon,
  title,
  body,
  action,
  testId,
}: {
  icon?: ReactNode
  title: string
  body?: string
  action?: ReactNode
  testId?: string
}) {
  return (
    <div
      data-testid={testId}
      className="rounded-lg border border-outline bg-surface-card p-6 text-center"
    >
      {icon && (
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-sage-tint text-on-surface">
          {icon}
        </div>
      )}
      <p className="mt-3 font-title text-title-md text-on-surface">{title}</p>
      {body && (
        <p className="mx-auto mt-1 max-w-prose text-body-md leading-relaxed text-secondary-text">
          {body}
        </p>
      )}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  )
}

export function Sheet({
  open,
  onClose,
  title,
  children,
  testId,
  closeLabel = 'Close',
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  testId?: string
  closeLabel?: string
}) {
  if (!open) return null
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-on-surface/35 p-4 sm:items-center"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        data-testid={testId}
        className="w-full max-w-md rounded-lg border border-outline bg-surface-card p-5 shadow-soft"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-headline text-headline-md text-on-surface">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full text-on-surface hover:bg-surface-peach"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-3 space-y-2">{children}</div>
      </div>
    </div>
  )
}

export interface BottomNavItem {
  key: string
  label: string
  icon: ReactNode
  active?: boolean
  onClick: () => void
  testId?: string
}

export function BottomNav({ items, label }: { items: BottomNavItem[]; label: string }) {
  return (
    <nav aria-label={label} className="safe-bottom sticky bottom-3 z-20 px-3 pt-3">
      <div
        className="mx-auto grid max-w-2xl items-stretch gap-1 rounded-full border border-outline bg-surface-card p-1.5 shadow-soft"
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
      >
        {items.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={item.onClick}
            data-testid={item.testId}
            aria-current={item.active ? 'page' : undefined}
            className={[
              'flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1',
              'font-label text-label-md transition-colors',
              item.active
                ? 'bg-primary text-on-primary shadow-card'
                : 'text-secondary-text hover:text-on-surface',
            ].join(' ')}
          >
            {item.icon}
            <span className="leading-none">{item.label}</span>
          </button>
        ))}
      </div>
    </nav>
  )
}

export function VoiceButton({
  label,
  busyLabel,
  busy = false,
  onClick,
  testId,
  disabled = false,
  variant = 'secondary',
}: {
  label: string
  busyLabel?: string
  busy?: boolean
  onClick: () => void
  testId?: string
  disabled?: boolean
  variant?: ButtonVariant
}) {
  return (
    <Button
      variant={variant}
      onClick={onClick}
      disabled={disabled || busy}
      data-testid={testId}
      icon={<SpeakerIcon className="h-5 w-5" />}
    >
      {busy ? (busyLabel ?? label) : label}
    </Button>
  )
}

export function SectionTitle({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <h2 className={`font-headline text-headline-md text-on-surface ${className}`}>{children}</h2>
  )
}
