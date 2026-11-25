import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { PageShell } from '@/components/csp/PageShell'
import { SectionHeading } from '@/components/csp/SectionHeading'
import { Tag } from '@/components/csp/Tag'
import { PhilosopherGallery } from '@/components/syllabus/PhilosopherGallery'
import { getStore } from '@/lib/content'
import { asLocale } from '@/lib/locale'
import s from '@/styles/page.module.css'

export async function generateMetadata({ params }: PageProps<'/[locale]/philosophers'>): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale, namespace: 'philosophers' })
  return { title: t('title') }
}

export default async function PhilosophersPage({ params }: PageProps<'/[locale]/philosophers'>) {
  const locale = asLocale((await params).locale)
  setRequestLocale(locale)
  const t = await getTranslations('philosophers')
  const store = await getStore(locale)
  const items = store.philosophers().map((p) => ({
    slug: p.slug,
    name: p.name,
    dates: p.datesLabel,
    period: p.period ?? '',
    periodTitle: store.period(p.period ?? '')?.title ?? '',
    schools: p.schools,
    difficulty: p.difficulty,
    portrait: p.portrait ? { url: p.portrait.url, alt: p.portrait.alt } : null,
  }))
  const used = new Set(store.philosophers().flatMap((p) => p.schools))
  return (
    <PageShell className={s.page}>
      <div className={s.heroText}>
        <Tag>{t('tag')}</Tag>
        <SectionHeading as="h1" size="display" before={t('headingBefore')} hl={t('headingHl')} />
        <p className={s.lead}>{t('lead')}</p>
      </div>
      <div className={s.sectionTight}>
        <PhilosopherGallery
          items={items}
          periods={store.periods().map((p) => ({ value: p.slug, label: p.title }))}
          movements={store
            .movements()
            .filter((m) => used.has(m.slug))
            .map((m) => ({ value: m.slug, label: m.name }))}
        />
      </div>
    </PageShell>
  )
}
