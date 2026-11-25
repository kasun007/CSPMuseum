'use client'

import { useTranslations } from 'next-intl'
import dynamic from 'next/dynamic'
import { useEffect, useMemo, useState } from 'react'
import { PillButton } from '@/components/csp/PillButton'
import { LINK_COLOR, LINK_DASH, LinkSwatch } from '@/components/timeline/LinkSwatch'
import type { TimelineData } from '@/components/timeline/types'
import { Link } from '@/i18n/navigation'
import { layoutNetwork, sharedMovementEdges, visibleEdges, type NetEdge } from '@/lib/network'
import { useReducedMotion } from '@/lib/preferences'
import { AXIS_TICKS, timeToUnit, yearLabel } from '@/lib/timescale'
import { prefers2D, useQuality } from '@/three/quality'
import styles from './network.module.css'

const NetworkScene = dynamic(() => import('@/three/scenes/NetworkScene'), { ssr: false })

type Kind = NetEdge['kind']
const KINDS: Kind[] = ['influence', 'critique', 'affinity', 'movement']

const W = 1240
const LEFT = 30
const ROW = 38
const TOP = 30

export function NetworkView({ data }: { data: TimelineData }) {
  const t = useTranslations('network')
  const tc = useTranslations('common')
  const tt = useTranslations('timeline')
  const reducedMotion = useReducedMotion()
  const { quality, ready } = useQuality()
  const [mode, setMode] = useState<'3d' | '2d'>('2d')
  const [selected, setSelected] = useState<string | null>(null)
  const [filters, setFilters] = useState<Record<Kind, boolean>>({ influence: true, critique: true, affinity: true, movement: false })

  useEffect(() => {
    if (!ready) return
    const focus = new URLSearchParams(window.location.search).get('focus')
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from URL and device
    if (focus && data.nodes.some((n) => n.slug === focus)) setSelected(focus)
    setMode(prefers2D(quality, window.innerWidth) ? '2d' : '3d')
  }, [ready, quality, data.nodes])

  const { nodes, clusters } = useMemo(() => layoutNetwork(data), [data])
  const shared = useMemo(() => sharedMovementEdges(data), [data])
  const all: NetEdge[] = useMemo(() => [...data.links, ...shared], [data.links, shared])
  const edges = visibleEdges(all, filters, selected)
  const connected = new Set(edges.flatMap((e) => [e.from, e.to]))
  const byId = new Map(nodes.map((n) => [n.slug, n]))
  /* alternate labels above/below within each row so neighbours don't collide */
  const labelBelow = useMemo(() => {
    const m = new Map<string, boolean>()
    const rows = new Map<number, typeof nodes>()
    nodes.forEach((n) => rows.set(n.row, [...(rows.get(n.row) ?? []), n]))
    rows.forEach((list) => [...list].sort((a, b) => a.x - b.x).forEach((n, i) => m.set(n.slug, i % 2 === 1)))
    return m
  }, [nodes])
  const name = (s: string) => byId.get(s)?.name ?? s
  const sel = selected ? byId.get(selected) : null
  const select = (slug: string) => setSelected((s) => (s === slug ? null : slug))

  const x = (u: number) => LEFT + u * (W - LEFT * 2)
  const y = (row: number) => TOP + row * ROW
  const H = TOP + clusters.length * ROW + 30

  return (
    <div className={styles.view}>
      <div className={styles.toolbar}>
        <div className={styles.group}>
          <PillButton variant="outline" small aria-pressed={mode === '3d'} onClick={() => setMode('3d')}>
            {tc('view3d')}
          </PillButton>
          <PillButton variant="outline" small aria-pressed={mode === '2d'} onClick={() => setMode('2d')}>
            {tc('view2d')}
          </PillButton>
        </div>
        <fieldset className={styles.group}>
          <legend className="sr-only">{t('filters')}</legend>
          {KINDS.map((k) => (
            <PillButton key={k} variant="outline" small aria-pressed={filters[k]} onClick={() => setFilters((f) => ({ ...f, [k]: !f[k] }))}>
              <span className={styles.kindLabel}>
                <LinkSwatch kind={k} /> {tc(`kind_${k}`)}
              </span>
            </PillButton>
          ))}
        </fieldset>
      </div>

      <div className={styles.main}>
        <div className={styles.canvasWrap}>
          {mode === '3d' ? (
            <div className={`${styles.stage3d} on-ink`}>
              <NetworkScene
                nodes={nodes}
                clusters={clusters.length}
                edges={edges}
                selected={selected}
                connected={connected}
                quality={quality}
                reducedMotion={reducedMotion}
                onSelect={select}
                label={t('title')}
              />
            </div>
          ) : (
            <div className={styles.svgScroll}>
              <svg viewBox={`0 0 ${W} ${H}`} className={styles.svg} role="group" aria-label={t('title')}>
                {clusters.map((c, i) => (
                  <g key={c || 'none'}>
                    <line x1={LEFT} x2={W - LEFT} y1={y(i)} y2={y(i)} stroke="var(--color-line)" />
                    <text x={LEFT} y={y(i) - 8} className={styles.clusterLabel}>
                      {data.movementNames[c] ?? tc('toBeAdded')}
                    </text>
                  </g>
                ))}
                {AXIS_TICKS.map((yr) => (
                  <text key={yr} x={x(timeToUnit(yr))} y={H - 8} textAnchor="middle" className={styles.tick}>
                    {yearLabel(yr)}
                  </text>
                ))}
                {edges.map((e) => {
                  const a = byId.get(e.from)
                  const b = byId.get(e.to)
                  if (!a || !b) return null
                  const x1 = x(a.x)
                  const y1 = y(a.row)
                  const x2 = x(b.x)
                  const y2 = y(b.row)
                  const bend = Math.min(60, Math.abs(x2 - x1) * 0.25)
                  return (
                    <path
                      key={`${e.from}-${e.to}-${e.kind}`}
                      d={`M${x1},${y1} Q${(x1 + x2) / 2},${Math.min(y1, y2) - bend} ${x2},${y2}`}
                      fill="none"
                      stroke={LINK_COLOR[e.kind]}
                      strokeWidth={e.kind === 'movement' ? 1 : 2}
                      strokeDasharray={LINK_DASH[e.kind]}
                      strokeLinecap="round"
                      opacity={e.kind === 'movement' ? 0.6 : 0.9}
                    />
                  )
                })}
                {nodes.map((n) => {
                  const isSel = n.slug === selected
                  const dim = selected !== null && !isSel && !connected.has(n.slug)
                  return (
                    <g
                      key={n.slug}
                      role="button"
                      tabIndex={0}
                      aria-pressed={isSel}
                      aria-label={`${n.name}${n.dates ? `, ${n.dates}` : ''}`}
                      className={styles.node}
                      transform={`translate(${x(n.x)},${y(n.row)})`}
                      opacity={dim ? 0.3 : 1}
                      onClick={() => select(n.slug)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          select(n.slug)
                        }
                        if (e.key === 'Escape') setSelected(null)
                      }}
                    >
                      <circle r={isSel ? 8 : 5.5} fill={isSel ? 'var(--color-accent)' : 'var(--color-ink)'} stroke="var(--color-surface)" strokeWidth={1.5} />
                      <text y={labelBelow.get(n.slug) ? 19 : -10} textAnchor="middle" className={`${styles.nodeLabel} ${isSel ? styles.nodeSel : ''}`}>
                        {n.name.split(' ').slice(-1)[0]}
                      </text>
                    </g>
                  )
                })}
              </svg>
            </div>
          )}
        </div>

        <aside className={styles.side} aria-live="polite">
          {sel ? (
            <>
              <p className={styles.small}>{t('linksFor', { name: sel.name })}</p>
              <h2 className={styles.selName}>{sel.name}</h2>
              <p className={styles.small}>{[sel.dates, sel.movement].filter(Boolean).join(' · ')}</p>
              <div className={styles.actions}>
                <PillButton href={`/philosophers/${sel.slug}`} variant="ink" dot small>
                  {tt('openStudy')}
                </PillButton>
                <PillButton variant="outline" small onClick={() => setSelected(null)}>
                  {t('clear')}
                </PillButton>
              </div>
              <h3 className={styles.small} style={{ marginTop: 'var(--space-4)' }}>
                {t('evidence')}
              </h3>
              <ul className={styles.evidence}>
                {edges.map((e) => (
                  <li key={`${e.from}-${e.to}-${e.kind}`}>
                    <LinkSwatch kind={e.kind} />
                    <span>
                      <button type="button" className={styles.linkBtn} onClick={() => select(e.from === sel.slug ? e.to : e.from)}>
                        {name(e.from)} → {name(e.to)}
                      </button>{' '}
                      <span className={styles.small}>({tc(`kind_${e.kind}`)})</span>
                      <br />
                      <span className={styles.note}>{e.note}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className={styles.small}>{t('selectHint')}</p>
          )}
          <label className={styles.picker}>
            <span className={styles.small}>{t('nodes')}</span>
            <select value={selected ?? ''} onChange={(e) => setSelected(e.target.value || null)} className={styles.select}>
              <option value="">{t('clear')}</option>
              {[...nodes].sort((a, b) => a.name.localeCompare(b.name)).map((n) => (
                <option key={n.slug} value={n.slug}>
                  {n.name}
                </option>
              ))}
            </select>
          </label>
          <p className={styles.small}>
            <Link href={selected ? `/timeline?focus=${selected}` : '/timeline'}>← {tt('title')}</Link>
          </p>
        </aside>
      </div>
    </div>
  )
}
