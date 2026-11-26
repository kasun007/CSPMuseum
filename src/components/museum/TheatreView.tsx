'use client'

import { useFormatter, useTranslations } from 'next-intl'
import dynamic from 'next/dynamic'
import Image from 'next/image'
import { useCallback, useEffect, useRef, useState } from 'react'
import { PillButton } from '@/components/csp/PillButton'
import { Tag } from '@/components/csp/Tag'
import { useReducedMotion } from '@/lib/preferences'
import type { ScreenRect, TheaterApi } from '@/three/scenes/TheaterScene'
import { SEATS } from '@/three/scenes/theaterLayout'
import { prefers2D, useQuality } from '@/three/quality'
import styles from './theatre.module.css'
import m from './museum.module.css'

const TheaterScene = dynamic(() => import('@/three/scenes/TheaterScene').then((x) => x.TheaterScene), { ssr: false })

export type TheatreVideo = { id: string; title: string; published: string; description: string }

const CHANNEL = 'https://www.youtube.com/@EidosbyCSP'
const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`
/** privacy-enhanced embed; only loaded after the visitor presses Play */
const embedUrl = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`
/** titles are published in Sinhala, English or both: mark Sinhala ones so the Sinhala font and screen-reader voice apply */
const langOf = (s: string) => (/[඀-෿]/.test(s) ? 'si' : undefined)

/**
 * The Video Theatre: CSP's Eidos videos on a cinema screen. The 3D room shows the chosen
 * video's thumbnail; pressing Play lays the YouTube player exactly over the screen and dims
 * the house lights. On phones / light tier (and with "Show programme") it is a plain player
 * above the programme list. Titles and dates are as published on the channel.
 */
export function TheatreView({ videos, header }: { videos: TheatreVideo[]; header: React.ReactNode }) {
  const t = useTranslations('theatre')
  const tm = useTranslations('museum')
  const format = useFormatter()
  const reducedMotion = useReducedMotion()
  const { quality, settings, ready } = useQuality()
  const [mode, setMode] = useState<'3d' | '2d' | null>(null)
  const [current, setCurrent] = useState<number | null>(videos.length ? 0 : null)
  const [playing, setPlaying] = useState(false)
  const [rect, setRect] = useState<ScreenRect | null>(null)
  const [sceneReady, setSceneReady] = useState(false)
  const [seat, setSeat] = useState<number | null>(null)
  const [goingToSeat, setGoingToSeat] = useState(false)
  const [eye, setEye] = useState(false)
  const stage = useRef<HTMLDivElement>(null)
  const apiRef = useRef<TheaterApi | null>(null)

  useEffect(() => {
    if (!ready || mode !== null) return
    const q = new URLSearchParams(window.location.search)
    const view = q.get('view')
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from URL and device
    setMode(view === '2d' ? '2d' : view === '3d' ? '3d' : prefers2D(quality, window.innerWidth) ? '2d' : '3d')
    const v = videos.findIndex((x) => x.id === q.get('v'))
    if (v >= 0) setCurrent(v)
  }, [ready, quality, mode, videos])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPlaying(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const play = useCallback(
    (i: number) => {
      setCurrent(i)
      setPlaying(true)
      // in the 3D theatre the visitor first walks to a seat; the film starts once they are sitting
      if (mode === '3d' && seat === null) {
        setGoingToSeat(true)
        apiRef.current?.sit()
      }
      const u = new URL(window.location.href)
      u.searchParams.set('v', videos[i].id)
      window.history.replaceState(window.history.state, '', u)
      stage.current?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' })
    },
    [videos, reducedMotion, mode, seat],
  )

  const onSeated = useCallback((s: number | null) => {
    setSeat(s)
    setGoingToSeat(false)
    if (s === null) setPlaying(false)
  }, [])
  const takeSeat = () => {
    setGoingToSeat(true)
    apiRef.current?.sit()
  }
  const v = current !== null ? videos[current] : null
  const seated = seat !== null
  const is3d = mode === '3d'
  const date = (s: string) => (s ? format.dateTime(new Date(`${s}T00:00:00`), { year: 'numeric', month: 'long', day: 'numeric' }) : '')
  const player = (style?: React.CSSProperties, className?: string) =>
    v && playing ? (
      <iframe
        key={v.id}
        className={className}
        style={style}
        src={embedUrl(v.id)}
        title={t('playerTitle', { title: v.title })}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    ) : null

  return (
    <>
      <div ref={stage} className={`${m.stage} ${is3d ? '' : m.stageFlat} on-ink`} data-ready={is3d ? sceneReady : undefined}>
        {is3d ? (
          <div className={m.canvas}>
            <TheaterScene
              video={v ? { id: v.id, title: v.title } : null}
              playing={playing && seated}
              eye={eye}
              apiRef={apiRef}
              onSeated={onSeated}
              idleTitle={t('idle')}
              settings={settings}
              reducedMotion={reducedMotion}
              ariaLabel={t('sceneLabel')}
              onScreenRect={setRect}
              onReady={() => setSceneReady(true)}
            />
          </div>
        ) : null}
        {is3d && seated && rect && sceneReady ? player({ left: rect.left, top: rect.top, width: rect.width, height: rect.height }, styles.screenPlayer) : null}
        {header}
        <div className={m.hud}>
          <div className={m.title}>
            <Tag tone="ink">{t('tag')}</Tag>
            <h1 className={m.h1}>
              {t('headingBefore')} <em className="hl">{t('headingHl')}</em>
            </h1>
            <p className={m.meta}>{t('count', { count: videos.length })}</p>
          </div>
          {is3d ? (
            <>
              <p className={styles.status} aria-live="polite">
                {seated ? t('seatedAt', { row: SEATS[seat].row + 1, seat: SEATS[seat].k + 1 }) : goingToSeat ? t('findingSeat') : t('walking')}
              </p>
              <div className={m.bar}>
                {seated ? (
                  <>
                    {v ? (
                      playing ? (
                        <PillButton variant="paper" onClick={() => setPlaying(false)}>
                          {t('stop')}
                        </PillButton>
                      ) : (
                        <PillButton variant="paper" dot onClick={() => play(current!)}>
                          {t('play')}
                        </PillButton>
                      )
                    ) : null}
                    <PillButton variant="outline" onClick={() => apiRef.current?.stand()}>
                      {t('standUp')}
                    </PillButton>
                    <PillButton variant="outline" aria-pressed={eye} onClick={() => setEye((e) => !e)}>
                      {tm('eyeView')}
                    </PillButton>
                  </>
                ) : (
                  <>
                    <PillButton variant="paper" dot onClick={takeSeat} disabled={goingToSeat}>
                      {t('takeSeat')}
                    </PillButton>
                    {v ? (
                      <PillButton variant="outline" onClick={() => play(current!)}>
                        {t('play')}
                      </PillButton>
                    ) : null}
                    <PillButton href="/museum/hall-1?walk=self" variant="outline">
                      {t('backToMuseum')}
                    </PillButton>
                  </>
                )}
                <PillButton variant="outline" onClick={() => setMode('2d')}>
                  {t('showList')}
                </PillButton>
                <span className={m.keys}>{seated ? t('keysSeated') : t('keys')}</span>
              </div>
            </>
          ) : mode === '2d' ? (
            <div className={m.flatControls}>
              <PillButton variant="paper" onClick={() => setMode('3d')}>
                {t('show3d')}
              </PillButton>
              <PillButton href="/museum" variant="outline">
                {tm('halls')}
              </PillButton>
            </div>
          ) : null}
        </div>
        {!is3d && mode !== null && v ? (
          <div className={`container ${styles.flatScreen}`}>
            <div className={styles.frame}>
              {playing ? (
                player(undefined, styles.flatPlayer)
              ) : (
                <button type="button" className={styles.poster} onClick={() => play(current!)} aria-label={`${t('play')}: ${v.title}`}>
                  <Image src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`} alt="" fill sizes="(max-width: 1100px) 100vw, 960px" className={styles.posterImg} />
                  <span className={styles.playMark} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        ) : null}
      </div>

      {v ? (
        <section className={`container ${styles.now}`} aria-live="polite" aria-labelledby="now-showing">
          <p className={styles.nowLabel} id="now-showing">
            {playing ? t('playing') : t('nowShowing')}
          </p>
          <h2 className={styles.nowTitle} lang={langOf(v.title)}>
            {v.title}
          </h2>
          {v.published ? <p className={styles.meta}>{t('published', { date: date(v.published) })}</p> : null}
          {v.description ? (
            <p className={styles.desc} lang={langOf(v.description)}>
              {v.description}
            </p>
          ) : null}
          <div className={styles.actions}>
            <PillButton href={watchUrl(v.id)} external variant="outline" small>
              {t('watchOnYouTube')}
            </PillButton>
            <PillButton href={CHANNEL} external variant="outline" small>
              {t('channel')}
            </PillButton>
          </div>
        </section>
      ) : null}

      <section className={`container ${m.list}`} aria-labelledby="programme">
        <h2 id="programme" className={m.listTitle}>
          {t('programme')}
        </h2>
        <p className={m.listHint}>{t('programmeHint')}</p>
        {videos.length === 0 ? (
          <p className="to-be-added">{t('empty')}</p>
        ) : (
          <ol className={styles.programme}>
            {videos.map((x, i) => (
              <li key={x.id} className={`${styles.item} ${i === current ? styles.itemOn : ''}`}>
                <div className={styles.thumb}>
                  <Image src={`https://i.ytimg.com/vi/${x.id}/mqdefault.jpg`} alt="" fill sizes="(max-width: 760px) 100vw, 320px" className={styles.thumbImg} />
                </div>
                <h3 className={styles.itemTitle} lang={langOf(x.title)}>
                  {x.title}
                </h3>
                {x.published ? <p className={styles.meta}>{date(x.published)}</p> : null}
                <div className={styles.actions}>
                  <PillButton variant={i === current && playing ? 'ink' : 'outline'} small aria-pressed={i === current && playing} onClick={() => play(i)}>
                    {i === current && playing ? t('playing') : t('play')}
                  </PillButton>
                  <PillButton href={watchUrl(x.id)} external variant="outline" small>
                    {t('watchOnYouTube')}
                  </PillButton>
                </div>
              </li>
            ))}
          </ol>
        )}
        <p className={m.listHint}>{t('source')}</p>
      </section>
    </>
  )
}
