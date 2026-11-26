import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { FooterColophon } from '@/components/csp/FooterColophon'
import { SearchSlot } from '@/components/csp/SearchSlot'
import { SiteHeader } from '@/components/csp/SiteHeader'
import { LibraryView } from '@/components/museum/LibraryView'
import { getStore } from '@/lib/content'
import { asLocale } from '@/lib/locale'

export async function generateMetadata({ params }: PageProps<'/[locale]/museum/library'>): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale, namespace: 'library' })
  return { title: t('title') }
}

export default async function LibraryPage({ params }: PageProps<'/[locale]/museum/library'>) {
  const locale = asLocale((await params).locale)
  setRequestLocale(locale)
  const store = await getStore(locale)
  const books = store.publications().map((p) => ({
    slug: p.slug,
    title: p.title,
    authors: p.authors,
    price: p.price,
    launchDate: p.launchDate,
    url: p.url,
    cover: p.cover ? { url: p.cover.url, alt: p.cover.alt, credit: p.cover.credit, licence: p.cover.licence } : null,
  }))
  return (
    <>
      <main id="main" tabIndex={-1}>
        <LibraryView books={books} header={<SiteHeader variant="overlay" search={<SearchSlot />} />} />
      </main>
      <FooterColophon />
    </>
  )
}
