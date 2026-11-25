import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { PageShell } from '@/components/csp/PageShell'
import { SectionHeading } from '@/components/csp/SectionHeading'
import { Tag } from '@/components/csp/Tag'
import { TimelineView } from '@/components/timeline/TimelineView'
import { getStore } from '@/lib/content'
import { asLocale } from '@/lib/locale'
import { timelineData } from '@/lib/timeline-data'
import s from '@/styles/page.module.css'

export async function generateMetadata({ params }: PageProps<'/[locale]/timeline'>): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale, namespace: 'timeline' })
  return { title: t('title') }
}

export default async function TimelinePage({ params }: PageProps<'/[locale]/timeline'>) {
  const locale = asLocale((await params).locale)
  setRequestLocale(locale)
  const t = await getTranslations('timeline')
  const store = await getStore(locale)
  return (
    <PageShell className={s.page}>
      <div className={s.heroText}>
        <Tag>{t('tag')}</Tag>
        <SectionHeading as="h1" size="display" before={t('headingBefore')} hl={t('headingHl')} />
        <p className={s.lead}>{t('lead')}</p>
      </div>
      <div className={s.sectionTight}>
        <TimelineView data={timelineData(store)} />
      </div>
    </PageShell>
  )
}
