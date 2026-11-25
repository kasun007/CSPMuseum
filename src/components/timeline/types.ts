import type { LinkKind } from '@/lib/types'

export type TLPeriod = { slug: string; title: string; rangeLabel: string; start: number; end: number; order: number }
export type TLNode = {
  slug: string
  name: string
  dates: string
  period: string
  born: number | null
  died: number | null
  movement: string
  movements: string[]
  line: string
  profiled: boolean
}
export type TLLink = { from: string; to: string; kind: LinkKind; note: string }
export type TimelineData = { periods: TLPeriod[]; nodes: TLNode[]; links: TLLink[]; movementNames: Record<string, string> }

/** First sentence of a text, for one-line introductions. */
export function firstSentence(text: string): string {
  const m = text.match(/^(.+?[.!?])(\s|$)/)
  return (m ? m[1] : text).trim()
}
