'use client'

import { useTranslations } from 'next-intl'
import { fractionDone } from '@/lib/progress-keys'
import { useProgress } from '@/lib/progress'
import styles from './syllabus.module.css'

export function ProgressBar({ keys, label }: { keys: string[]; label?: string }) {
  const progress = useProgress()
  const t = useTranslations('syllabus')
  const done = keys.filter((k) => progress[k]).length
  const pct = Math.round(fractionDone(progress, keys) * 100)
  return (
    <div className={styles.progress}>
      <div
        className={styles.progressTrack}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label={label ?? t('progress', { done, total: keys.length })}
      >
        <span className={styles.progressFill} style={{ width: `${pct}%` }} />
      </div>
      <span className={styles.progressText}>{t('progress', { done, total: keys.length })}</span>
    </div>
  )
}
