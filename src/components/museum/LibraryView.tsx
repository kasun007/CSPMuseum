'use client'

import { useTranslations } from 'next-intl'
import dynamic from 'next/dynamic'
import Image from 'next/image'
import { useCallback, useEffect, useRef, useState } from 'react'
import { PillButton } from '@/components/csp/PillButton'
import { Tag } from '@/components/csp/Tag'
import { useReducedMotion } from '@/lib/preferences'
import type { LibraryApi } from '@/three/scenes/LibraryScene'
import { prefers2D, useQuality } from '@/three/quality'
import styles from './museum.module.css'

const LibraryScene = dynamic(() => import('@/three/scenes/LibraryScene').then((m) => m.LibraryScene), { ssr: false })

export type LibraryPublication = {
  slug: string
  title: string
  authors: string
  price: string
  launchDate: string
  url: string
  cover: { url: string; alt: string; credit: string; licence: string } | null
}

/**
 * The CSP Library: CSP's own publications, face-out on lit shelves in a walkable reading room,
 * with the same books as an HTML shelf below (the 2D view on phones and for keyboard users).
 * Everything shown comes from the Publications collection; empty fields read "To be added".
 */
export function LibraryView({ books, header }: { books: LibraryPublication[]; header: React.ReactNode }) {
  const t = useTranslations('library')
  const tm = useTranslations('museum')
  const tc = useTranslations('common')
  const reducedMotion = useReducedMotion()
  const { quality, settings, ready } = useQuality()
  const [mode, setMode] = useState<'3d' | '2d' | null>(null)
  const [viewing, setViewing] = useState<number | null>(null)
  const [eye, setEye] = useState(false)
  const [sceneReady, setSceneReady] = useState(false)
  const apiRef = useRef<LibraryApi | null>(null)
  const stage = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!ready || mode !== null) return
    const view = new URLSearchParams(window.location.search).get('view')
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from URL and device
    setMode(view === '2d' ? '2d' : view === '3d' ? '3d' : prefers2D(quality, window.innerWidth) ? '2d' : '3d')
  }, [ready, quality, mode])

  useEffect(() => {
    if (mode !== '3d') return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setViewing(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mode])

  const visit = useCallback(
    (i: number) => {
      stage.current?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' })
      apiRef.current?.visit(i)
    },
    [reducedMotion],
  )
  const b = viewing !== null ? books[viewing] : null
  const shown = books.slice(0, 6)
  const is3d = mode === '3d'
  const tba = tc('toBeAdded')

  return (
    <>
      <div ref={stage} className={`${styles.stage} ${is3d ? '' : styles.stageFlat} on-ink`} data-ready={is3d ? sceneReady : undefined}>
        {is3d ? (
          <div className={styles.canvas}>
            <LibraryScene
              books={shown.map((p) => ({ slug: p.slug, title: p.title, cover: p.cover?.url ?? null }))}
              settings={settings}
              signText={t('sign')}
              ariaLabel={t('sceneLabel')}
              viewing={viewing}
              eye={eye}
              reducedMotion={reducedMotion}
              apiRef={apiRef}
              onView={setViewing}
              onReady={() => setSceneReady(true)}
            />
          </div>
        ) : null}
        {header}
        <div className={styles.hud}>
          <div className={styles.title}>
            <Tag tone="ink">{t('tag')}</Tag>
            <h1 className={styles.h1}>
              {t('headingBefore')} <em className="hl">{t('headingHl')}</em>
            </h1>
            <p className={styles.meta}>{t('count', { count: books.length })}</p>
          </div>
          {is3d ? (
            <>
              <div className={`${styles.now} ${b ? styles.nowOn : ''}`} aria-live="polite">
                {b ? (
                  <>
                    <p className={styles.nowLabel}>{t('cardLabel')}</p>
                    <h2 className={styles.nowName}>{b.title}</h2>
                    <p className={styles.nowDates}>{b.authors || tba}</p>
                    <p className={styles.nowLine}>
                      {t('price')}: {b.price || tba}
                      <br />
                      {t('launched')}: {b.launchDate || tba}
                    </p>
                    {b.cover ? <p className={styles.nowNote}>{`${b.cover.credit} · ${b.cover.licence}`}</p> : null}
                    <div className={styles.nowActions}>
                      <PillButton href={b.url} external variant="paper" small dot>
                        {t('viewOnCsp')}
                      </PillButton>
                    </div>
                  </>
                ) : null}
              </div>
              <div className={styles.bar}>
                <PillButton variant="outline" aria-pressed={eye} onClick={() => setEye((e) => !e)}>
                  {tm('eyeView')}
                </PillButton>
                <PillButton href="/museum/hall-1?walk=self" variant="outline">
                  {t('backToMuseum')}
                </PillButton>
                <PillButton variant="outline" onClick={() => setMode('2d')}>
                  {t('showShelf')}
                </PillButton>
                <span className={styles.keys}>{t('keys')}</span>
              </div>
            </>
          ) : mode === '2d' ? (
            <div className={styles.flatControls}>
              <PillButton variant="paper" onClick={() => setMode('3d')}>
                {t('show3d')}
              </PillButton>
              <PillButton href="/museum" variant="outline">
                {tm('halls')}
              </PillButton>
            </div>
          ) : null}
        </div>
      </div>

      <section className={`container ${styles.list}`} aria-labelledby="library-shelf">
        <h2 id="library-shelf" className={styles.listTitle}>
          {t('shelfTitle')}
        </h2>
        <p className={styles.listHint}>{t('shelfHint')}</p>
        <ul className={styles.gallery}>
          {books.map((p, i) => (
            <li key={p.slug} className={styles.galleryItem}>
              <div className={styles.cover}>
                {p.cover ? (
                  <Image src={p.cover.url} alt={p.cover.alt || p.title} fill sizes="(max-width: 760px) 50vw, 240px" className={styles.coverImg} />
                ) : (
                  <span className="to-be-added">{tba}</span>
                )}
              </div>
              <h3 className={styles.galleryName}>{p.title}</h3>
              <p className={styles.galleryDates}>{p.authors || tba}</p>
              <p className={styles.galleryDates}>
                {t('price')}: {p.price || tba}
              </p>
              {p.cover ? <p className={styles.coverCredit}>{`${p.cover.credit} · ${p.cover.licence}`}</p> : null}
              <div className={styles.galleryActions}>
                {is3d && i < 6 ? (
                  <PillButton variant="outline" small onClick={() => visit(i)}>
                    {tm('walkHere')}
                  </PillButton>
                ) : null}
                <PillButton href={p.url} external variant="ink" small>
                  {t('viewOnCsp')}
                </PillButton>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
