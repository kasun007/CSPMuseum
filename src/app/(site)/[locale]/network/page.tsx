import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { NetworkView } from '@/components/network/NetworkView'
import { PageShell } from '@/components/csp/PageShell'
import { SectionHeading } from '@/components/csp/SectionHeading'
import { Tag } from '@/components/csp/Tag'
import { getStore } from '@/lib/content'
import { asLocale } from '@/lib/locale'
import { timelineData } from '@/lib/timeline-data'
import s from '@/styles/page.module.css'

export async function generateMetadata({ params }: PageProps<'/[locale]/network'>): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale, namespace: 'network' })
  return { title: t('title') }
}

export default async function NetworkPage({ params }: PageProps<'/[locale]/network'>) {
  const locale = asLocale((await params).locale)
  setRequestLocale(locale)
  const t = await getTranslations('network')
  const store = await getStore(locale)
  return (
    <PageShell className={s.page}>
      <div className={s.heroText}>
        <Tag>{t('tag')}</Tag>
        <SectionHeading as="h1" size="display" before={t('headingBefore')} hl={t('headingHl')} />
        <p className={s.lead}>{t('lead')}</p>
      </div>
      <div className={s.sectionTight}>
        <NetworkView data={timelineData(store)} />
      </div>
    </PageShell>
  )
}
