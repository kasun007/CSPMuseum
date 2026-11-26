'use client'

import { useTranslations } from 'next-intl'
import dynamic from 'next/dynamic'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Portrait, type PortraitImage } from '@/components/csp/Portrait'
import { PillButton } from '@/components/csp/PillButton'
import { Tag } from '@/components/csp/Tag'
import { Link, useRouter } from '@/i18n/navigation'
import { splitHl } from '@/lib/locale'
import { useLightweight, useReducedMotion } from '@/lib/preferences'
import { createInput, type CameraApi, type Pose } from '@/three/controls/FirstPerson'
import { formatPos, layoutPortraits, parsePos, SPAWN } from '@/three/scenes/hallLayout'
import { prefers2D, useQuality } from '@/three/quality'
import { Joystick } from './Joystick'
import { Minimap, type MapHall } from './Minimap'
import styles from './museum.module.css'

const HallScene = dynamic(() => import('@/three/scenes/HallScene').then((m) => m.HallScene), { ssr: false })

export type HallPortrait = {
  slug: string
  name: string
  dates: string
  profiled: boolean
  image: PortraitImage | null
}

export type HallViewData = {
  slug: string
  number: number
  title: string
  rangeLabel: string
  wing: 'main' | 'world'
  totalMain: number
  portraits: HallPortrait[]
  next: { slug: string; number: number; title: string } | null
  map: MapHall[]
}

export function MuseumHall({ hall, header }: { hall: HallViewData; header: React.ReactNode }) {
  const t = useTranslations('museum')
  const tc = useTranslations('common')
  const te = useTranslations('exhibit')
  const router = useRouter()
  const reducedMotion = useReducedMotion()
  const { quality, settings, ready } = useQuality()
  const [lightweight, setLightweight] = useLightweight()
  const [mode, setMode] = useState<'3d' | '2d' | null>(null)
  const [start, setStart] = useState<Pose>(SPAWN)
  const [inView, setInView] = useState<string | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [mapOpen, setMapOpen] = useState(true)
  const [pose, setPose] = useState<Pose>(SPAWN)
  const [leaving, setLeaving] = useState(false)
  const [coarse, setCoarse] = useState(false)
  const [sceneReady, setSceneReady] = useState(false)
  const inputRef = useRef(createInput())
  const apiRef = useRef<CameraApi | null>(null)
  const stage = useRef<HTMLDivElement>(null)

  const heading = splitHl(hall.title)
  const nextHref = hall.next ? `/museum/${hall.next.slug}` : '/museum'
  const doorLabel = hall.next ? `${tc('hall', { n: hall.next.number })} · ${hall.next.title}` : t('entrance')
  const bySlug = useMemo(() => new Map(hall.portraits.map((p) => [p.slug, p])), [hall.portraits])
  const slots = useMemo(() => layoutPortraits(hall.portraits.map((p) => p.slug)), [hall.portraits])
  const scenePortraits = useMemo(
    () => hall.portraits.map((p) => ({ slug: p.slug, name: p.name, dates: p.dates, image: p.image ? { url: p.image.url, credit: p.image.credit, licence: p.image.licence } : null })),
    [hall.portraits],
  )

  /* initial mode (2D on phones, light tier or ?view=2d) and position (?pos=) */
  useEffect(() => {
    if (!ready || mode !== null) return
    const q = new URLSearchParams(window.location.search)
    const view = q.get('view')
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from URL and device
    setMode(view === '2d' ? '2d' : view === '3d' ? '3d' : prefers2D(quality, window.innerWidth) ? '2d' : '3d')
    const p = parsePos(q.get('pos'))
    if (p) {
      setStart(p)
      setPose(p)
    }
    setCoarse(window.matchMedia('(pointer: coarse)').matches)
  }, [ready, quality, mode])

  /* keep ?pos= and ?view= in the URL (replaceState, so Back leaves the hall) */
  const urlTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const syncUrl = useCallback((patch: Record<string, string | null>) => {
    if (urlTimer.current) clearTimeout(urlTimer.current)
    urlTimer.current = setTimeout(() => {
      const u = new URL(window.location.href)
      for (const [k, v] of Object.entries(patch)) {
        if (v === null) u.searchParams.delete(k)
        else u.searchParams.set(k, v)
      }
      // keep the commas in ?pos=x,z,yaw readable
      u.search = u.searchParams.toString().replace(/%2C/g, ',')
      window.history.replaceState(window.history.state, '', u)
    }, 350)
  }, [])
  const onPose = useCallback(
    (p: Pose) => {
      setPose(p)
      syncUrl({ pos: formatPos(p.x, p.z, p.yaw) })
    },
    [syncUrl],
  )
  const switchMode = (m: '3d' | '2d') => {
    setMode(m)
    syncUrl({ view: m === '2d' ? '2d' : null })
  }

  const select = useCallback((slug: string) => {
    setSelected(slug)
    inputRef.current.forward = 0
    inputRef.current.right = 0
  }, [])

  /* E opens the portrait under the reticle; M toggles the map; Esc closes the card */
  useEffect(() => {
    if (mode !== '3d') return
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest?.('input, textarea, select, [contenteditable]') || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.code === 'KeyE' && inView) select(inView)
      if (e.code === 'KeyM') setMapOpen((o) => !o)
      if (e.code === 'Escape') setSelected(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mode, inView, select])

  const onNearDoor = useCallback(() => router.prefetch(nextHref), [router, nextHref])
  const onDoor = useCallback(() => {
    setLeaving(true)
    setTimeout(() => router.push(nextHref), reducedMotion ? 0 : 450)
  }, [router, nextHref, reducedMotion])

  const walkTo = (slug: string) => {
    const s = slots.find((x) => x.slug === slug)
    if (!s || !apiRef.current) return
    stage.current?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' })
    void apiRef.current.goTo(s.viewSpot, { duration: 2 }).then(() => setInView(slug))
  }

  const exploreHref = (slug: string) => `/philosophers/${slug}?from=${hall.slug}&pos=${formatPos(pose.x, pose.z, pose.yaw)}`
  const sel = selected ? bySlug.get(selected) : null
  const look = inView ? bySlug.get(inView) : null
  const is3d = mode === '3d'

  return (
    <>
      <div ref={stage} className={`${styles.stage} ${is3d ? '' : styles.stageFlat} on-ink`} data-ready={is3d ? sceneReady : undefined}>
        {header}
        {is3d ? (
          <div className={styles.canvas}>
            <HallScene
              title={`${tc('hall', { n: hall.number })} · ${hall.title}`}
              doorLabel={doorLabel}
              portraits={scenePortraits}
              settings={settings}
              start={start}
              enabled={!selected}
              reducedMotion={reducedMotion}
              inputRef={inputRef}
              apiRef={apiRef}
              inView={inView}
              hovered={hovered}
              selected={selected}
              standInLabel={tc('standIn')}
              ariaLabel={t('sceneLabel', { hall: hall.title })}
              onSelect={select}
              onHover={setHovered}
              onInView={setInView}
              onPose={onPose}
              onNearDoor={onNearDoor}
              onDoor={onDoor}
              onReady={() => setSceneReady(true)}
            />
          </div>
        ) : null}
        {mode === null ? (
          <noscript>
            <p className={styles.noJs}>{tc('noJs3d')}</p>
          </noscript>
        ) : null}

        <div className={styles.hud}>
          <div className={styles.title}>
            <Tag tone="ink">
              {hall.wing === 'main' ? t('hallOf', { n: hall.number, total: hall.totalMain }) : t('wing')}
            </Tag>
            <h1 className={styles.h1}>
              {heading.before} <em className="hl">{heading.hl}</em>
            </h1>
            <p className={styles.meta}>
              {[hall.rangeLabel, t('portraits', { count: hall.portraits.length })].filter(Boolean).join(' · ')}
            </p>
          </div>

          {is3d ? (
            <>
              <div className={styles.reticle} aria-hidden="true">
                <span />
              </div>
              {hall.portraits.length === 0 ? (
                <div className={styles.hint} role="status">
                  <p className={styles.hintName}>{t('toBeCurated')}</p>
                  <p className={styles.hintSmall}>{t('empty')}</p>
                </div>
              ) : (
                <div className={styles.hint} role="status" aria-live="polite">
                  <p className={styles.hintSmall}>{t('lookAt')}</p>
                  {look ? (
                    <>
                      <p className={styles.hintName}>{look.name}</p>
                      <p className={styles.hintSmall}>{coarse ? t('tapHint') : t('openHint')}</p>
                    </>
                  ) : null}
                </div>
              )}

              <div className={styles.controls}>
                <PillButton href="/tours" variant="paper">
                  {t('guidedTour')}
                </PillButton>
                <PillButton variant="outline" aria-expanded={mapOpen} aria-controls="museum-map" onClick={() => setMapOpen((o) => !o)}>
                  {t('halls')}
                </PillButton>
                <PillButton variant="outline" aria-pressed={lightweight} onClick={() => setLightweight(!lightweight)}>
                  {tc('lightweight')}
                </PillButton>
                <PillButton variant="outline" onClick={() => switchMode('2d')}>
                  {t('show2d')}
                </PillButton>
                <span className={styles.keys}>{coarse ? t('touchKeys') : t('keys')}</span>
              </div>

              {mapOpen ? <Minimap id="museum-map" halls={hall.map} current={hall.slug} pose={pose} label={t('map')} youLabel={t('you')} /> : null}
              {coarse && settings.quality !== 'full' ? <Joystick inputRef={inputRef} label={t('touchKeys')} /> : null}

              {sel ? (
                <div className={styles.selCard} role="dialog" aria-modal="false" aria-labelledby="sel-name">
                  <p className={styles.hintSmall}>
                    {tc('hall', { n: hall.number })} · {hall.title}
                  </p>
                  <p id="sel-name" className={styles.selName}>
                    {sel.name}
                  </p>
                  <p className={styles.hintSmall}>{sel.dates || tc('toBeAdded')}</p>
                  <div className={styles.selActions}>
                    <PillButton href={exploreHref(sel.slug)} variant="paper" dot autoFocus>
                      {te('explore')}
                    </PillButton>
                    <PillButton variant="outline" onClick={() => setSelected(null)}>
                      {tc('close')}
                    </PillButton>
                  </div>
                </div>
              ) : null}
            </>
          ) : mode === '2d' ? (
            <div className={styles.controls}>
              <PillButton variant="paper" onClick={() => switchMode('3d')}>
                {t('show3d')}
              </PillButton>
              <PillButton href={nextHref} variant="outline">
                {hall.next ? t('toHall', { name: hall.next.title }) : t('entrance')} →
              </PillButton>
            </div>
          ) : null}
        </div>
        <div className={`${styles.fade} ${leaving ? styles.fadeOn : ''}`} aria-hidden="true" />
      </div>

      {/* The same hall as a list: the keyboard / screen-reader route in 3D, and the gallery in 2D. */}
      <section className={`container ${styles.list}`} aria-labelledby="portrait-list">
        <h2 id="portrait-list" className={styles.listTitle}>
          {mode === '2d' ? t('gallery') : t('portraitList')}
        </h2>
        {is3d ? <p className={styles.listHint}>{t('portraitListHint')}</p> : null}
        {hall.portraits.length === 0 ? (
          <p className="to-be-added">{t('empty')}</p>
        ) : mode === '2d' ? (
          <ul className={styles.gallery}>
            {hall.portraits.map((p) => (
              <li key={p.slug} className={styles.galleryItem}>
                <Portrait name={p.name} image={p.image} sizes="(max-width: 760px) 50vw, 240px" />
                <h3 className={styles.galleryName}>
                  <Link href={exploreHref(p.slug)}>{p.name}</Link>
                </h3>
                <p className={styles.galleryDates}>{p.dates || tc('toBeAdded')}</p>
              </li>
            ))}
          </ul>
        ) : (
          <ol className={styles.rows}>
            {hall.portraits.map((p) => (
              <li key={p.slug} className={styles.row}>
                <span className={styles.rowName}>{p.name}</span>
                <span className={styles.rowDates}>{p.dates || tc('toBeAdded')}</span>
                {is3d ? (
                  <PillButton variant="outline" small onClick={() => walkTo(p.slug)}>
                    {t('walkHere')}
                  </PillButton>
                ) : null}
                <PillButton href={exploreHref(p.slug)} variant="ink" small>
                  {te('explore')}
                </PillButton>
              </li>
            ))}
          </ol>
        )}
        {mode === '2d' || hall.portraits.length === 0 ? null : (
          <p className={styles.listHint}>
            <Link href={nextHref}>{hall.next ? t('toHall', { name: hall.next.title }) : t('entrance')} →</Link>
          </p>
        )}
      </section>
    </>
  )
}
