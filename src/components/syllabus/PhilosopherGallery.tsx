'use client'

import { useTranslations } from 'next-intl'
import Image from 'next/image'
import { useMemo, useState } from 'react'
import { Link } from '@/i18n/navigation'
import { CompletedMark } from './CompleteToggle'
import styles from './gallery.module.css'

export type GalleryItem = {
  slug: string
  name: string
  dates: string
  period: string
  periodTitle: string
  schools: string[]
  difficulty: number | null
  portrait: { url: string; alt: string } | null
}

type Option = { value: string; label: string }

export function PhilosopherGallery({ items, periods, movements }: { items: GalleryItem[]; periods: Option[]; movements: Option[] }) {
  const t = useTranslations('philosophers')
  const tc = useTranslations('common')
  const [period, setPeriod] = useState('')
  const [movement, setMovement] = useState('')
  const [difficulty, setDifficulty] = useState('')
  const shown = useMemo(
    () =>
      items.filter(
        (p) =>
          (!period || p.period === period) &&
          (!movement || p.schools.includes(movement)) &&
          (!difficulty || String(p.difficulty) === difficulty),
      ),
    [items, period, movement, difficulty],
  )
  const select = (label: string, value: string, set: (v: string) => void, options: Option[]) => (
    <label className={styles.filter}>
      <span className={styles.filterLabel}>{label}</span>
      <select className={styles.select} value={value} onChange={(e) => set(e.target.value)}>
        <option value="">{tc('all')}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
  return (
    <div className={styles.wrap}>
      <div className={styles.filters} role="group" aria-label={t('title')}>
        {select(t('filterPeriod'), period, setPeriod, periods)}
        {select(t('filterMovement'), movement, setMovement, movements)}
        {select(t('filterDifficulty'), difficulty, setDifficulty, [1, 2, 3].map((n) => ({ value: String(n), label: tc(`difficulty${n}`) })))}
        {period || movement || difficulty ? (
          <button type="button" className={styles.reset} onClick={() => (setPeriod(''), setMovement(''), setDifficulty(''))}>
            {t('reset')}
          </button>
        ) : null}
      </div>
      <p className={styles.count} aria-live="polite">
        {t('count', { count: shown.length })}
      </p>
      <ul className={styles.grid}>
        {shown.map((p) => (
          <li key={p.slug}>
            <Link href={`/philosophers/${p.slug}`} className={styles.card}>
              <span className={styles.portrait}>
                <Image
                  src={p.portrait?.url ?? '/brand/stand-in-bust.svg'}
                  alt=""
                  fill
                  sizes="200px"
                  className={p.portrait ? 'photo' : undefined}
                  unoptimized={!p.portrait}
                />
              </span>
              <span className={styles.name}>
                {p.name}
                <CompletedMark itemKey={`philosopher:${p.slug}`} />
              </span>
              <span className={styles.meta}>{p.dates || tc('toBeAdded')}</span>
              <span className={styles.meta}>
                {p.periodTitle}
                {p.difficulty ? ` · ${tc(`difficulty${p.difficulty}`)}` : ''}
              </span>
              {!p.portrait ? <span className={styles.standIn}>{tc('standIn')}</span> : null}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
