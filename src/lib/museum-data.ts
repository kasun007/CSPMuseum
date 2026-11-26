import 'server-only'
import type { HallViewData } from '@/components/museum/MuseumHall'
import type { createStore } from './store'

type Store = ReturnType<typeof createStore>

/** Everything the hall view needs, from the CMS store (no invented content). */
export function hallViewData(store: Store, slug: string): HallViewData | null {
  const h = store.hall(slug)
  if (!h) return null
  const next = store.nextHall(h.slug)
  return {
    slug: h.slug,
    number: h.number,
    title: h.title,
    rangeLabel: h.rangeLabel,
    wing: h.wing,
    totalMain: store.mainHalls().length,
    portraits: store.hallPhilosophers(h.slug).map((p) => ({
      slug: p.slug,
      name: p.name,
      dates: p.datesLabel,
      profiled: p.profiled,
      image: p.portrait,
    })),
    next: next ? { slug: next.slug, number: next.number, title: next.title } : null,
    map: store.halls().map((x) => ({ slug: x.slug, number: x.number, title: x.title, wing: x.wing })),
  }
}
