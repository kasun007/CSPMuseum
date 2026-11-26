import type { Metadata } from 'next'
import { setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { SiteHeader } from '@/components/csp/SiteHeader'
import { SearchSlot } from '@/components/csp/SearchSlot'
import { MuseumHall } from '@/components/museum/MuseumHall'
import { FooterColophon } from '@/components/csp/FooterColophon'
import { routing } from '@/i18n/routing'
import { getStore } from '@/lib/content'
import { asLocale } from '@/lib/locale'
import { hallViewData } from '@/lib/museum-data'

export async function generateStaticParams() {
  const store = await getStore(routing.defaultLocale)
  return store.halls().map((h) => ({ hall: h.slug }))
}

export async function generateMetadata({ params }: PageProps<'/[locale]/museum/[hall]'>): Promise<Metadata> {
  const { locale, hall } = await params
  const h = (await getStore(asLocale(locale))).hall(hall)
  return { title: h?.title ?? 'Museum' }
}

export default async function HallPage({ params }: PageProps<'/[locale]/museum/[hall]'>) {
  const { locale: l, hall: slug } = await params
  const locale = asLocale(l)
  setRequestLocale(locale)
  const data = hallViewData(await getStore(locale), slug)
  if (!data) notFound()
  return (
    <>
      <main id="main" tabIndex={-1}>
        <MuseumHall hall={data} header={<SiteHeader variant="overlay" search={<SearchSlot />} />} />
      </main>
      <FooterColophon />
    </>
  )
}
