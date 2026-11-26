/**
 * Pure transform from the files in data/seed/ to normalised SiteData (English).
 * Used by scripts/seed.ts (to fill Payload) and by unit tests.
 * Nothing here adds facts: every value comes from the seed files, and anything
 * missing stays empty so the site shows "To be added".
 */
import type {
  Book,
  Video,
  Course,
  Difficulty,
  Event,
  Hall,
  ImageRef,
  Link,
  LinkKind,
  Period,
  Philosopher,
  Publication,
  SiteData,
  Tour,
} from './types'

/* ---------- raw seed shapes ---------- */
type RawRef = { t: string; a?: string; note?: string }
type RawModule = {
  id: string
  order: number
  title: string
  range: string
  start: number
  end: number
  difficulty: number
  intro: string
  background: string
  questions: string[]
  movements: string[]
  objectives: string[]
  terms: string[]
  arguments: { name: string; text: string }[]
  selfcheck: { q: string; a: string }[]
  discussion: string[]
  reading: RawRef[]
  videos: { label: string; q?: string; bbc?: string; u?: string }[]
}
type RawPhilosopher = {
  id: string
  name: string
  full: string
  born: number | null
  died: number | null
  dates: string
  period: string
  place: string
  schools: string[]
  difficulty: number
  sep?: string
  bio: string
  contributions: string[]
  concepts: string[]
  works: { t: string; y: string }[]
  criticisms: string
  understand: string
  reading: RawRef[]
}
type RawExternal = { id: string; name: string; dates: string; born: number; died: number; note: string; sep?: string }
export type RawContent = {
  modules: RawModule[]
  philosophers: RawPhilosopher[]
  external: RawExternal[]
  movements: { id: string; name: string; period: string; span: string; desc: string }[]
  concepts: { id: string; name: string; def: string; who: string[] }[]
  glossary: { term: string; def: string }[]
  links: { from: string; to: string; kind: string; note: string }[]
  videos: {
    id: string
    title: string
    series: string
    who: string[]
    topic: string
    year?: number
    length: string
    desc: string
    links: { label: string; source: string; u: string }[]
    reading?: string
  }[]
  sources: { t: string; u: string }[]
}
export type RawHalls = {
  halls: { slug: string; number: number; wing: 'main' | 'world'; title: string; rangeLabel: string; periods: string[]; philosophers: string[] }[]
  nameOnly: { slug: string; name: string; period: string; fromExternal?: boolean }[]
}
export type RawBooks = {
  books: { slug: string; title: string; author?: string; authorText?: string; shelf?: 'primary' | 'further'; firstPublished: string; cspEdition?: boolean; cover?: string; hall?: string; beside?: string; caption?: string; standInColour?: string }[]
}
export type RawTours = {
  tours: { slug: string; title: string; stops: { hall: string; philosopher?: string; book?: string; narration?: string }[] }[]
}
export type RawSriLanka = {
  courses: Course[]
  publications: { slug: string; title: string; authors: string; price: string; launchDate: string; cover?: string }[]
  events: Event[]
}

/* ---------- helpers ---------- */
export function slugify(s: string): string {
  return s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

const difficulty = (n: number | undefined | null): Difficulty => (n === 2 || n === 3 ? n : 1)

/** SEP slug or "wiki:Title" from content.json → a reference URL. */
export function referenceUrl(sep?: string): string | null {
  if (!sep) return null
  if (sep.startsWith('wiki:')) return `https://en.wikipedia.org/wiki/${sep.slice(5)}`
  return `https://plato.stanford.edu/entries/${sep}/`
}

export function searchUrl(v: { q?: string; bbc?: string; u?: string }): { url: string; source: 'youtube' | 'bbc' | 'web' } {
  if (v.q) return { url: `https://www.youtube.com/results?search_query=${encodeURIComponent(v.q)}`, source: 'youtube' }
  if (v.bbc) return { url: `https://www.bbc.co.uk/search?q=${encodeURIComponent(v.bbc)}`, source: 'bbc' }
  return { url: v.u ?? '', source: 'web' }
}

const CSP_COVER = (url: string, title: string): ImageRef => ({
  url,
  alt: `Cover of ${title}`,
  credit: 'Colombo School of Philosophy',
  licence: 'CSP publication cover, used as supplied by CSP',
  sourceUrl: 'https://csp.lk/en/books/index.html',
})

export type RawEidos = { videos: { id: string; title: string; published?: string; desc?: string }[] }

/** The YouTube video ID in a watch / youtu.be / embed URL, if any. */
export function youtubeIdOf(urls: string[]): string | null {
  for (const u of urls) {
    const m = u.match(/(?:youtube\.com\/watch\?(?:.*&)?v=|youtu\.be\/|youtube(?:-nocookie)?\.com\/embed\/)([A-Za-z0-9_-]{11})/)
    if (m) return m[1]
  }
  return null
}

/* ---------- transform ---------- */
export function buildSeed(
  content: RawContent,
  hallsFile: RawHalls,
  booksFile: RawBooks,
  toursFile: RawTours,
  sriLanka: RawSriLanka,
  eidos: RawEidos = { videos: [] },
): SiteData {
  const hallOf = new Map<string, string>()
  for (const h of hallsFile.halls) for (const p of h.philosophers) hallOf.set(p, h.slug)

  const profiled: Philosopher[] = content.philosophers.map((p) => ({
    slug: p.id,
    profiled: true,
    name: p.name,
    fullName: p.full,
    born: p.born ?? null,
    died: p.died ?? null,
    datesLabel: p.dates,
    period: p.period,
    hall: hallOf.get(p.id) ?? null,
    place: p.place,
    schools: p.schools,
    difficulty: difficulty(p.difficulty),
    bio: p.bio,
    contributions: p.contributions,
    concepts: p.concepts,
    works: p.works.map((w) => ({ title: w.t, year: w.y })),
    criticisms: p.criticisms,
    understand: p.understand,
    reading: p.reading.map((r) => ({ title: r.t, author: r.a ?? '', note: r.note ?? '' })),
    referenceUrl: referenceUrl(p.sep),
    portrait: null,
    cspConfirmed: false,
    note: '',
  }))

  const external = new Map(content.external.map((e) => [e.id, e]))
  const nameOnly: Philosopher[] = hallsFile.nameOnly.map((n) => {
    const ext = n.fromExternal ? external.get(n.slug) : undefined
    return {
      slug: n.slug,
      profiled: false,
      name: ext?.name ?? n.name,
      fullName: ext?.name ?? n.name,
      born: ext?.born ?? null,
      died: ext?.died ?? null,
      datesLabel: ext?.dates ?? '',
      period: n.period,
      hall: hallOf.get(n.slug) ?? null,
      place: '',
      schools: [],
      difficulty: null,
      bio: '',
      contributions: [],
      concepts: [],
      works: [],
      criticisms: '',
      understand: '',
      reading: [],
      referenceUrl: referenceUrl(ext?.sep),
      portrait: null,
      cspConfirmed: false,
      note: ext?.note ?? '',
    }
  })

  const philosophers = [...profiled, ...nameOnly]
  const byId = new Map(philosophers.map((p) => [p.slug, p]))

  const periods: Period[] = content.modules.map((m) => ({
    slug: m.id,
    order: m.order,
    title: m.title,
    rangeLabel: m.range,
    start: m.start,
    end: m.end,
    difficulty: difficulty(m.difficulty),
    intro: m.intro,
    background: m.background,
    questions: m.questions,
    movements: m.movements,
    objectives: m.objectives,
    terms: m.terms,
    arguments: m.arguments,
    selfcheck: m.selfcheck,
    discussion: m.discussion,
    reading: m.reading.map((r) => ({ title: r.t, author: r.a ?? '', note: r.note ?? '' })),
    videoSearches: m.videos.map((v) => ({ label: v.label, ...searchUrl(v) })),
    videos: content.videos
      .filter((v) => v.who.some((w) => byId.get(w)?.period === m.id))
      .map((v) => v.id),
  }))

  /* Portraits hang in the order listed in halls.json (the approved walkthrough order). */
  const halls: Hall[] = hallsFile.halls.map((h) => ({
    slug: h.slug,
    number: h.number,
    title: h.title,
    rangeLabel: h.rangeLabel,
    periods: h.periods,
    wing: h.wing,
    philosophers: [...h.philosophers],
  }))

  const links: Link[] = content.links.map((l) => ({ from: l.from, to: l.to, kind: l.kind as LinkKind, note: l.note }))

  const books: Book[] = booksFile.books.map((b) => ({
    slug: b.slug,
    title: b.title,
    author: b.author ?? '',
    firstPublished: b.firstPublished,
    background: '',
    arguments: '',
    importance: '',
    related: b.author ? [...new Set(links.filter((l) => l.from === b.author || l.to === b.author).map((l) => (l.from === b.author ? l.to : l.from)))] : [],
    introductions: [],
    legalTexts: [],
    cover: b.cover ? CSP_COVER(b.cover, b.cspEdition ? `${b.title} (CSP Sinhala edition)` : b.title) : null,
    cspEdition: Boolean(b.cspEdition),
    hall: b.hall ?? null,
    beside: b.beside ?? null,
    caption: b.caption ?? '',
    authorText: b.authorText ?? '',
    shelf: b.shelf ?? 'primary',
    standInColour: b.standInColour ?? '',
  }))

  const tours: Tour[] = toursFile.tours.map((t, i) => ({
    slug: t.slug,
    order: i + 1,
    title: t.title,
    durationLabel: '',
    draft: true,
    stops: t.stops.map((s) => ({ hall: s.hall, philosopher: s.philosopher ?? null, book: s.book ?? null, narration: s.narration ?? '' })),
  }))

  const publications: Publication[] = sriLanka.publications.map((p, i) => ({
    slug: p.slug,
    order: i + 1,
    title: p.title,
    authors: p.authors,
    price: p.price,
    launchDate: p.launchDate,
    cover: p.cover ? CSP_COVER(p.cover, p.title) : null,
    url: 'https://csp.lk/en/books/index.html',
  }))

  return {
    periods,
    philosophers,
    movements: content.movements.map((m) => ({ slug: m.id, name: m.name, period: m.period, span: m.span, description: m.desc })),
    concepts: content.concepts.map((c) => ({ slug: c.id, name: c.name, definition: c.def, philosophers: c.who })),
    glossary: content.glossary.map((g) => ({ slug: slugify(g.term), term: g.term, definition: g.def })),
    videos: content.videos.map((v): Video => ({
      slug: v.id,
      title: v.title,
      series: v.series,
      length: v.length,
      year: v.year ?? null,
      topic: v.topic,
      description: v.desc,
      philosophers: v.who,
      links: v.links.map((l) => ({ label: l.label, source: l.source, url: l.u })),
      relatedReading: v.reading ?? '',
      /* content.json lists these as verified videos */
      verified: true,
      youtubeId: youtubeIdOf(v.links.map((l) => l.u)),
      published: '',
      channel: 'other',
    })).concat(
      /* CSP's own Eidos channel, from its public RSS feed (data/seed/eidos.json) */
      eidos.videos.map((v): Video => ({
        slug: `eidos-${v.id}`,
        title: v.title,
        series: 'Eidos by CSP',
        length: '',
        year: v.published ? Number(v.published.slice(0, 4)) : null,
        topic: '',
        description: v.desc ?? '',
        philosophers: [],
        links: [{ label: 'Watch on YouTube', source: 'Eidos by CSP (YouTube)', url: `https://www.youtube.com/watch?v=${v.id}` }],
        relatedReading: '',
        verified: true,
        youtubeId: v.id,
        published: v.published ?? '',
        channel: 'eidos',
      })),
    ),
    links,
    halls,
    books,
    tours,
    publications,
    events: sriLanka.events,
    courses: sriLanka.courses,
    sources: content.sources.map((s) => ({ title: s.t, url: s.u })),
  }
}
