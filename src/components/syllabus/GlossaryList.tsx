'use client'

import { useTranslations } from 'next-intl'
import { useMemo, useState } from 'react'
import styles from './gallery.module.css'
import s from '@/styles/page.module.css'

type Term = { slug: string; term: string; definition: string }

export function GlossaryList({ terms }: { terms: Term[] }) {
  const t = useTranslations('glossary')
  const [q, setQ] = useState('')
  const shown = useMemo(() => {
    const n = q.trim().toLowerCase()
    return n ? terms.filter((x) => `${x.term} ${x.definition}`.toLowerCase().includes(n)) : terms
  }, [q, terms])
  const letters = [...new Set(terms.map((x) => x.term[0].toUpperCase()))]
  const groups = letters
    .map((L) => ({ L, items: shown.filter((x) => x.term[0].toUpperCase() === L) }))
    .filter((g) => g.items.length)
  return (
    <div className={styles.wrap}>
      <label className={styles.filter} style={{ maxWidth: 420 }}>
        <span className={styles.filterLabel}>{t('filter')}</span>
        <input className={styles.select} style={{ background: 'var(--color-surface)', padding: '0 18px' }} type="search" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      <nav aria-label={t('letters')}>
        <ul className={s.sectionNav} style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {letters.map((L) => (
            <li key={L}>
              <a href={`#letter-${L}`}>{L}</a>
            </li>
          ))}
        </ul>
      </nav>
      {groups.length === 0 ? <p className={s.small}>{t('none')}</p> : null}
      {groups.map((g) => (
        <section key={g.L} id={`letter-${g.L}`} aria-labelledby={`h-${g.L}`} style={{ scrollMarginTop: 100 }}>
          <h2 id={`h-${g.L}`} className={s.h3} style={{ color: 'var(--color-accent-deep)', marginBottom: 'var(--space-3)' }}>
            {g.L}
          </h2>
          <dl style={{ margin: 0, display: 'grid', gap: 'var(--space-4)' }}>
            {g.items.map((x) => (
              <div key={x.slug} id={x.slug} style={{ scrollMarginTop: 100, borderTop: '1px solid var(--color-line)', paddingTop: 'var(--space-3)' }}>
                <dt style={{ font: 'var(--type-label)', color: 'var(--color-ink)' }}>{x.term}</dt>
                <dd style={{ margin: 'var(--space-1) 0 0', maxWidth: '44rem' }}>{x.definition}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  )
}
