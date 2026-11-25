import 'server-only'
import { firstSentence, type TimelineData } from '@/components/timeline/types'
import type { Store } from './store'

/** Compact, serialisable data for the timeline and network client views. */
export function timelineData(store: Store): TimelineData {
  const movementNames = Object.fromEntries(store.movements().map((m) => [m.slug, m.name]))
  return {
    periods: store.periods().map((p) => ({ slug: p.slug, title: p.title, rangeLabel: p.rangeLabel, start: p.start, end: p.end, order: p.order })),
    nodes: store.philosophers().map((p) => ({
      slug: p.slug,
      name: p.name,
      dates: p.datesLabel,
      period: p.period ?? '',
      born: p.born,
      died: p.died,
      movement: p.schools.map((s) => movementNames[s]).filter(Boolean).join(', '),
      movements: p.schools,
      line: firstSentence(p.bio || p.note),
      profiled: p.profiled,
    })),
    links: store.links(),
    movementNames,
  }
}
