import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { HeaderNav } from './HeaderNav'
import { LanguageSwitch } from './LanguageSwitch'
import { MotionToggle } from './MotionToggle'
import styles from './header.module.css'

export const SCHOOL_NAME_SI = 'කොළඹ දර්ශන ගුරුකුලය'

export function NameStack({ size = 44 }: { size?: number }) {
  const t = useTranslations('brand')
  return (
    <span className={styles.brand}>
      <Image src="/brand/logo-owl.jpg" alt="" width={size} height={size} className={styles.logo} priority={size === 44} />
      <span className={styles.nameStack}>
        <span className={styles.nameEn}>{t('name')}</span>
        <span className={styles.nameSi} lang="si">
          {SCHOOL_NAME_SI}
        </span>
      </span>
    </span>
  )
}

/**
 * The CSP header. `variant="overlay"` sits transparently over the 3D museum views.
 * `search` is a slot for the site search box.
 */
export function SiteHeader({ variant = 'paper', search }: { variant?: 'paper' | 'overlay'; search?: React.ReactNode }) {
  const t = useTranslations('brand')
  return (
    <header className={`${styles.header} ${variant === 'overlay' ? `${styles.overlay} on-ink` : ''}`}>
      <div className={styles.inner}>
        <Link href="/" className={styles.home} aria-label={t('home')}>
          <NameStack />
        </Link>
        <HeaderNav />
        <div className={styles.tools}>
          {search}
          <MotionToggle />
          <LanguageSwitch />
        </div>
      </div>
    </header>
  )
}
