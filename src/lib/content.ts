import 'server-only'
import config from '@payload-config'
import { getPayload, type CollectionSlug } from 'payload'
import type { Locale } from '@/i18n/routing'
import { contentCache } from './content-cache'
import { createStore, type Store } from './store'
import type { Difficulty, ImageRef, LinkKind, SiteData } from './types'

/* Payload documents are loose records here; we normalise them into SiteData. */
type Doc = Record<string, unknown> & { id: number | string }
type Rel = number | string | Doc | null | undefined

const str = (v: unknown) => (typeof v === 'string' ? v : '')
const num = (v: unknown) => (typeof v === 'number' ? v : null)
const texts = (v: unknown) => (Array.isArray(v) ? v.map((r) => str((r as Doc).text)).filter(Boolean) : [])
const relId = (v: Rel) => (v && typeof v === 'object' ? v.id : (v ?? null))
const diff = (v: unknown): Difficulty => (v === '2' ? 2 : v === '3' ? 3 : 1)

const cache = contentCache as Map<Locale, { at: number; store: Promise<Store> }>
const TTL = process.env.NODE_ENV === 'development' ? 5_000 : Number.POSITIVE_INFINITY

async function load(locale: Locale): Promise<Store> {
  const payload = await getPayload({ config })
  const all = async (collection: CollectionSlug) =>
    (await payload.find({ collection, locale, fallbackLocale: 'en', pagination: false, depth: 0 })).docs as unknown as Doc[]

  const [periods, philosophers, movements, concepts, glossary, videos, links, halls, books, tours, publications, events, courses, media] =
    await Promise.all(
      (
        [
          'periods',
          'philosophers',
          'movements',
          'concepts',
          'glossary-terms',
          'videos',
          'links',
          'halls',
          'books',
          'tours',
          'publications',
          'events',
          'courses',
          'media',
        ] as CollectionSlug[]
      ).map(all),
    )
  const site = (await payload.findGlobal({ slug: 'site', locale, fallbackLocale: 'en', depth: 0 })) as unknown as Doc

  const slugMap = (docs: Doc[]) => new Map(docs.map((d) => [String(d.id), str(d.slug)]))
  const S = {
    periods: slugMap(periods),
    philosophers: slugMap(philosophers),
    movements: slugMap(movements),
    halls: slugMap(halls),
    books: slugMap(books),
    videos: slugMap(videos),
  }
  const slug = (m: Map<string, string>, v: Rel) => {
    const id = relId(v)
    return id === null ? null : (m.get(String(id)) ?? null)
  }
  const slugs = (m: Map<string, string>, v: unknown) =>
    Array.isArray(v) ? v.map((x) => slug(m, x as Rel)).filter((s): s is string => Boolean(s)) : []

  const mediaById = new Map(media.map((m) => [String(m.id), m]))
  const image = (v: Rel): ImageRef | null => {
    const id = relId(v)
    const m = id === null ? undefined : mediaById.get(String(id))
    if (!m || !str(m.url) || !str(m.credit) || !str(m.licence)) return null
    return { url: str(m.url), alt: str(m.alt), credit: str(m.credit), licence: str(m.licence), sourceUrl: str(m.sourceUrl) || null }
  }
  const reading = (v: unknown) =>
    Array.isArray(v) ? v.map((r) => ({ title: str((r as Doc).title), author: str((r as Doc).author), note: str((r as Doc).note) })) : []

  const data: SiteData = {
    periods: periods.map((p) => ({
      slug: str(p.slug),
      order: num(p.order) ?? 0,
      title: str(p.title),
      rangeLabel: str(p.rangeLabel),
      start: num(p.start) ?? 0,
      end: num(p.end) ?? 0,
      difficulty: diff(p.difficulty),
      intro: str(p.intro),
      background: str(p.background),
      questions: texts(p.questions),
      movements: slugs(S.movements, p.movements),
      objectives: texts(p.objectives),
      terms: texts(p.terms),
      arguments: Array.isArray(p.arguments) ? p.arguments.map((a: Doc) => ({ name: str(a.name), text: str(a.text) })) : [],
      selfcheck: Array.isArray(p.selfcheck) ? p.selfcheck.map((a: Doc) => ({ q: str(a.q), a: str(a.a) })) : [],
      discussion: texts(p.discussion),
      reading: reading(p.reading),
      videoSearches: Array.isArray(p.videoSearches)
        ? p.videoSearches.map((v: Doc) => ({ label: str(v.label), url: str(v.url), source: (str(v.source) || 'web') as 'youtube' | 'bbc' | 'web' }))
        : [],
      videos: slugs(S.videos, p.videos),
    })),
    philosophers: philosophers.map((p) => ({
      slug: str(p.slug),
      profiled: p.profiled !== false,
      name: str(p.name),
      fullName: str(p.fullName),
      born: num(p.born),
      died: num(p.died),
      datesLabel: str(p.datesLabel),
      period: slug(S.periods, p.period as Rel),
      hall: slug(S.halls, p.hall as Rel),
      place: str(p.place),
      schools: slugs(S.movements, p.schools),
      difficulty: p.difficulty ? diff(p.difficulty) : null,
      bio: str(p.bio),
      contributions: texts(p.contributions),
      concepts: texts(p.concepts),
      works: Array.isArray(p.works) ? p.works.map((w: Doc) => ({ title: str(w.title), year: str(w.year) })) : [],
      criticisms: str(p.criticisms),
      understand: str(p.understand),
      reading: reading(p.reading),
      referenceUrl: str(p.referenceUrl) || null,
      portrait: image(p.portrait as Rel),
      cspConfirmed: p.cspConfirmed === true,
      note: str(p.note),
    })),
    movements: movements.map((m) => ({
      slug: str(m.slug),
      name: str(m.name),
      period: slug(S.periods, m.period as Rel) ?? '',
      span: str(m.span),
      description: str(m.description),
    })),
    concepts: concepts.map((c) => ({ slug: str(c.slug), name: str(c.name), definition: str(c.definition), philosophers: slugs(S.philosophers, c.philosophers) })),
    glossary: glossary.map((g) => ({ slug: str(g.slug), term: str(g.term), definition: str(g.definition) })),
    videos: videos.map((v) => ({
      slug: str(v.slug),
      title: str(v.title),
      series: str(v.series),
      length: str(v.length),
      year: num(v.year),
      topic: str(v.topic),
      description: str(v.description),
      philosophers: slugs(S.philosophers, v.philosophers),
      links: Array.isArray(v.links) ? v.links.map((l: Doc) => ({ label: str(l.label), source: str(l.source), url: str(l.url) })) : [],
      relatedReading: str(v.relatedReading),
      verified: v.verified === true,
      youtubeId: /^[A-Za-z0-9_-]{11}$/.test(str(v.youtubeId)) ? str(v.youtubeId) : null,
      published: str(v.published),
      channel: v.channel === 'eidos' ? 'eidos' : 'other',
    })),
    links: links
      .map((l) => ({ from: slug(S.philosophers, l.from as Rel) ?? '', to: slug(S.philosophers, l.to as Rel) ?? '', kind: str(l.kind) as LinkKind, note: str(l.note) }))
      .filter((l) => l.from && l.to),
    halls: halls.map((h) => ({
      slug: str(h.slug),
      number: num(h.number) ?? 0,
      title: str(h.title),
      rangeLabel: str(h.rangeLabel),
      periods: slugs(S.periods, h.periods),
      philosophers: slugs(S.philosophers, h.philosophers),
      wing: h.wing === 'world' ? 'world' : 'main',
    })),
    books: books.map((b) => ({
      slug: str(b.slug),
      title: str(b.title),
      author: slug(S.philosophers, b.author as Rel) ?? '',
      firstPublished: str(b.firstPublished),
      background: str(b.background),
      arguments: str(b.arguments),
      importance: str(b.importance),
      related: slugs(S.philosophers, b.related),
      introductions: texts(b.introductions),
      legalTexts: Array.isArray(b.legalTexts) ? b.legalTexts.map((l: Doc) => ({ label: str(l.label), url: str(l.url), licence: str(l.licence) })) : [],
      cover: image(b.cover as Rel),
      cspEdition: b.cspEdition === true,
      hall: slug(S.halls, b.hall as Rel),
      beside: slug(S.philosophers, b.beside as Rel),
      caption: str(b.caption),
      standInColour: str(b.standInColour),
      authorText: str(b.authorText),
      shelf: b.shelf === 'further' ? 'further' : 'primary',
    })),
    tours: tours.map((t) => ({
      slug: str(t.slug),
      order: num(t.order) ?? 0,
      title: str(t.title),
      durationLabel: str(t.durationLabel),
      draft: t.draft !== false,
      stops: Array.isArray(t.stops)
        ? t.stops.map((s: Doc) => ({
            hall: slug(S.halls, s.hall as Rel) ?? '',
            philosopher: slug(S.philosophers, s.philosopher as Rel),
            book: slug(S.books, s.book as Rel),
            narration: str(s.narration),
          }))
        : [],
    })),
    publications: publications.map((p) => ({
      slug: str(p.slug),
      order: num(p.order) ?? 0,
      title: str(p.title),
      authors: str(p.authors),
      price: str(p.price),
      launchDate: str(p.launchDate).slice(0, 10),
      cover: image(p.cover as Rel),
      url: str(p.url),
    })),
    events: events.map((e) => ({ slug: str(e.slug), date: str(e.date).slice(0, 10), title: str(e.title), line: str(e.line) })),
    courses: courses.map((c) => ({ slug: str(c.slug), title: str(c.title), short: str(c.short), duration: str(c.duration), url: str(c.url) })),
    sources: Array.isArray(site?.sources) ? site.sources.map((s: Doc) => ({ title: str(s.title), url: str(s.url) })) : [],
  }
  return createStore(data)
}

/** All content for one locale (Sinhala falls back to English field by field). */
export function getStore(locale: Locale): Promise<Store> {
  const hit = cache.get(locale)
  if (hit && Date.now() - hit.at < TTL) return hit.store
  const store = load(locale)
  cache.set(locale, { at: Date.now(), store })
  store.catch(() => cache.delete(locale))
  return store
}

/* Named helpers (thin wrappers, for readability in pages) */
export const getPeriods = async (l: Locale) => (await getStore(l)).periods()
export const getPeriod = async (l: Locale, slug: string) => (await getStore(l)).period(slug)
export const getPhilosophers = async (l: Locale) => (await getStore(l)).philosophers()
export const getPhilosopher = async (l: Locale, slug: string) => (await getStore(l)).philosopher(slug)
export const getHalls = async (l: Locale) => (await getStore(l)).halls()
export const getHall = async (l: Locale, slug: string) => (await getStore(l)).hall(slug)
export const getLinksFor = async (l: Locale, slug: string) => (await getStore(l)).linksFor(slug)
export const getBooks = async (l: Locale) => (await getStore(l)).books()
export const getBook = async (l: Locale, slug: string) => (await getStore(l)).book(slug)
export const getTours = async (l: Locale) => (await getStore(l)).tours()
export const getVideos = async (l: Locale) => (await getStore(l)).videos()
