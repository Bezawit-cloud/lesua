interface SimulatedBannerProps {
  text: string
  context?: 'reporting' | 'admin' | 'ussd' | 'general'
}

/**
 * The visible demo banner. Reporting and admin screens must render it too.
 * `text` is translated by the caller; the aria-label stays explicit.
 */
export function SimulatedBanner({ text, context = 'general' }: SimulatedBannerProps) {
  return (
    <p
      role="note"
      data-testid="simulated-banner"
      data-context={context}
      aria-label="SIMULATED DEMO"
      className="rounded-lg border border-outline bg-surface-peach px-3 py-2 text-center font-label text-label-md font-medium text-on-surface"
    >
      {text}
    </p>
  )
}
