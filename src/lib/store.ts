import type { Book, Hall, Link, LinkKind, Period, Philosopher, SiteData, Tour, Video } from './types'

export type Relation = { philosopher: Philosopher; kind: LinkKind; note: string; direction: 'out' | 'in' }

/** In-memory query helpers over one locale's SiteData. Pure; easy to unit-test. */
export function createStore(data: SiteData) {
  const periodsSorted = [...data.periods].sort((a, b) => a.order - b.order)
  const P = new Map(data.philosophers.map((p) => [p.slug, p]))
  const periodIndex = new Map(periodsSorted.map((p, i) => [p.slug, i]))
  const hallsSorted = [...data.halls].sort((a, b) => a.number - b.number)

  /** Philosophers in study order: period order, then birth year, name-only last. */
  const philosophersSorted = [...data.philosophers].sort((a, b) => {
    const pa = periodIndex.get(a.period ?? '') ?? 99
    const pb = periodIndex.get(b.period ?? '') ?? 99
    if (pa !== pb) return pa - pb
    if (a.profiled !== b.profiled) return a.profiled ? -1 : 1
    return (a.born ?? 1e9) - (b.born ?? 1e9)
  })

  const store = {
    data,
    periods: (): Period[] => periodsSorted,
    period: (slug: string) => periodsSorted.find((p) => p.slug === slug) ?? null,
    periodNeighbours(slug: string) {
      const i = periodIndex.get(slug) ?? -1
      return { prev: i > 0 ? periodsSorted[i - 1] : null, next: i >= 0 && i < periodsSorted.length - 1 ? periodsSorted[i + 1] : null }
    },
    philosophers: (): Philosopher[] => philosophersSorted,
    profiled: (): Philosopher[] => philosophersSorted.filter((p) => p.profiled),
    philosopher: (slug: string) => P.get(slug) ?? null,
    philosophersInPeriod: (slug: string) => philosophersSorted.filter((p) => p.period === slug),
    halls: (): Hall[] => hallsSorted,
    mainHalls: () => hallsSorted.filter((h) => h.wing === 'main'),
    hall: (slug: string) => hallsSorted.find((h) => h.slug === slug) ?? null,
    hallByNumber: (n: number) => hallsSorted.find((h) => h.number === n) ?? null,
    hallOf: (slug: string) => {
      const h = P.get(slug)?.hall
      return h ? store.hall(h) : null
    },
    hallPhilosophers: (slug: string) =>
      (store.hall(slug)?.philosophers ?? []).map((s) => P.get(s)).filter((p): p is Philosopher => Boolean(p)),
    nextHall(slug: string) {
      const h = store.hall(slug)
      if (!h || h.wing !== 'main') return null
      return hallsSorted.find((x) => x.wing === 'main' && x.number === h.number + 1) ?? null
    },
    hallsForPeriod: (period: string) => hallsSorted.filter((h) => h.periods.includes(period)),
    links: (): Link[] => data.links,
    linksFor: (slug: string) => data.links.filter((l) => l.from === slug || l.to === slug),
    related(slug: string): Relation[] {
      return store
        .linksFor(slug)
        .map((l) => {
          const other = P.get(l.from === slug ? l.to : l.from)
          return other ? { philosopher: other, kind: l.kind, note: l.note, direction: l.from === slug ? ('out' as const) : ('in' as const) } : null
        })
        .filter((r): r is Relation => Boolean(r))
    },
    movement: (slug: string) => data.movements.find((m) => m.slug === slug) ?? null,
    movements: () => data.movements,
    movementsFor: (p: Philosopher) => p.schools.map((s) => store.movement(s)).filter((m) => m !== null),
    /** Philosophers who share at least one movement with this one */
    sharedMovement(slug: string) {
      const p = P.get(slug)
      if (!p) return []
      return data.philosophers.filter((o) => o.slug !== slug && o.schools.some((s) => p.schools.includes(s)))
    },
    concepts: () => data.concepts,
    glossary: () => [...data.glossary].sort((a, b) => a.term.localeCompare(b.term)),
    videos: (): Video[] => data.videos.filter((v) => v.verified),
    video: (slug: string) => data.videos.find((v) => v.slug === slug && v.verified) ?? null,
    videosFor: (slug: string) => data.videos.filter((v) => v.verified && v.philosophers.includes(slug)),
    books: (): Book[] => data.books,
    book: (slug: string) => data.books.find((b) => b.slug === slug) ?? null,
    booksBy: (author: string) => data.books.filter((b) => b.author === author),
    tours: (): Tour[] => [...data.tours].sort((a, b) => a.order - b.order),
    tour: (slug: string) => data.tours.find((t) => t.slug === slug) ?? null,
    publications: () => [...data.publications].sort((a, b) => a.order - b.order),
    events: () => [...data.events].sort((a, b) => b.date.localeCompare(a.date)),
    courses: () => data.courses,
    sources: () => data.sources,
    /** Position of a philosopher within their module's study order (1-based). */
    unitNumber(slug: string) {
      const p = P.get(slug)
      if (!p?.period) return null
      const i = store.philosophersInPeriod(p.period).findIndex((x) => x.slug === slug)
      return i >= 0 ? i + 1 : null
    },
  }
  return store
}

export type Store = ReturnType<typeof createStore>
