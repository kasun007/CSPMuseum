import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { Card } from '@/components/csp/Card'
import { PageShell } from '@/components/csp/PageShell'
import { SectionHeading } from '@/components/csp/SectionHeading'
import { Tag } from '@/components/csp/Tag'
import { GlossaryList } from '@/components/syllabus/GlossaryList'
import { Link } from '@/i18n/navigation'
import { getStore } from '@/lib/content'
import { asLocale } from '@/lib/locale'
import s from '@/styles/page.module.css'

export async function generateMetadata({ params }: PageProps<'/[locale]/glossary'>): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale, namespace: 'glossary' })
  return { title: t('title') }
}

export default async function GlossaryPage({ params }: PageProps<'/[locale]/glossary'>) {
  const locale = asLocale((await params).locale)
  setRequestLocale(locale)
  const t = await getTranslations('glossary')
  const store = await getStore(locale)
  const concepts = [...store.concepts()].sort((a, b) => a.name.localeCompare(b.name))
  return (
    <PageShell className={s.page}>
      <div className={s.heroText}>
        <Tag>{t('tag')}</Tag>
        <SectionHeading as="h1" size="display" before={t('headingBefore')} hl={t('headingHl')} />
      </div>
      <div className={s.sectionTight}>
        <GlossaryList terms={store.glossary()} />
      </div>
      <section className={s.section} aria-labelledby="concepts">
        <SectionHeading id="concepts" before={t('concepts')} />
        <ul className={`${s.listPlain} ${s.gridAuto}`}>
          {concepts.map((c) => (
            <li key={c.slug} id={`concept-${c.slug}`}>
              <Card>
                <h3 className={s.cardTitle}>{c.name}</h3>
                <p className={s.small} style={{ color: 'var(--color-text)' }}>
                  {c.definition}
                </p>
                {c.philosophers.length ? (
                  <p className={s.small} style={{ marginTop: 'var(--space-3)' }}>
                    {t('usedBy')}:{' '}
                    {c.philosophers.map((slug, i) => (
                      <span key={slug}>
                        {i ? ', ' : ''}
                        <Link href={`/philosophers/${slug}`}>{store.philosopher(slug)?.name ?? slug}</Link>
                      </span>
                    ))}
                  </p>
                ) : null}
              </Card>
            </li>
          ))}
        </ul>
      </section>
    </PageShell>
  )
}
