'use client'

import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { AXIS_TICKS, timeToUnit, yearLabel } from '@/lib/timescale'
import type { TimelineData } from './types'
import styles from './timeline.module.css'

const W = 1160
const LEFT = 170
const ROW = 20
const TOP = 40
const NOW = 2026

/** 2D lifespans on one piecewise time axis, with period bands. */
export function LifespanChart({ data, selected, onSelect }: { data: TimelineData; selected: string | null; onSelect?: (slug: string) => void }) {
  const t = useTranslations('timeline')
  const tc = useTranslations('common')
  const x = (y: number) => LEFT + timeToUnit(y) * (W - LEFT - 20)
  const dated = data.nodes.filter((n) => n.born !== null).sort((a, b) => (a.born ?? 0) - (b.born ?? 0))
  const undated = data.nodes.filter((n) => n.born === null)
  const H = TOP + dated.length * ROW + 30
  return (
    <figure className={styles.chartFig}>
      <div className={styles.chartScroll}>
        <svg viewBox={`0 0 ${W} ${H}`} className={styles.chart} role="group" aria-label={t('chartLabel')}>
          {data.periods.map((p, i) => (
            <g key={p.slug}>
              <rect
                x={x(p.start)}
                y={TOP - 14}
                width={Math.max(2, x(Math.min(p.end, NOW)) - x(p.start))}
                height={H - TOP}
                fill={i % 2 ? 'var(--color-tint)' : 'var(--color-surface)'}
                opacity={0.85}
              />
              <text x={x(p.start) + 4} y={TOP - 22} className={styles.bandLabel}>
                {p.title}
              </text>
            </g>
          ))}
          {AXIS_TICKS.map((y) => (
            <g key={y}>
              <line x1={x(y)} x2={x(y)} y1={TOP - 14} y2={H - 20} stroke="var(--color-line)" />
              <text x={x(y)} y={H - 6} textAnchor="middle" className={styles.tick}>
                {yearLabel(y)}
              </text>
            </g>
          ))}
          {dated.map((n, i) => {
            const y = TOP + i * ROW
            const end = n.died ?? NOW
            const isSel = selected === n.slug
            return (
              <Link
                key={n.slug}
                href={`/philosophers/${n.slug}`}
                className={styles.bar}
                aria-label={`${n.name}, ${n.dates}${n.died === null ? ` (${t('living')})` : ''}`}
                onClick={(e) => {
                  if (onSelect) {
                    e.preventDefault()
                    onSelect(n.slug)
                  }
                }}
              >
                <text x={LEFT - 10} y={y + 4} textAnchor="end" className={`${styles.rowLabel} ${isSel ? styles.rowSel : ''}`}>
                  {n.name}
                </text>
                <rect
                  x={x(n.born!)}
                  y={y - 5}
                  width={Math.max(4, x(end) - x(n.born!))}
                  height={10}
                  rx={5}
                  fill={isSel ? 'var(--color-accent)' : 'var(--color-ink)'}
                  opacity={n.died === null ? 0.7 : 1}
                />
              </Link>
            )
          })}
        </svg>
      </div>
      {undated.length ? (
        <figcaption className={styles.undated}>
          {tc('toBeAdded')}: {undated.map((n) => n.name).join(', ')}
        </figcaption>
      ) : null}
    </figure>
  )
}
