'use client'

import { Link } from '@/i18n/navigation'
import type { MapHall } from './types'
import styles from './museum.module.css'

/**
 * The museum map from the walkthrough design: the seven main halls as cells (the current one
 * edged in gold and filling as the visitor walks through it) and the world wing below, dashed
 * until it is curated. Every cell is a link, so the map doubles as keyboard navigation.
 */
export function Minimap({ halls, current, progress, label, libraryLabel, theatreLabel }: { halls: MapHall[]; current: string; progress: number; label: string; libraryLabel: string; theatreLabel: string }) {
  const main = halls.filter((h) => h.wing === 'main')
  const world = halls.filter((h) => h.wing === 'world')
  return (
    <nav className={styles.map} aria-label={label}>
      <p className={styles.mapLabel}>{label}</p>
      <ul className={styles.mapCells}>
        {main.map((h) => {
          const on = h.slug === current
          return (
            <li key={h.slug}>
              <Link href={`/museum/${h.slug}`} className={`${styles.mapCell} ${on ? styles.mapOn : ''}`} aria-current={on ? 'page' : undefined} aria-label={h.title}>
                <span className={styles.mapFill} style={{ height: on ? `${Math.round(progress * 100)}%` : 0 }} aria-hidden="true" />
                <span className={styles.mapNum} aria-hidden="true">
                  {h.number}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
      <ul className={styles.mapWing}>
        {world.map((h) => (
          <li key={h.slug}>
            <Link href={`/museum/${h.slug}`} className={styles.mapWingCell} aria-label={h.title}>
              <span aria-hidden="true">{h.title.split(' ')[0]}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/museum/library" className={styles.mapLibrary}>
        {libraryLabel}
      </Link>
      <Link href="/museum/theatre" className={styles.mapLibrary}>
        {theatreLabel}
      </Link>
    </nav>
  )
}
