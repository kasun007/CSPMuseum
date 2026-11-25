import { setRequestLocale } from 'next-intl/server'
import { useTranslations } from 'next-intl'
import { use } from 'react'
import { SiteHeader } from '@/components/csp/SiteHeader'
import { SectionHeading } from '@/components/csp/SectionHeading'

export default function Home({ params }: PageProps<'/[locale]'>) {
  const { locale } = use(params)
  setRequestLocale(locale)
  const t = useTranslations('home')
  return (
    <>
      <SiteHeader />
      <main id="main" className="container" style={{ padding: 'var(--space-24) var(--layout-gutter)' }}>
        <SectionHeading as="h1" size="display" before={t('headingBefore')} hl={t('headingHl')} />
      </main>
    </>
  )
}
