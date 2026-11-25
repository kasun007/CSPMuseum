import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { Card } from '@/components/csp/Card'
import { PageShell } from '@/components/csp/PageShell'
import { SectionHeading } from '@/components/csp/SectionHeading'
import { Tag } from '@/components/csp/Tag'
import { Link } from '@/i18n/navigation'
import { getStore } from '@/lib/content'
import { asLocale } from '@/lib/locale'
import s from '@/styles/page.module.css'

export async function generateMetadata({ params }: PageProps<'/[locale]/reading'>): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale, namespace: 'reading' })
  return { title: t('title') }
}

export default async function ReadingPage({ params }: PageProps<'/[locale]/reading'>) {
  const locale = asLocale((await params).locale)
  setRequestLocale(locale)
  const t = await getTranslations('reading')
  const tc = await getTranslations('common')
  const store = await getStore(locale)
  return (
    <PageShell className={s.page}>
      <div className={s.heroText}>
        <Tag>{t('tag')}</Tag>
        <SectionHeading as="h1" size="display" before={t('headingBefore')} hl={t('headingHl')} />
        <p className={s.lead}>{t('lead')}</p>
      </div>
      {store.periods().map((p) => {
        const people = store.philosophersInPeriod(p.slug).filter((x) => x.reading.length)
        return (
          <section key={p.slug} className={s.section} aria-labelledby={`r-${p.slug}`}>
            <SectionHeading id={`r-${p.slug}`}>
              <Link href={`/syllabus/${p.slug}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                {tc('module', { n: p.order })} · {p.title}
              </Link>
            </SectionHeading>
            <Card label={t('byModule')}>
              <ul className={s.list}>
                {p.reading.map((r) => (
                  <li key={r.title}>
                    <em>{r.title}</em>
                    {r.author ? ` — ${r.author}` : ''}
                    {r.note ? <span className={s.small}> · {r.note}</span> : null}
                  </li>
                ))}
              </ul>
            </Card>
            <div className={s.gridAuto}>
              {people.map((x) => (
                <Card key={x.slug} label={t('byPhilosopher')}>
                  <h3 className={s.cardTitle} style={{ fontSize: '1.125rem' }}>
                    <Link href={`/philosophers/${x.slug}`} style={{ color: 'inherit' }}>
                      {x.name}
                    </Link>
                  </h3>
                  <ul className={s.list}>
                    {x.reading.map((r) => (
                      <li key={r.title}>
                        <em>{r.title}</em>
                        {r.author ? ` — ${r.author}` : ''}
                      </li>
                    ))}
                  </ul>
                </Card>
              ))}
            </div>
          </section>
        )
      })}
    </PageShell>
  )
}
