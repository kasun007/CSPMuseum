import { getTranslations, setRequestLocale } from 'next-intl/server'
import { Card } from '@/components/csp/Card'
import { FooterColophon } from '@/components/csp/FooterColophon'
import { PillButton } from '@/components/csp/PillButton'
import { SearchSlot } from '@/components/csp/SearchSlot'
import { SectionHeading } from '@/components/csp/SectionHeading'
import { SiteHeader } from '@/components/csp/SiteHeader'
import { EntranceView } from '@/components/museum/EntranceView'
import { getStore } from '@/lib/content'
import { asLocale } from '@/lib/locale'
import s from '@/styles/page.module.css'

export default async function Home({ params }: PageProps<'/[locale]'>) {
  const locale = asLocale((await params).locale)
  setRequestLocale(locale)
  const t = await getTranslations('home')
  const tn = await getTranslations('nav')
  const tm = await getTranslations('museum')
  const tc = await getTranslations('common')
  const store = await getStore(locale)
  const links = [
    { href: '/museum/walkthrough', label: tm('walkthrough') },
    { href: '/syllabus', label: tn('syllabus') },
    { href: '/timeline', label: tn('timeline') },
    { href: '/texts', label: tn('texts') },
    { href: '/sri-lanka', label: tn('sriLanka') },
  ]
  return (
    <>
      <main id="main" tabIndex={-1}>
        <EntranceView header={<SiteHeader variant="overlay" search={<SearchSlot />} />} />
        <div className={`container ${s.page}`}>
          <section className={s.section} aria-labelledby="go-straight">
            <SectionHeading id="go-straight" before={t('explore')} />
            <div className={s.actions}>
              {links.map((l) => (
                <PillButton key={l.href} href={l.href} variant="outline">
                  {l.label}
                </PillButton>
              ))}
            </div>
          </section>
          <section className={s.section} aria-labelledby="the-halls">
            <SectionHeading id="the-halls" before={t('halls')} />
            <ul className={`${s.listPlain} ${s.gridAuto}`}>
              {store.halls().map((h) => (
                <li key={h.slug}>
                  <Card label={h.wing === 'main' ? tc('hall', { n: h.number }) : h.rangeLabel || tc('hall', { n: h.number })}>
                    <h3 className={s.cardTitle}>{h.title}</h3>
                    {h.rangeLabel ? <p className={s.small}>{h.rangeLabel}</p> : null}
                    <PillButton href={`/museum/${h.slug}`} variant="outline" small>
                      {tc('hall', { n: h.number })}
                    </PillButton>
                  </Card>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
      <FooterColophon />
    </>
  )
}
