/**
 * Loads data/seed/* into Payload. Idempotent: every record is upserted by slug,
 * so running it twice never creates duplicates.
 *
 *   pnpm seed
 */
import fs from 'node:fs'
import path from 'node:path'
import { getPayload, type CollectionSlug, type Payload } from 'payload'
import config from '../src/payload.config'
import { buildSeed, type RawBooks, type RawContent, type RawEidos, type RawHalls, type RawSriLanka, type RawTours } from '../src/lib/seed-data'
import type { ImageRef } from '../src/lib/types'

const root = process.cwd()
const readJson = <T>(file: string): T => JSON.parse(fs.readFileSync(path.join(root, 'data/seed', file), 'utf8')) as T

const data = buildSeed(
  readJson<RawContent>('content.json'),
  readJson<RawHalls>('halls.json'),
  readJson<RawBooks>('books.json'),
  readJson<RawTours>('tours.json'),
  readJson<RawSriLanka>('sri-lanka.json'),
  readJson<RawEidos>('eidos.json'),
)

const list = (xs: string[]) => xs.map((text) => ({ text }))
const counts: Record<string, number> = {}

type Id = number | string
type Doc = { id: Id } & Record<string, unknown>

async function upsert(payload: Payload, collection: CollectionSlug, key: { field: string; value: string }, doc: Record<string, unknown>): Promise<Id> {
  const found = await payload.find({ collection, where: { [key.field]: { equals: key.value } }, limit: 1, depth: 0, locale: 'en' })
  counts[collection] = (counts[collection] ?? 0) + 1
  if (found.docs[0]) {
    const id = (found.docs[0] as unknown as Doc).id
    await payload.update({ collection, id, data: doc as never, locale: 'en', depth: 0 })
    return id
  }
  const created = (await payload.create({ collection, data: doc as never, locale: 'en', depth: 0 })) as unknown as Doc
  return created.id
}

async function upsertMedia(payload: Payload, img: ImageRef): Promise<Id> {
  const filePath = path.join(root, 'public', img.url)
  const filename = path.basename(filePath)
  const found = await payload.find({ collection: 'media', where: { filename: { equals: filename } }, limit: 1, depth: 0 })
  const meta = { alt: img.alt, credit: img.credit, licence: img.licence, sourceUrl: img.sourceUrl ?? '' }
  counts.media = (counts.media ?? 0) + 1
  if (found.docs[0]) {
    const id = (found.docs[0] as unknown as Doc).id
    await payload.update({ collection: 'media', id, data: meta, locale: 'en' })
    return id
  }
  const created = (await payload.create({ collection: 'media', data: meta, filePath, locale: 'en' })) as unknown as Doc
  return created.id
}

async function main() {
  const payload = await getPayload({ config })
  const ids: Record<string, Map<string, Id>> = {}
  const idOf = (col: string, slug: string | null | undefined) => (slug ? (ids[col]?.get(slug) ?? null) : null)
  const remember = (col: string, slug: string, id: Id) => {
    ids[col] ??= new Map()
    ids[col].set(slug, id)
  }
  const bySlug = (col: CollectionSlug, slug: string, doc: Record<string, unknown>) =>
    upsert(payload, col, { field: 'slug', value: slug }, { slug, ...doc }).then((id) => remember(col, slug, id))

  // 1. Periods (scalars first; relations in a second pass)
  for (const p of data.periods) {
    await bySlug('periods', p.slug, {
      order: p.order,
      title: p.title,
      rangeLabel: p.rangeLabel,
      start: p.start,
      end: p.end,
      difficulty: String(p.difficulty),
      intro: p.intro,
      background: p.background,
      questions: list(p.questions),
      objectives: list(p.objectives),
      terms: list(p.terms),
      arguments: p.arguments,
      selfcheck: p.selfcheck,
      discussion: list(p.discussion),
      reading: p.reading,
      videoSearches: p.videoSearches,
    })
  }

  // 2. Movements
  for (const m of data.movements) {
    await bySlug('movements', m.slug, { name: m.name, period: idOf('periods', m.period), span: m.span, description: m.description })
  }

  // 3. Halls (philosophers added after they exist)
  for (const h of data.halls) {
    await bySlug('halls', h.slug, {
      number: h.number,
      title: h.title,
      rangeLabel: h.rangeLabel,
      wing: h.wing,
      periods: h.periods.map((s) => idOf('periods', s)).filter(Boolean),
    })
  }

  // 4. Philosophers
  for (const p of data.philosophers) {
    await bySlug('philosophers', p.slug, {
      profiled: p.profiled,
      name: p.name,
      fullName: p.fullName,
      born: p.born,
      died: p.died,
      datesLabel: p.datesLabel,
      period: idOf('periods', p.period),
      hall: idOf('halls', p.hall),
      place: p.place,
      schools: p.schools.map((s) => idOf('movements', s)).filter(Boolean),
      difficulty: p.difficulty ? String(p.difficulty) : null,
      bio: p.bio,
      contributions: list(p.contributions),
      concepts: list(p.concepts),
      works: p.works,
      criticisms: p.criticisms,
      understand: p.understand,
      reading: p.reading,
      referenceUrl: p.referenceUrl,
      note: p.note,
    })
  }

  // 5. Hall portrait order
  for (const h of data.halls) {
    await bySlug('halls', h.slug, { philosophers: h.philosophers.map((s) => idOf('philosophers', s)).filter(Boolean) })
  }

  // 6. Concepts, glossary, links, videos
  for (const c of data.concepts) {
    await bySlug('concepts', c.slug, {
      name: c.name,
      definition: c.definition,
      philosophers: c.philosophers.map((s) => idOf('philosophers', s)).filter(Boolean),
    })
  }
  for (const g of data.glossary) await bySlug('glossary-terms', g.slug, { term: g.term, definition: g.definition })
  for (const l of data.links) {
    const key = `${l.from}->${l.to}:${l.kind}`
    const from = idOf('philosophers', l.from)
    const to = idOf('philosophers', l.to)
    if (!from || !to) throw new Error(`Link ${key} refers to a missing philosopher`)
    await upsert(payload, 'links', { field: 'key', value: key }, { key, from, to, kind: l.kind, note: l.note })
  }
  for (const v of data.videos) {
    await bySlug('videos', v.slug, {
      title: v.title,
      series: v.series,
      length: v.length,
      year: v.year,
      topic: v.topic,
      description: v.description,
      philosophers: v.philosophers.map((s) => idOf('philosophers', s)).filter(Boolean),
      links: v.links,
      relatedReading: v.relatedReading,
      verified: v.verified,
      youtubeId: v.youtubeId,
      published: v.published,
      channel: v.channel,
    })
  }

  // 7. Period relations
  for (const p of data.periods) {
    await bySlug('periods', p.slug, {
      movements: p.movements.map((s) => idOf('movements', s)).filter(Boolean),
      videos: p.videos.map((s) => idOf('videos', s)).filter(Boolean),
    })
  }

  // 8. Books, tours
  for (const b of data.books) {
    await bySlug('books', b.slug, {
      title: b.title,
      author: idOf('philosophers', b.author),
      firstPublished: b.firstPublished,
      cspEdition: b.cspEdition,
      background: b.background,
      arguments: b.arguments,
      importance: b.importance,
      related: b.related.map((s) => idOf('philosophers', s)).filter(Boolean),
      introductions: list(b.introductions),
      legalTexts: b.legalTexts,
      cover: b.cover ? await upsertMedia(payload, b.cover) : null,
      standInColour: b.standInColour,
      authorText: b.authorText,
      shelf: b.shelf,
      caption: b.caption,
      hall: b.hall ? idOf('halls', b.hall) : null,
      beside: b.beside ? idOf('philosophers', b.beside) : null,
    })
  }
  for (const t of data.tours) {
    await bySlug('tours', t.slug, {
      order: t.order,
      title: t.title,
      durationLabel: t.durationLabel,
      draft: t.draft,
      stops: t.stops.map((s) => ({
        hall: idOf('halls', s.hall),
        philosopher: idOf('philosophers', s.philosopher),
        book: idOf('books', s.book),
        narration: s.narration,
      })),
    })
  }

  // 9. CSP: courses, publications, events (only if not already curated in the CMS)
  for (const c of data.courses) await bySlug('courses', c.slug, { title: c.title, short: c.short, duration: c.duration, url: c.url })
  for (const p of data.publications) {
    await bySlug('publications', p.slug, {
      order: p.order,
      title: p.title,
      authors: p.authors,
      price: p.price,
      launchDate: p.launchDate || null,
      url: p.url,
      cover: p.cover ? await upsertMedia(payload, p.cover) : null,
    })
  }
  for (const e of data.events) await bySlug('events', e.slug, { date: e.date, title: e.title, line: e.line })

  await payload.updateGlobal({ slug: 'site', data: { sources: data.sources }, locale: 'en' })

  console.log('Seed complete (upserted):')
  for (const [k, v] of Object.entries(counts)) console.log(`  ${k}: ${v}`)
  process.exit(0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
