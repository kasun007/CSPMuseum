import type { PortraitImage } from '@/components/csp/Portrait'

export type WalkPortrait = {
  slug: string
  name: string
  dates: string
  profiled: boolean
  /** first sentence of the CMS biography (empty for name-only records) */
  line: string
  image: PortraitImage | null
}

export type WalkHall = { slug: string; number: number; title: string; rangeLabel: string; portraits: WalkPortrait[] }

export type WalkBook = {
  slug: string
  title: string
  authorName: string
  year: string
  caption: string
  shelf: 'primary' | 'further'
  /** index into `halls` */
  hall: number
  beside: string
  colour: string
  cover: { url: string; credit: string; licence: string } | null
}

export type MapHall = { slug: string; number: number; title: string; wing: 'main' | 'world' }

export type MuseumData = {
  /** the hall named in the URL */
  current: { slug: string; number: number; title: string; rangeLabel: string; wing: 'main' | 'world' }
  /** the main halls, walked as one building */
  halls: WalkHall[]
  books: WalkBook[]
  map: MapHall[]
}
