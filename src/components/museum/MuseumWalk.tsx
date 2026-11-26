'use client'

import { useTranslations } from 'next-intl'
import dynamic from 'next/dynamic'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Portrait } from '@/components/csp/Portrait'
import { PillButton } from '@/components/csp/PillButton'
import { Tag } from '@/components/csp/Tag'
import { Link, useRouter } from '@/i18n/navigation'
import { splitHl } from '@/lib/locale'
import { useReducedMotion } from '@/lib/preferences'
import type { Viewing, WalkApi, WalkControl } from '@/three/scenes/MuseumScene'
import { caseSlots, formatPos, hallProgress, hallZ0, parsePos, portraitSlots } from '@/three/scenes/walkLayout'
import { prefers2D, useQuality } from '@/three/quality'
import { Minimap } from './Minimap'
import type { MuseumData } from './types'
import styles from './museum.module.css'

const MuseumScene = dynamic(() => import('@/three/scenes/MuseumScene').then((m) => m.MuseumScene), { ssr: false })

const PAD = [
  { key: 'w', label: 'padForward', glyph: '↑', area: 'f' },
  { key: 'a', label: 'padLeft', glyph: '←', area: 'l' },
  { key: 's', label: 'padBack', glyph: '↓', area: 'b' },
  { key: 'd', label: 'padRight', glyph: '→', area: 'r' },
] as const

export function MuseumWalk({ data, header }: { data: MuseumData; header: React.ReactNode }) {
  const t = useTranslations('museum')
  const tc = useTranslations('common')
  const te = useTranslations('exhibit')
  const router = useRouter()
  const reducedMotion = useReducedMotion()
  const { quality, settings, ready } = useQuality()

  const startHall = Math.max(0, data.halls.findIndex((h) => h.slug === data.current.slug))
  const [mode, setMode] = useState<'3d' | '2d' | null>(null)
  const [control, setControl] = useState<WalkControl>({ auto: true, paused: false, speed: 1, eye: false })
  const [start, setStart] = useState({ x: 0, z: hallZ0(startHall) - 3, yaw: 0, hall: startHall })
  const [hall, setHall] = useState(startHall)
  const [pose, setPose] = useState({ x: 0, z: hallZ0(startHall) - 3, yaw: 0 })
  const [viewing, setViewing] = useState<Viewing>(null)
  const [ended, setEnded] = useState(false)
  const [sceneReady, setSceneReady] = useState(false)
  const [coarse, setCoarse] = useState(false)
  const [fading, setFading] = useState(false)
  const [mapOpen, setMapOpen] = useState(true)
  const apiRef = useRef<WalkApi | null>(null)
  const stage = useRef<HTMLDivElement>(null)

  /* layout for the whole building */
  const slots = useMemo(() => portraitSlots(data.halls.map((h) => h.portraits.map((p) => p.slug))), [data.halls])
  const portraits = useMemo(() => data.halls.flatMap((h) => h.portraits), [data.halls])
  const cases = useMemo(() => caseSlots(data.books.map((b) => ({ slug: b.slug, hall: b.hall, beside: b.beside })), slots), [data.books, slots])
  const books = useMemo(() => cases.map((c) => data.books.find((b) => b.slug === c.slug)!), [cases, data.books])
  const sceneBooks = useMemo(() => books.map((b) => ({ slug: b.slug, title: b.title, author: b.authorName, year: b.year, cover: b.cover, colour: b.colour })), [books])
  const scenePortraits = useMemo(
    () => portraits.map((p) => ({ slug: p.slug, name: p.name, dates: p.dates, image: p.image ? { url: p.image.url, credit: p.image.credit, licence: p.image.licence } : null })),
    [portraits],
  )
  const hallSigns = useMemo(() => data.halls.map((h) => `${tc('hall', { n: h.number })} · ${h.title}`), [data.halls, tc])

  const wing = data.current.wing
  const currentSlug = data.current.slug
  const hallSlugs = useMemo(() => data.halls.map((h) => h.slug), [data.halls])

  /* initial mode (2D on phones / light tier, or ?view=), position (?pos= means "walk myself") */
  useEffect(() => {
    if (!ready || mode !== null || wing !== 'main') return
    const q = new URLSearchParams(window.location.search)
    const view = q.get('view')
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from URL and device
    setMode(view === '2d' ? '2d' : view === '3d' ? '3d' : prefers2D(quality, window.innerWidth) ? '2d' : '3d')
    setCoarse(window.matchMedia('(pointer: coarse)').matches)
    const p = parsePos(q.get('pos'), startHall)
    if (p) {
      setStart({ ...p, hall: startHall })
      setPose(p)
    }
    // a saved spot, "Enter the museum" (?walk=self) and reduced motion all start in Walk myself
    if (p || q.get('walk') === 'self' || reducedMotion) setControl((c) => ({ ...c, auto: false }))
  }, [ready, quality, mode, wing, startHall, reducedMotion])

  /* reduced motion turns the guided walk off */
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- follow the user's motion setting
    if (reducedMotion) setControl((c) => (c.auto ? { ...c, auto: false } : c))
  }, [reducedMotion])

  /* URL: the hall being walked and the spot in it (replaceState, so Back leaves the museum) */
  const urlTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const urlNext = useRef<{ h: number; p: { x: number; z: number; yaw: number } | null; view?: '2d' | null } | null>(null)
  // throttled (not debounced), so the URL keeps up while the visitor walks
  const syncUrl = useCallback(
    (h: number, p: { x: number; z: number; yaw: number } | null, view?: '2d' | null) => {
      urlNext.current = { h, p, view }
      if (urlTimer.current) return
      urlTimer.current = setTimeout(() => {
        urlTimer.current = null
        const next = urlNext.current
        if (!next) return
        const u = new URL(window.location.href)
        u.pathname = u.pathname.replace(/\/museum\/[^/]+$/, `/museum/${hallSlugs[next.h] ?? currentSlug}`)
        if (next.p) u.searchParams.set('pos', formatPos(next.p.x, next.p.z, next.p.yaw, next.h))
        if (next.view === '2d') u.searchParams.set('view', '2d')
        if (next.view === null) u.searchParams.delete('view')
        u.search = u.searchParams.toString().replace(/%2C/g, ',')
        window.history.replaceState(window.history.state, '', u)
      }, 350)
    },
    [hallSlugs, currentSlug],
  )
  useEffect(() => () => void (urlTimer.current && clearTimeout(urlTimer.current)), [])

  const onPose = useCallback(
    (x: number, z: number, yaw: number) => {
      setPose({ x, z, yaw })
      syncUrl(Math.max(0, Math.min(data.halls.length - 1, Math.floor(-z / 44))), { x, z, yaw })
    },
    [syncUrl, data.halls.length],
  )
  const onManual = useCallback(() => setControl((c) => ({ ...c, auto: false })), [])
  const onEnd = useCallback(() => {
    setEnded(true)
    setControl((c) => ({ ...c, paused: true }))
  }, [])

  const exploreHref = (slug: string) => `/philosophers/${slug}?from=${data.halls[hall]?.slug ?? data.current.slug}&pos=${formatPos(pose.x, pose.z, pose.yaw, hall)}`
  const viewed = viewing?.kind === 'portrait' ? { p: portraits[viewing.index], h: slots[viewing.index].hall } : null
  const viewedBook = viewing?.kind === 'book' ? { b: books[viewing.index], h: cases[viewing.index].hall } : null

  /* E opens the study page of the portrait being viewed */
  useEffect(() => {
    if (mode !== '3d') return
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest?.('input, textarea, select, [contenteditable]') || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key.toLowerCase() === 'e' && viewed) router.push(exploreHref(viewed.p.slug))
      if (e.key.toLowerCase() === 'm') setMapOpen((o) => !o)
      if (e.key === 'Escape') setViewing(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const backToEntrance = () => {
    setFading(true)
    setTimeout(() => router.push('/?exit=1'), reducedMotion ? 0 : 700)
  }
  const walkAgain = () => {
    setEnded(false)
    setViewing(null)
    setControl((c) => ({ ...c, auto: !reducedMotion, paused: false }))
    apiRef.current?.restart(0)
  }
  const visit = (slug: string) => {
    const s = slots.find((x) => x.slug === slug)
    if (!s) return
    stage.current?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' })
    setControl((c) => ({ ...c, auto: false }))
    apiRef.current?.visit(s.index)
  }
  const press = (key: string, type: 'keydown' | 'keyup') => window.dispatchEvent(new KeyboardEvent(type, { key }))

  /* ----- world wing: not part of the building yet ----- */
  const current = data.current
  const heading = splitHl(mode === '3d' ? (data.halls[hall]?.title ?? current.title) : current.title)
  if (current.wing === 'world') {
    return (
      <div className={`${styles.stage} ${styles.stageFlat} on-ink`}>
        {header}
        <div className={styles.hud}>
          <div className={styles.title}>
            <Tag tone="ink">{t('wing')}</Tag>
            <h1 className={styles.h1}>
              {splitHl(current.title).before} <em className="hl">{splitHl(current.title).hl}</em>
            </h1>
            <p className={styles.meta}>{t('toBeCurated')}</p>
          </div>
          <p className={styles.flatNote}>{t('empty')}</p>
          <div className={styles.flatControls}>
            <PillButton href="/museum/hall-1" variant="paper" dot>
              {t('startHall1')}
            </PillButton>
            <PillButton href="/museum" variant="outline">
              {t('halls')}
            </PillButton>
          </div>
        </div>
      </div>
    )
  }

  const shownHall = mode === '3d' ? hall : startHall
  const list = data.halls[shownHall]
  const is3d = mode === '3d'

  return (
    <>
      <div ref={stage} className={`${styles.stage} ${is3d ? '' : styles.stageFlat} on-ink`} data-ready={is3d ? sceneReady : undefined}>
        {is3d ? (
          <div className={styles.canvas}>
            <MuseumScene
              hallSigns={hallSigns}
              entranceSign={t('entrance')}
              endSign={t('hallsToBeCurated')}
              portraits={scenePortraits}
              portraitSlots={slots}
              books={sceneBooks}
              caseSlots={cases}
              settings={settings}
              reducedMotion={reducedMotion}
              control={control}
              start={start}
              viewing={viewing}
              standInLabel={tc('standIn')}
              noDatesLabel={t('profileToBeAddedShort')}
              ariaLabel={t('sceneLabel', { hall: data.halls[hall]?.title ?? current.title })}
              apiRef={apiRef}
              onHall={setHall}
              onView={setViewing}
              onManual={onManual}
              onEnd={onEnd}
              onPose={onPose}
              onReady={() => setSceneReady(true)}
            />
          </div>
        ) : null}
        {header}

        <div className={styles.hud}>
          <div className={styles.title}>
            <Tag tone="ink">{t('hallOf', { n: data.halls[shownHall]?.number ?? current.number, total: data.halls.length })}</Tag>
            <h1 className={styles.h1}>
              {heading.before} <em className="hl">{heading.hl}</em>
            </h1>
            <p className={styles.meta}>
              {[list?.rangeLabel, t('portraits', { count: list?.portraits.length ?? 0 })].filter(Boolean).join(' · ')}
            </p>
          </div>

          {is3d ? (
            <>
              <div className={`${styles.now} ${viewed || viewedBook ? styles.nowOn : ''}`} aria-live="polite">
                {viewed ? (
                  <>
                    <p className={styles.nowLabel}>{t('hallNowViewing', { n: data.halls[viewed.h].number })}</p>
                    <h2 className={styles.nowName}>{viewed.p.name}</h2>
                    {viewed.p.dates ? <p className={styles.nowDates}>{viewed.p.dates}</p> : null}
                    <p className={styles.nowLine}>{viewed.p.line || t('profileToBeAdded')}</p>
                    <p className={styles.nowNote}>{viewed.p.image ? `${viewed.p.image.credit} · ${viewed.p.image.licence}` : t('standInPortrait')}</p>
                    <div className={styles.nowActions}>
                      <PillButton href={exploreHref(viewed.p.slug)} variant="paper" small dot>
                        {te('explore')}
                      </PillButton>
                    </div>
                  </>
                ) : viewedBook ? (
                  <>
                    <p className={styles.nowLabel}>{t(viewedBook.b.shelf === 'further' ? 'hallFurtherReading' : 'hallPrimaryText', { n: data.halls[viewedBook.h].number })}</p>
                    <h2 className={styles.nowName}>{viewedBook.b.title}</h2>
                    <p className={styles.nowDates}>{[viewedBook.b.authorName, viewedBook.b.year].filter(Boolean).join(' · ')}</p>
                    <p className={styles.nowLine}>{viewedBook.b.caption || tc('toBeAdded')}</p>
                    <p className={styles.nowNote}>{viewedBook.b.cover ? `${viewedBook.b.cover.credit} · ${viewedBook.b.cover.licence}` : t('standInCover')}</p>
                  </>
                ) : null}
              </div>

              <div className={styles.bar}>
                {control.auto ? (
                  <PillButton variant="paper" onClick={() => setControl((c) => ({ ...c, paused: !c.paused }))}>
                    {control.paused ? t('resumeWalk') : t('pauseWalk')}
                  </PillButton>
                ) : null}
                {!reducedMotion ? (
                  <PillButton
                    variant="outline"
                    aria-pressed={!control.auto}
                    onClick={() => {
                      setViewing(null)
                      setEnded(false)
                      setControl((c) => ({ ...c, auto: !c.auto, paused: false }))
                    }}
                  >
                    {control.auto ? t('walkMyself') : t('autoWalk')}
                  </PillButton>
                ) : null}
                {control.auto ? (
                  <PillButton variant="outline" onClick={() => setControl((c) => ({ ...c, speed: c.speed === 1 ? 2 : c.speed === 2 ? 4 : 1 }))}>
                    {t('speed', { n: control.speed })}
                  </PillButton>
                ) : null}
                <PillButton variant="outline" aria-pressed={control.eye} onClick={() => setControl((c) => ({ ...c, eye: !c.eye }))}>
                  {t('eyeView')}
                </PillButton>
                <PillButton variant="outline" onClick={backToEntrance}>
                  {t('backToEntrance')}
                </PillButton>
                <PillButton href="/museum/library" variant="outline">
                  {t('library')}
                </PillButton>
                <PillButton href="/museum/theatre" variant="outline">
                  {t('theatre')}
                </PillButton>
                <PillButton
                  variant="outline"
                  onClick={() => {
                    setMode('2d')
                    syncUrl(hall, null, '2d')
                  }}
                >
                  {t('show2d')}
                </PillButton>
                <span className={styles.keys}>{coarse ? t('touchKeys') : t('keys')}</span>
              </div>

              {mapOpen ? <Minimap halls={data.map} current={data.halls[hall]?.slug ?? current.slug} progress={hallProgress(pose.z, hall)} label={t('map')} libraryLabel={t('library')} theatreLabel={t('theatre')} /> : null}

              {coarse && !control.auto ? (
                <div className={styles.pad} role="group" aria-label={t('padLabel')}>
                  {PAD.map((b) => (
                    <button
                      key={b.key}
                      type="button"
                      className={styles.padButton}
                      style={{ gridArea: b.area }}
                      aria-label={t(b.label)}
                      onPointerDown={(e) => {
                        e.preventDefault()
                        press(b.key, 'keydown')
                      }}
                      onPointerUp={() => press(b.key, 'keyup')}
                      onPointerLeave={() => press(b.key, 'keyup')}
                      onPointerCancel={() => press(b.key, 'keyup')}
                    >
                      {b.glyph}
                    </button>
                  ))}
                </div>
              ) : null}

              {ended ? (
                <div className={styles.end} role="dialog" aria-modal="false" aria-labelledby="walk-end">
                  <div className={styles.endInner}>
                    <Tag>{t('endTag')}</Tag>
                    <h2 id="walk-end" className={styles.endTitle}>
                      {t('endTitle', { first: portraits[0]?.name ?? '' })}
                    </h2>
                    <p className={styles.endBody}>{t('endBody')}</p>
                    <div className={styles.nowActions}>
                      <PillButton variant="ink" dot onClick={walkAgain} autoFocus>
                        {t('walkAgain')}
                      </PillButton>
                      <PillButton variant="outline" onClick={backToEntrance}>
                        {t('backToEntrance')}
                      </PillButton>
                    </div>
                  </div>
                </div>
              ) : null}
            </>
          ) : mode === '2d' ? (
            <div className={styles.flatControls}>
              <PillButton
                variant="paper"
                onClick={() => {
                  setMode('3d')
                  syncUrl(startHall, null, null)
                }}
              >
                {t('show3d')}
              </PillButton>
              {data.halls[startHall + 1] ? (
                <PillButton href={`/museum/${data.halls[startHall + 1].slug}?view=2d`} variant="outline">
                  {t('toHall', { name: data.halls[startHall + 1].title })} →
                </PillButton>
              ) : null}
            </div>
          ) : null}
        </div>
        <div className={`${styles.fade} ${fading ? styles.fadeOn : ''}`} aria-hidden="true" />
      </div>

      {/* The same hall as a list: the keyboard / screen-reader route in 3D, and the gallery in 2D. */}
      {list ? (
        <section className={`container ${styles.list}`} aria-labelledby="portrait-list">
          <h2 id="portrait-list" className={styles.listTitle}>
            {mode === '2d' ? t('gallery') : t('portraitList')}
          </h2>
          {is3d ? <p className={styles.listHint}>{t('portraitListHint')}</p> : null}
          {mode === '2d' ? (
            <ul className={styles.gallery}>
              {list.portraits.map((p) => (
                <li key={p.slug} className={styles.galleryItem}>
                  <Portrait name={p.name} image={p.image} sizes="(max-width: 760px) 50vw, 240px" />
                  <h3 className={styles.galleryName}>
                    <Link href={`/philosophers/${p.slug}?from=${list.slug}`}>{p.name}</Link>
                  </h3>
                  <p className={styles.galleryDates}>{p.dates || tc('toBeAdded')}</p>
                </li>
              ))}
            </ul>
          ) : (
            <ol className={styles.rows}>
              {list.portraits.map((p) => (
                <li key={p.slug} className={styles.row}>
                  <span className={styles.rowName}>{p.name}</span>
                  <span className={styles.rowDates}>{p.dates || tc('toBeAdded')}</span>
                  {is3d ? (
                    <PillButton variant="outline" small onClick={() => visit(p.slug)}>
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
          {books.filter((b) => b.hall === shownHall).length ? (
            <>
              <h3 className={styles.listSub}>{t('casesInHall')}</h3>
              <ul className={styles.bookRows}>
                {books
                  .filter((b) => b.hall === shownHall)
                  .map((b) => (
                    <li key={b.slug}>
                      <em>{b.title}</em> — {b.authorName}
                      {b.year ? `, ${b.year}` : ''}
                      {b.caption ? <span className={styles.rowDates}> · {b.caption}</span> : null}
                    </li>
                  ))}
              </ul>
            </>
          ) : null}
        </section>
      ) : null}
    </>
  )
}
