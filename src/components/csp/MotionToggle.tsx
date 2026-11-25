'use client'

import { useTranslations } from 'next-intl'
import { useMotionSetting, useReducedMotion } from '@/lib/preferences'
import styles from './header.module.css'

export function MotionToggle() {
  const t = useTranslations('header')
  const reduced = useReducedMotion()
  const [, setMotion] = useMotionSetting()
  return (
    <button
      type="button"
      className={styles.iconPill}
      aria-pressed={reduced}
      title={reduced ? t('reducedMotionOn') : t('reducedMotionOff')}
      onClick={() => setMotion(reduced ? 'off' : 'on')}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="1.6" />
        {reduced ? (
          <path d="M8 12h8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        ) : (
          <path d="M9 9.5c1.5-1.5 4.5-1.5 6 0M9 14.5c1.5 1.5 4.5 1.5 6 0" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        )}
      </svg>
      <span className="sr-only">{t('reducedMotion')}</span>
    </button>
  )
}
