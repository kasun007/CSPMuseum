'use client'

import { Link } from '@/i18n/navigation'
import type { Pose } from '@/three/controls/FirstPerson'
import { HALL } from '@/three/scenes/hallLayout'
import styles from './museum.module.css'

export type MapHall = { slug: string; number: number; title: string; wing: 'main' | 'world' }

/**
 * The museum map from the design reference: the seven main halls in a row, the world
 * philosophy wing below, the current hall in gold with a dot for the visitor.
 * Every hall is a link, so the map doubles as keyboard navigation between halls.
 */
export function Minimap({ id, halls, current, pose, label, youLabel }: { id: string; halls: MapHall[]; current: string; pose: Pose; label: string; youLabel: string }) {
  const main = halls.filter((h) => h.wing === 'main')
  const world = halls.filter((h) => h.wing === 'world')
  // position inside the current hall, as fractions (0 = entrance, 1 = far door)
  const fx = Math.min(1, Math.max(0, (pose.x + HALL.WIDTH / 2) / HALL.WIDTH))
  const fz = Math.min(1, Math.max(0, -pose.z / HALL.LENGTH))
  const dot = (
    <span className={styles.mapDot} style={{ left: `${fx * 100}%`, bottom: `${fz * 100}%` }} role="img" aria-label={youLabel} />
  )
  return (
    <nav id={id} className={styles.map} aria-label={label}>
      <p className={styles.mapLabel}>{label}</p>
      <ul className={styles.mapMain}>
        {main.map((h) => (
          <li key={h.slug}>
            <Link href={`/museum/${h.slug}`} className={`${styles.mapHall} ${h.slug === current ? styles.mapCurrent : ''}`} aria-current={h.slug === current ? 'page' : undefined} aria-label={h.title}>
              <span aria-hidden="true">{h.number}</span>
              {h.slug === current ? dot : null}
            </Link>
          </li>
        ))}
      </ul>
      <ul className={styles.mapWorld}>
        {world.map((h) => (
          <li key={h.slug}>
            <Link href={`/museum/${h.slug}`} className={`${styles.mapHall} ${h.slug === current ? styles.mapCurrent : ''}`} aria-current={h.slug === current ? 'page' : undefined} aria-label={h.title}>
              <span aria-hidden="true">{h.title.split(' ')[0]}</span>
              {h.slug === current ? dot : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
