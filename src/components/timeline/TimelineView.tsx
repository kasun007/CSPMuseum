'use client'

import { useTranslations } from 'next-intl'
import dynamic from 'next/dynamic'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { PillButton } from '@/components/csp/PillButton'
import { Link } from '@/i18n/navigation'
import { useLightweight, useReducedMotion } from '@/lib/preferences'
import { prefers2D, useQuality } from '@/three/quality'
import { LifespanChart } from './LifespanChart'
import { LinkSwatch } from './LinkSwatch'
import type { TimelineData } from './types'
import styles from './timeline.module.css'

const TimelineScene = dynamic(() => import('@/three/scenes/TimelineScene'), { ssr: false })

export function TimelineView({ data }: { data: TimelineData }) {
  const t = useTranslations('timeline')
  const tc = useTranslations('common')
  const tn = useTranslations('network')
  const reducedMotion = useReducedMotion()
  const { quality, ready } = useQuality()
  const [lightweight, setLightweight] = useLightweight()
  const [mode, setMode] = useState<'3d' | '2d' | null>(null)
  const [focus, setFocus] = useState<number | null>(0)
  const [selected, setSelected] = useState<string | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)

  /* Initial view: 2D on phones / light tier; ?period= focuses a period. */
  useEffect(() => {
    if (!ready || mode !== null) return
    const params = new URLSearchParams(window.location.search)
    const idx = data.periods.findIndex((p) => p.slug === params.get('period'))
    const sel = params.get('focus')
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from URL and device
    setMode(prefers2D(quality, window.innerWidth) ? '2d' : '3d')
    if (idx >= 0) setFocus(idx)
    if (sel && data.nodes.some((n) => n.slug === sel)) setSelected(sel)
  }, [ready, quality, mode, data])

  const step = useCallback(
    (d: number) => setFocus((f) => Math.min(data.periods.length - 1, Math.max(0, (f ?? -1) + d))),
    [data.periods.length],
  )

  useEffect(() => {
    if (mode !== '3d') return
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (el.closest('input, select, textarea')) return
      if (e.key === 'ArrowRight') step(1)
      if (e.key === 'ArrowLeft') step(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mode, step])

  const period = focus === null ? null : data.periods[focus]
  const list = useMemo(() => (period ? data.nodes.filter((n) => n.period === period.slug) : []), [period, data.nodes])
  const hov = hovered ? data.nodes.find((n) => n.slug === hovered) : null
  const sel = selected ? data.nodes.find((n) => n.slug === selected) : null
  const selLinks = selected ? data.links.filter((l) => l.from === selected || l.to === selected) : []
  const name = (slug: string) => data.nodes.find((n) => n.slug === slug)?.name ?? slug

  const select = (slug: string) => {
    setSelected((s) => (s === slug ? null : slug))
    const n = data.nodes.find((x) => x.slug === slug)
    const idx = data.periods.findIndex((p) => p.slug === n?.period)
    if (idx >= 0) setFocus(idx)
  }

  return (
    <div className={styles.view}>
      <div className={styles.toolbar} role="toolbar" aria-label={t('title')}>
        <div className={styles.toolGroup}>
          <PillButton variant="outline" small aria-pressed={mode === '3d'} onClick={() => setMode('3d')}>
            {tc('view3d')}
          </PillButton>
          <PillButton variant="outline" small aria-pressed={mode === '2d'} onClick={() => setMode('2d')}>
            {tc('view2d')}
          </PillButton>
          <PillButton variant="outline" small aria-pressed={lightweight} onClick={() => setLightweight(!lightweight)}>
            {tc('lightweight')}
          </PillButton>
        </div>
        {mode === '3d' ? (
          <div className={styles.toolGroup}>
            <PillButton variant="outline" small onClick={() => step(-1)} disabled={focus === 0}>
              ← {t('prevPeriod')}
            </PillButton>
            <PillButton variant="outline" small aria-pressed={focus === null} onClick={() => setFocus(null)}>
              {t('overview')}
            </PillButton>
            <PillButton variant="outline" small onClick={() => step(1)} disabled={focus === data.periods.length - 1}>
              {t('nextPeriod')} →
            </PillButton>
            <span className={styles.hint}>{t('keysHint')}</span>
          </div>
        ) : null}
      </div>

      {mode === '3d' ? (
        <div className={`${styles.stage} on-ink`}>
          <div className={styles.canvas}>
            <TimelineScene
              data={data}
              quality={quality}
              reducedMotion={reducedMotion}
              focus={focus}
              selected={selected}
              hovered={hovered}
              onSelect={select}
              onHover={setHovered}
              label={t('title')}
            />
            {hov ? (
              <div className={styles.hoverCard} role="status">
                <strong>{hov.name}</strong>
                <span>{[hov.dates, hov.movement].filter(Boolean).join(' · ')}</span>
                {hov.line ? <span className={styles.hoverLine}>{hov.line}</span> : null}
              </div>
            ) : null}
            <p className={styles.qualityTag}>
              {tc('quality')}: {tc(`quality_${quality}`)}
            </p>
          </div>
          <aside className={styles.side}>
            <nav aria-label={t('periodList', { period: period?.title ?? t('overview') })}>
              <ul className={styles.periodTabs}>
                {data.periods.map((p, i) => (
                  <li key={p.slug}>
                    <button type="button" className={styles.periodTab} aria-pressed={focus === i} onClick={() => setFocus(i)}>
                      {p.order}
                    </button>
                  </li>
                ))}
              </ul>
              <p className={styles.sideTitle}>{period ? `${period.title} · ${period.rangeLabel}` : t('overview')}</p>
              <ul className={styles.people}>
                {list.map((n) => (
                  <li key={n.slug}>
                    <button
                      type="button"
                      className={styles.person}
                      aria-pressed={selected === n.slug}
                      onClick={() => select(n.slug)}
                      onFocus={() => setHovered(n.slug)}
                      onBlur={() => setHovered(null)}
                    >
                      <span>{n.name}</span>
                      <span className={styles.personDates}>{n.dates || tc('toBeAdded')}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>
        </div>
      ) : null}

      {sel ? (
        <section className={styles.selPanel} aria-live="polite" aria-labelledby="sel-name">
          <div>
            <p className={styles.small}>{t('selectedLabel')}</p>
            <h2 id="sel-name" className={styles.selName}>
              {sel.name}
            </h2>
            <p className={styles.small}>{[sel.dates, sel.movement].filter(Boolean).join(' · ')}</p>
            {sel.line ? <p className={styles.selLine}>{sel.line}</p> : null}
            <PillButton href={`/philosophers/${sel.slug}`} variant="ink" dot small>
              {t('openStudy')}
            </PillButton>
          </div>
          <div>
            <p className={styles.small}>{t('connections')}</p>
            {selLinks.length ? (
              <ul className={styles.links}>
                {selLinks.map((l) => (
                  <li key={`${l.from}-${l.to}-${l.kind}`}>
                    <LinkSwatch kind={l.kind} />
                    <span>
                      <strong>
                        {name(l.from)} → {name(l.to)}
                      </strong>{' '}
                      <span className={styles.kind}>({tc(`kind_${l.kind}`)})</span>
                      <br />
                      <span className={styles.small}>{l.note}</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.small}>{t('noConnections')}</p>
            )}
          </div>
        </section>
      ) : null}

      <section className={styles.chartSection} aria-labelledby="chart-h">
        <h2 id="chart-h" className={styles.chartTitle}>
          {t('chart')}
        </h2>
        <ul className={styles.legend}>
          {(['influence', 'critique', 'affinity'] as const).map((k) => (
            <li key={k}>
              <LinkSwatch kind={k} /> {tc(`kind_${k}`)}
            </li>
          ))}
        </ul>
        <LifespanChart data={data} selected={selected} onSelect={mode === '3d' ? select : undefined} />
      </section>
      <p className={styles.small}>
        <Link href={selected ? `/network?focus=${selected}` : '/network'}>{tn('title')} →</Link>
      </p>
    </div>
  )
}
