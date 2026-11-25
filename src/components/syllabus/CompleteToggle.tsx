'use client'

import { useTranslations } from 'next-intl'
import { setComplete, useProgress } from '@/lib/progress'
import csp from '../csp/csp.module.css'

export function CompleteToggle({ itemKey }: { itemKey: string }) {
  const t = useTranslations('common')
  const done = Boolean(useProgress()[itemKey])
  return (
    <button
      type="button"
      className={`${csp.pill} ${csp.pill_outline}`}
      aria-pressed={done}
      onClick={() => setComplete(itemKey, !done)}
    >
      <span>{done ? `✓ ${t('completed')}` : t('markComplete')}</span>
    </button>
  )
}

export function CompletedMark({ itemKey, label }: { itemKey: string; label?: string }) {
  const t = useTranslations('common')
  const done = Boolean(useProgress()[itemKey])
  if (!done) return null
  return (
    <span className="completed-mark" title={label ?? t('completed')}>
      <span aria-hidden="true">✓</span>
      <span className="sr-only">{label ?? t('completed')}</span>
    </span>
  )
}
