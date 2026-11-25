import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { Card } from '@/components/csp/Card'
import { PageShell } from '@/components/csp/PageShell'
import { PillButton } from '@/components/csp/PillButton'
import { SectionHeading } from '@/components/csp/SectionHeading'
import { Tag } from '@/components/csp/Tag'
import { ProgressBar } from '@/components/syllabus/ProgressBar'
import { Link } from '@/i18n/navigation'
import { getStore } from '@/lib/content'
import { asLocale } from '@/lib/locale'
import { itemKey } from '@/lib/progress-keys'
import s from '@/styles/page.module.css'

export async function generateMetadata({ params }: PageProps<'/[locale]/syllabus'>): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale, namespace: 'syllabus' })
  return { title: t('title') }
}

export default async function SyllabusPage({ params }: PageProps<'/[locale]/syllabus'>) {
  const locale = asLocale((await params).locale)
  setRequestLocale(locale)
  const t = await getTranslations('syllabus')
  const tc = await getTranslations('common')
  const store = await getStore(locale)
  return (
    <PageShell className={s.page}>
      <div className={s.heroText}>
        <Tag>{t('tag')}</Tag>
        <SectionHeading as="h1" size="display" before={t('headingBefore')} hl={t('headingHl')} />
        <p className={s.lead}>{t('lead')}</p>
      </div>
      <section className={s.section} aria-labelledby="order">
        <h2 id="order" className="sr-only">
          {t('studyOrder')}
        </h2>
        <ol className={`${s.listPlain} ${s.gridAuto}`}>
          {store.periods().map((p) => {
            const people = store.philosophersInPeriod(p.slug).filter((x) => x.profiled)
            const keys = [itemKey('module', p.slug), ...people.map((x) => itemKey('philosopher', x.slug))]
            return (
              <li key={p.slug}>
                <Card label={`${tc('module', { n: p.order })} · ${p.rangeLabel}`}>
                  <h3 className={s.cardTitle}>
                    <Link href={`/syllabus/${p.slug}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                      {p.title}
                    </Link>
                  </h3>
                  <p className={s.small} style={{ marginBottom: 'var(--space-4)' }}>
                    {people.map((x) => x.name).join(' · ')}
                  </p>
                  <ProgressBar keys={keys} />
                  <div style={{ marginTop: 'var(--space-4)' }}>
                    <PillButton href={`/syllabus/${p.slug}`} variant={p.order === 1 ? 'ink' : 'outline'} dot={p.order === 1} small>
                      {t('open')}
                    </PillButton>
                  </div>
                </Card>
              </li>
            )
          })}
        </ol>
      </section>
    </PageShell>
  )
}
