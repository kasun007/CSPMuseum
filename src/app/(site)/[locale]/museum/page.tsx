import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { Card } from '@/components/csp/Card'
import { PageShell } from '@/components/csp/PageShell'
import { PillButton } from '@/components/csp/PillButton'
import { SectionHeading } from '@/components/csp/SectionHeading'
import { Tag } from '@/components/csp/Tag'
import { getStore } from '@/lib/content'
import { asLocale } from '@/lib/locale'
import s from '@/styles/page.module.css'

export async function generateMetadata({ params }: PageProps<'/[locale]/museum'>): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale, namespace: 'museum' })
  return { title: t('title') }
}

export default async function MuseumIndex({ params }: PageProps<'/[locale]/museum'>) {
  const locale = asLocale((await params).locale)
  setRequestLocale(locale)
  const t = await getTranslations('museum')
  const tc = await getTranslations('common')
  const tl = await getTranslations('library')
  const tt = await getTranslations('theatre')
  const tw = await getTranslations('walkthrough')
  const store = await getStore(locale)
  const eidos = store.videos().filter((v) => v.channel === 'eidos' && v.youtubeId)
  const card = (h: ReturnType<typeof store.halls>[number]) => {
    const people = store.hallPhilosophers(h.slug)
    return (
      <li key={h.slug}>
        <Card label={h.wing === 'main' ? tc('hall', { n: h.number }) : t('wing')}>
          <h3 className={s.cardTitle}>{h.title}</h3>
          <p className={s.small}>{[h.rangeLabel, t('portraits', { count: people.length })].filter(Boolean).join(' · ')}</p>
          <p className={s.small} style={{ color: 'var(--color-text)' }}>
            {people.length ? people.map((p) => p.name).join(' · ') : t('toBeCurated')}
          </p>
          <div className={s.actions}>
            <PillButton href={`/museum/${h.slug}`} variant="ink" small dot>
              {t('enterHall')}
            </PillButton>
          </div>
        </Card>
      </li>
    )
  }
  return (
    <PageShell className={s.page}>
      <div className={s.heroText}>
        <Tag>{t('indexTag')}</Tag>
        <SectionHeading as="h1" size="display" before={t('indexBefore')} hl={t('indexHl')} />
        <p className={s.lead}>{t('indexLead')}</p>
        <div className={s.actions}>
          <PillButton href="/museum/hall-1" variant="ink" dot>
            {t('startHall1')}
          </PillButton>
          <PillButton href="/tours" variant="outline">
            {t('guidedTour')}
          </PillButton>
        </div>
      </div>
      <section className={s.section} aria-labelledby="main-halls">
        <SectionHeading id="main-halls" before={t('mainLoop')} />
        <ul className={`${s.listPlain} ${s.grid3}`}>{store.mainHalls().map(card)}</ul>
      </section>
      <section className={s.section} aria-labelledby="csp-library">
        <SectionHeading id="csp-library" before={tl('title')} />
        <Card label={tl('count', { count: store.publications().length })}>
          <h3 className={s.cardTitle}>{tl('headingBefore')} {tl('headingHl')}</h3>
          <p className={s.small} style={{ color: 'var(--color-text)' }}>
            {store.publications().map((p) => p.title).join(' · ')}
          </p>
          <div className={s.actions}>
            <PillButton href="/museum/library" variant="ink" small dot>
              {tl('enter')}
            </PillButton>
          </div>
        </Card>
      </section>
      <section className={s.section} aria-labelledby="walkthrough">
        <SectionHeading id="walkthrough" before={tw('title')} />
        <Card label={tw('tag')}>
          <p className={s.small} style={{ color: 'var(--color-text)' }}>
            {tw('lead')}
          </p>
          <div className={s.actions}>
            <PillButton href="/museum/walkthrough" variant="ink" small dot>
              {tw('enter')}
            </PillButton>
          </div>
        </Card>
      </section>
      <section className={s.section} aria-labelledby="video-theatre">
        <SectionHeading id="video-theatre" before={tt('title')} />
        <Card label={tt('count', { count: eidos.length })}>
          <h3 className={s.cardTitle}>{tt('channel')}</h3>
          <p className={s.small} style={{ color: 'var(--color-text)' }}>
            {tt('programmeHint')}
          </p>
          <div className={s.actions}>
            <PillButton href="/museum/theatre" variant="ink" small dot>
              {tt('enter')}
            </PillButton>
          </div>
        </Card>
      </section>
      <section className={s.section} aria-labelledby="world-wing">
        <SectionHeading id="world-wing" before={t('wing')} />
        <ul className={`${s.listPlain} ${s.grid2}`}>{store.halls().filter((h) => h.wing === 'world').map(card)}</ul>
      </section>
    </PageShell>
  )
}
