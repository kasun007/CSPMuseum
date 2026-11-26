/**
 * Domain types used by every page. Strings are already resolved for one locale.
 * An empty string or empty list means "not supplied yet" and is rendered as
 * a visible "To be added" placeholder — never filled with invented text.
 */

export type Difficulty = 1 | 2 | 3
export type LinkKind = 'influence' | 'critique' | 'affinity'

export type ImageRef = {
  url: string
  alt: string
  credit: string
  licence: string
  sourceUrl?: string | null
}

export type ReadingItem = { title: string; author: string; note: string }
export type SearchLink = { label: string; url: string; source: 'youtube' | 'bbc' | 'web' }

export type Period = {
  slug: string
  order: number
  title: string
  rangeLabel: string
  start: number
  end: number
  difficulty: Difficulty
  intro: string
  background: string
  questions: string[]
  movements: string[]
  objectives: string[]
  terms: string[]
  arguments: { name: string; text: string }[]
  selfcheck: { q: string; a: string }[]
  discussion: string[]
  reading: ReadingItem[]
  videoSearches: SearchLink[]
  videos: string[]
}

export type Philosopher = {
  slug: string
  /** false for name-only records awaiting a profile */
  profiled: boolean
  name: string
  fullName: string
  born: number | null
  died: number | null
  datesLabel: string
  period: string | null
  hall: string | null
  place: string
  schools: string[]
  difficulty: Difficulty | null
  bio: string
  contributions: string[]
  concepts: string[]
  works: { title: string; year: string }[]
  criticisms: string
  understand: string
  reading: ReadingItem[]
  referenceUrl: string | null
  portrait: ImageRef | null
  cspConfirmed: boolean
  /** Short note for reference-only records (from content.json "external") */
  note: string
}

export type Movement = { slug: string; name: string; period: string; span: string; description: string }
export type Concept = { slug: string; name: string; definition: string; philosophers: string[] }
export type GlossaryTerm = { slug: string; term: string; definition: string }

export type Video = {
  slug: string
  title: string
  series: string
  length: string
  year: number | null
  topic: string
  description: string
  philosophers: string[]
  links: { label: string; source: string; url: string }[]
  relatedReading: string
  verified: boolean
  /** 11-character YouTube ID when the video can be played on the site (embedded) */
  youtubeId: string | null
  /** ISO date, for channel uploads */
  published: string
  /** 'eidos' = CSP's own Eidos channel */
  channel: 'eidos' | 'other'
}

export type Link = { from: string; to: string; kind: LinkKind; note: string }

export type Hall = {
  slug: string
  number: number
  title: string
  rangeLabel: string
  periods: string[]
  philosophers: string[]
  wing: 'main' | 'world'
}

export type Book = {
  slug: string
  title: string
  author: string
  firstPublished: string
  background: string
  arguments: string
  importance: string
  related: string[]
  introductions: string[]
  legalTexts: { label: string; url: string; licence: string }[]
  cover: ImageRef | null
  cspEdition: boolean
  /** hall whose display cases show it, and the portrait it stands opposite */
  hall: string | null
  beside: string | null
  /** one-line display-case caption */
  caption: string
  /** author's name when they are not a philosopher in the museum */
  authorText: string
  /** primary text, or further reading (introductions and anthologies) */
  shelf: 'primary' | 'further'
  /** background of the typographic stand-in cover (until a licensed cover is entered) */
  standInColour: string
}

export type TourStop = { hall: string; philosopher: string | null; book: string | null; narration: string }
export type Tour = { slug: string; order: number; title: string; durationLabel: string; draft: boolean; stops: TourStop[] }

export type Publication = {
  slug: string
  order: number
  title: string
  authors: string
  price: string
  launchDate: string
  cover: ImageRef | null
  url: string
}
export type Event = { slug: string; date: string; title: string; line: string }
export type Course = { slug: string; title: string; short: string; duration: string; url: string }

export type SiteData = {
  periods: Period[]
  philosophers: Philosopher[]
  movements: Movement[]
  concepts: Concept[]
  glossary: GlossaryTerm[]
  videos: Video[]
  links: Link[]
  halls: Hall[]
  books: Book[]
  tours: Tour[]
  publications: Publication[]
  events: Event[]
  courses: Course[]
  sources: { title: string; url: string }[]
}
