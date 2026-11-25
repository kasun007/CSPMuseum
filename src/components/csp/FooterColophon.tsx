import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { NameStack } from './SiteHeader'
import styles from './csp.module.css'

export const CSP_LINKS = {
  courses: 'https://csp.lk/en/courses/index.html',
  books: 'https://csp.lk/en/books/index.html',
  highlights: 'https://csp.lk/en/highlights/index.html',
  blog: 'https://csp.lk/en/blog/index.html',
  eidos: 'https://www.youtube.com/@EidosbyCSP',
  home: 'https://csp.lk/',
} as const

export function FooterColophon() {
  const t = useTranslations('footer')
  const ext = (['courses', 'books', 'highlights', 'blog', 'eidos'] as const).map((k) => ({ k, href: CSP_LINKS[k] }))
  const internal = [
    ['philosophers', '/philosophers'],
    ['glossary', '/glossary'],
    ['reading', '/reading'],
    ['videos', '/videos'],
    ['network', '/network'],
    ['progress', '/progress'],
    ['about', '/about'],
  ] as const
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.footerInner}`}>
        <div className={styles.footerBrand}>
          <NameStack size={64} />
          <p className={styles.footerLine}>{t('line')}</p>
        </div>
        <nav aria-label={t('label')}>
          <ul className={styles.footerLinks}>
            {ext.map(({ k, href }) => (
              <li key={k}>
                <a href={href} target="_blank" rel="noopener noreferrer">
                  {t(k)}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label={t('explore')}>
          <ul className={styles.footerLinks}>
            {internal.map(([k, href]) => (
              <li key={k}>
                <Link href={href}>{t(k)}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  )
}
