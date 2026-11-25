'use client'

import { useLocale, useTranslations } from 'next-intl'
import { usePathname, useRouter } from 'next/navigation'
import { switchLocalePath } from '@/lib/locale-path'
import type { Locale } from '@/i18n/routing'
import styles from './header.module.css'

const LABELS: { locale: Locale; label: string; lang: string }[] = [
  { locale: 'en', label: 'English', lang: 'en' },
  { locale: 'si', label: 'සිංහල', lang: 'si' },
]

/** Keeps the visitor's place: same path, query (museum position) and hash. */
export function LanguageSwitch() {
  const locale = useLocale()
  const pathname = usePathname()
  const router = useRouter()
  const t = useTranslations('header')
  return (
    <nav aria-label={t('language')} className={styles.lang}>
      {LABELS.map((l) => {
        const href = switchLocalePath(pathname, l.locale)
        const active = l.locale === locale
        return (
          <a
            key={l.locale}
            href={href}
            lang={l.lang}
            hrefLang={l.lang}
            aria-current={active ? 'true' : undefined}
            className={`${styles.langItem} ${active ? styles.langActive : ''}`}
            onClick={(e) => {
              if (active) {
                e.preventDefault()
                return
              }
              e.preventDefault()
              const { pathname: p, search, hash } = window.location
              router.push(switchLocalePath(p + search + hash, l.locale))
            }}
          >
            {l.label}
          </a>
        )
      })}
    </nav>
  )
}
