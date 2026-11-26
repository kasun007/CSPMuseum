import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { FooterColophon } from '@/components/csp/FooterColophon'
import { SearchSlot } from '@/components/csp/SearchSlot'
import { SiteHeader } from '@/components/csp/SiteHeader'
import { TheatreView } from '@/components/museum/TheatreView'
import { getStore } from '@/lib/content'
import { asLocale } from '@/lib/locale'

export async function generateMetadata({ params }: PageProps<'/[locale]/museum/theatre'>): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale, namespace: 'theatre' })
  return { title: t('title') }
}

export default async function TheatrePage({ params }: PageProps<'/[locale]/museum/theatre'>) {
  const locale = asLocale((await params).locale)
  setRequestLocale(locale)
  const store = await getStore(locale)
  // Only CSP's own Eidos videos that can be played on the site, newest first.
  const videos = store
    .videos()
    .filter((v) => v.channel === 'eidos' && v.youtubeId)
    .sort((a, b) => b.published.localeCompare(a.published))
    .map((v) => ({ id: v.youtubeId!, title: v.title, published: v.published, description: v.description }))
  return (
    <>
      <main id="main" tabIndex={-1}>
        <TheatreView videos={videos} header={<SiteHeader variant="overlay" search={<SearchSlot />} />} />
      </main>
      <FooterColophon />
    </>
  )
}
