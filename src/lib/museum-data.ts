import 'server-only'
import type { MuseumData } from '@/components/museum/types'
import { firstSentence } from '@/components/timeline/types'
import type { createStore } from './store'

type Store = ReturnType<typeof createStore>

/** Everything the museum walk needs, from the CMS store (no invented content). */
export function museumData(store: Store, slug: string): MuseumData | null {
  const h = store.hall(slug)
  if (!h) return null
  const main = store.mainHalls()
  const halls = main.map((x) => ({
    slug: x.slug,
    number: x.number,
    title: x.title,
    rangeLabel: x.rangeLabel,
    portraits: store.hallPhilosophers(x.slug).map((p) => ({
      slug: p.slug,
      name: p.name,
      dates: p.datesLabel,
      profiled: p.profiled,
      line: p.profiled ? firstSentence(p.bio) : '',
      image: p.portrait,
    })),
  }))
  const books = store
    .books()
    .map((b) => ({ b, hall: main.findIndex((x) => x.slug === b.hall) }))
    .filter(({ b, hall }) => hall >= 0 && b.beside)
    .map(({ b, hall }) => ({
      slug: b.slug,
      title: b.title,
      authorName: store.philosopher(b.author)?.name ?? b.authorText,
      year: b.firstPublished,
      caption: b.caption,
      shelf: b.shelf,
      hall,
      beside: b.beside!,
      colour: b.standInColour,
      cover: b.cover ? { url: b.cover.url, credit: b.cover.credit, licence: b.cover.licence } : null,
    }))
  return {
    current: { slug: h.slug, number: h.number, title: h.title, rangeLabel: h.rangeLabel, wing: h.wing },
    halls,
    books,
    map: store.halls().map((x) => ({ slug: x.slug, number: x.number, title: x.title, wing: x.wing })),
  }
}
