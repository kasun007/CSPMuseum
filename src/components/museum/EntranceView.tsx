'use client'

import { useTranslations } from 'next-intl'
import dynamic from 'next/dynamic'
import { useCallback, useEffect, useState } from 'react'
import { PillButton } from '@/components/csp/PillButton'
import { Tag } from '@/components/csp/Tag'
import { useRouter } from '@/i18n/navigation'
import { useLightweight, useReducedMotion } from '@/lib/preferences'
import { prefers2D, useQuality } from '@/three/quality'
import styles from './entrance.module.css'

const EntranceScene = dynamic(() => import('@/three/scenes/EntranceScene').then((m) => m.EntranceScene), { ssr: false })

/**
 * Home: the portico at night with the title, tagline and the three pills from the design
 * reference. Without WebGL (or on phones / light tier) the same overlay sits on the night
 * gradient alone.
 */
export function EntranceView({ header }: { header: React.ReactNode }) {
  const t = useTranslations('home')
  const tc = useTranslations('common')
  const router = useRouter()
  const reducedMotion = useReducedMotion()
  const { quality, settings, ready } = useQuality()
  const [lightweight, setLightweight] = useLightweight()
  const [show3d, setShow3d] = useState(false)
  const [entering, setEntering] = useState(false)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- device check after mount
    if (ready) setShow3d(!prefers2D(quality, window.innerWidth))
  }, [ready, quality])

  const enter = () => {
    router.prefetch('/museum/hall-1')
    if (show3d && !reducedMotion) setEntering(true)
    else router.push('/museum/hall-1')
  }
  const onEntered = useCallback(() => router.push('/museum/hall-1'), [router])

  return (
    <div className={`${styles.hero} on-ink`}>
      {show3d ? (
        <div className={styles.canvas}>
          <EntranceScene settings={settings} inscription={t('inscription')} ariaLabel={t('sceneLabel')} entering={entering} reducedMotion={reducedMotion} onEntered={onEntered} />
        </div>
      ) : null}
      {header}
      <div className={`${styles.shade} ${entering ? styles.away : ''}`} aria-hidden="true" />
      <div className={`${styles.copy} ${entering ? styles.away : ''}`}>
        <Tag tone="ink">{t('tag')}</Tag>
        <h1 className={styles.h1}>
          {t('headingBefore')} <em className="hl">{t('headingHl')}</em>
        </h1>
        <p className={styles.tagline}>{t('tagline')}</p>
        <div className={styles.pills}>
          <PillButton variant="paper" dot onClick={enter} className={styles.enter}>
            {t('enter')}
          </PillButton>
          <PillButton href="/tours" variant="outline">
            {t('tour')}
          </PillButton>
          <PillButton variant="outline" aria-pressed={lightweight} onClick={() => setLightweight(!lightweight)}>
            {lightweight ? tc('lightweightOn') : t('lightweight')}
          </PillButton>
        </div>
      </div>
    </div>
  )
}
