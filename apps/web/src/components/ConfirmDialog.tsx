import { useEffect, useRef } from 'react'
import { Button } from './ui'

interface ConfirmDialogProps {
  title: string
  body: string
  confirmLabel: string
  cancelLabel: string
  onConfirm: () => void
  onCancel: () => void
  testId?: string
}

export function ConfirmDialog({
  title,
  body,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  testId,
}: ConfirmDialogProps) {
  const confirmRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    confirmRef.current?.focus()
  }, [])

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-on-surface/40 p-4 sm:items-center"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        data-testid={testId}
        className="w-full max-w-md rounded-lg border border-outline bg-surface-card p-5 shadow-soft"
      >
        <h2 className="font-headline text-headline-md text-on-surface">{title}</h2>
        <p className="mt-2 text-body-md leading-relaxed text-secondary-text">{body}</p>
        <div className="mt-5 flex gap-3">
          <Button variant="secondary" onClick={onCancel} full>
            {cancelLabel}
          </Button>
          <button
            ref={confirmRef}
            type="button"
            onClick={onConfirm}
            className="min-h-[48px] flex-1 rounded-full border border-outline bg-rose-tint px-4 py-3 font-label text-label-lg text-on-surface"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
