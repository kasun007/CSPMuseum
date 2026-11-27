'use client'

import { useTranslations } from 'next-intl'
import dynamic from 'next/dynamic'
import { useCallback, useEffect, useRef, useState } from 'react'
import { PillButton } from '@/components/csp/PillButton'
import { Tag } from '@/components/csp/Tag'
import { useRouter } from '@/i18n/navigation'
import { useLightweight, useReducedMotion } from '@/lib/preferences'
import type { EntranceDebug, EntranceMode, EntrancePhase } from '@/three/scenes/EntranceScene'
import { useQuality } from '@/three/quality'
import styles from './entrance.module.css'

const EntranceScene = dynamic(() => import('@/three/scenes/EntranceScene').then((m) => m.EntranceScene), { ssr: false })

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return Boolean(c.getContext('webgl2') ?? c.getContext('webgl'))
  } catch {
    return false
  }
}

/** Hall 1, keeping a ?quality= override (testing, support) across the hand-off. */
function hallHref(m: EntranceMode) {
  const q = new URLSearchParams()
  if (m === 'enter') q.set('walk', 'self')
  const quality = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('quality')
  if (quality) q.set('quality', quality)
  const s = q.toString()
  return `/museum/hall-1${s ? `?${s}` : ''}`
}

const STOP: Partial<Record<EntrancePhase, 1 | 2 | 3>> = { approach: 1, climb: 2, wait: 2, doors: 3, through: 3, reduced: 3 }

/**
 * Home: the portico at night with the title, tagline and three pills (design.md screen 1).
 * "Take a guided tour" begins outside: the visitor walks across the forecourt, up the steps,
 * the doors open and they walk into Hall 1, where the guided walk continues; a narration bar
 * carries the subtitles. "Enter the museum" is the same walk, faster, with no narration, and
 * the visitor then walks by themselves. ?exit=1 (from "Back to entrance") plays the visitor
 * stepping out and the doors closing. Without 3D the pills go straight to Hall 1.
 */
export function EntranceView({ header }: { header: React.ReactNode }) {
  const t = useTranslations('home')
  const tc = useTranslations('common')
  const router = useRouter()
  const reducedMotion = useReducedMotion()
  const { settings, ready } = useQuality()
  const [lightweight, setLightweight] = useLightweight()
  const [show3d, setShow3d] = useState(false)
  const [mode, setMode] = useState<EntranceMode>(null)
  const [phase, setPhase] = useState<EntrancePhase>('idle')
  const [paused, setPaused] = useState(false)
  const [fading, setFading] = useState(false)
  const debugRef = useRef<EntranceDebug | null>(null)
  const leaving = useRef(false)

  /* The entrance is always 3D when the browser has WebGL — the quality tier only makes it
     cheaper (light: no reflections, fewer lights). Only the hall galleries default to 2D. */
  useEffect(() => {
    const threeD = hasWebGL()
    // eslint-disable-next-line react-hooks/set-state-in-effect -- device check after mount
    setShow3d(threeD)
    if (new URLSearchParams(window.location.search).get('exit') && threeD) setMode('exit')
  }, [])

  /* a pill pressed before the quality check finished starts as soon as it has */
  const [pending, setPending] = useState<'tour' | 'enter' | null>(null)
  useEffect(() => {
    if (!ready || !pending) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- start the queued sequence
    setMode(pending)
    setPending(null)
  }, [ready, pending])

  /* test hook (?debug=1): the scene state for Playwright */
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).get('debug')) return
    const w = window as unknown as { __cspEntrance?: unknown }
    w.__cspEntrance = { state: () => ({ ...(debugRef.current ?? {}), mode, paused, phase }) }
  }, [mode, paused, phase])

  const goInside = useCallback(
    (m: EntranceMode) => {
      if (leaving.current) return
      leaving.current = true
      setFading(true)
      setTimeout(() => router.push(hallHref(m)), reducedMotion ? 0 : 700)
    },
    [router, reducedMotion],
  )

  // both pills open the museum walkthrough (design/walkthrough, a static page): the guided tour, or the same walk faster then Walk myself
  const start = (m: 'tour' | 'enter') => {
    window.location.assign(new URL(`/walkthrough/index.html?${m === 'tour' ? 'auto' : 'enter'}=1`, window.location.origin).href)
  }
  const onDone = useCallback(() => {
    if (mode === 'exit') {
      setMode(null)
      setPhase('idle')
      const u = new URL(window.location.href)
      u.searchParams.delete('exit')
      window.history.replaceState(window.history.state, '', u)
      return
    }
    goInside(mode)
  }, [mode, goInside])
  const skip = useCallback(() => goInside(mode), [goInside, mode])

  /* Space pauses the tour, Esc skips the intro */
  useEffect(() => {
    if (mode !== 'tour' && mode !== 'enter') return
    const onKey = (e: KeyboardEvent) => {
      const onControl = (e.target as HTMLElement | null)?.closest?.('button, a, input, select, textarea')
      if (e.key === ' ' && !onControl && mode === 'tour') {
        e.preventDefault()
        setPaused((p) => !p)
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        skip()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mode, skip])

  const away = mode !== null || pending !== null
  const stop = STOP[phase]
  const subtitle = stop === 1 ? t('tourSub1') : stop ? t('tourSub2') : ''

  return (
    <div className={`${styles.hero} on-ink`} data-mode={mode ?? 'idle'} data-phase={phase}>
      {show3d && ready ? (
        <div className={styles.canvas}>
          <EntranceScene
            settings={settings}
            inscription={t('inscription')}
            ariaLabel={t('sceneLabel')}
            mode={mode}
            paused={paused}
            reducedMotion={reducedMotion}
            onPhase={setPhase}
            onDone={onDone}
            debugRef={debugRef}
          />
        </div>
      ) : null}
      {header}
      <div className={`${styles.shade} ${away ? styles.away : ''}`} aria-hidden="true" />
      <div className={`${styles.copy} ${away ? styles.away : ''}`} aria-hidden={away || undefined}>
        <Tag tone="ink">{t('tag')}</Tag>
        <h1 className={styles.h1}>
          {t('headingBefore')} <em className="hl">{t('headingHl')}</em>
        </h1>
        <p className={styles.tagline}>{t('tagline')}</p>
        <div className={styles.pills}>
          <PillButton variant="paper" dot onClick={() => start('enter')} className={styles.enter} tabIndex={away ? -1 : undefined}>
            {t('enter')}
          </PillButton>
          <PillButton variant="outline" onClick={() => start('tour')} tabIndex={away ? -1 : undefined}>
            {t('tour')}
          </PillButton>
          <PillButton variant="outline" aria-pressed={lightweight} onClick={() => setLightweight(!lightweight)} tabIndex={away ? -1 : undefined}>
            {lightweight ? tc('lightweightOn') : t('lightweight')}
          </PillButton>
        </div>
      </div>

      {mode === 'tour' ? (
        <section className={styles.narr} aria-label={t('tourRegion')}>
          <div className={styles.narrText}>
            <p className={styles.narrTour}>{t('tourName')}</p>
            {stop ? <p className={styles.narrStop}>{t(`tourStop${stop}`)}</p> : null}
            <p className={styles.narrSub} aria-live="polite">
              {subtitle}
            </p>
          </div>
          <div className={styles.narrButtons}>
            <PillButton variant="outline" aria-pressed={paused} onClick={() => setPaused((p) => !p)}>
              {paused ? t('resumeTour') : t('pauseTour')}
            </PillButton>
            <PillButton variant="paper" onClick={skip}>
              {t('skipIntro')}
            </PillButton>
          </div>
        </section>
      ) : null}
      <div className={`${styles.fade} ${fading ? styles.fadeOn : ''}`} aria-hidden="true" />
    </div>
  )
}
