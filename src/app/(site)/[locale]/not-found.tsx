import { useTranslations } from 'next-intl'
import { FooterColophon } from '@/components/csp/FooterColophon'
import { PillButton } from '@/components/csp/PillButton'
import { SectionHeading } from '@/components/csp/SectionHeading'
import { SiteHeader } from '@/components/csp/SiteHeader'

export default function NotFound() {
  const t = useTranslations('notFound')
  return (
    <>
      <SiteHeader />
      <main id="main" className="container" style={{ padding: 'var(--space-24) var(--layout-gutter)' }}>
        <SectionHeading as="h1" size="display">
          {t('title')}
        </SectionHeading>
        <p style={{ font: 'var(--type-lead)', margin: 'var(--space-6) 0' }}>{t('text')}</p>
        <PillButton href="/" variant="ink" dot>
          {t('home')}
        </PillButton>
      </main>
      <FooterColophon />
    </>
  )
}
