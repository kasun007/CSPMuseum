'use client'

import { useTranslations } from 'next-intl'
import { usePathname } from 'next/navigation'
import { useId, useState } from 'react'
import { Link } from '@/i18n/navigation'
import { stripLocale } from '@/lib/locale-path'
import styles from './header.module.css'

export const COURSES_URL = 'https://csp.lk/en/courses/index.html'

const ITEMS = [
  { key: 'museum', href: '/museum', match: ['/museum', '/tours'] },
  { key: 'syllabus', href: '/syllabus', match: ['/syllabus', '/philosophers', '/glossary', '/reading', '/progress'] },
  { key: 'timeline', href: '/timeline', match: ['/timeline', '/network'] },
  { key: 'texts', href: '/texts', match: ['/texts'] },
  { key: 'sriLanka', href: '/sri-lanka', match: ['/sri-lanka'] },
] as const

export function HeaderNav() {
  const t = useTranslations('nav')
  const path = stripLocale(usePathname())
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <div className={styles.navWrap}>
      <button
        type="button"
        className={`${styles.iconPill} ${styles.menuButton}`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? t('closeMenu') : t('menu')}
      </button>
      <nav id={id} aria-label={t('label')} className={`${styles.nav} ${open ? styles.navOpen : ''}`}>
        <ul>
          {ITEMS.map((item) => {
            const active = item.match.some((m) => path === m || path.startsWith(`${m}/`))
            return (
              <li key={item.key}>
                <Link
                  href={item.href}
                  className={`${styles.navLink} ${active ? styles.navActive : ''}`}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setOpen(false)}
                >
                  {t(item.key)}
                </Link>
              </li>
            )
          })}
          <li>
            <a className={styles.navLink} href={COURSES_URL} target="_blank" rel="noopener noreferrer">
              {t('courses')}
              <span className="sr-only"> ({t('external')})</span>
            </a>
          </li>
        </ul>
      </nav>
    </div>
  )
}
