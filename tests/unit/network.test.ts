import { describe, expect, it } from 'vitest'
import { layoutNetwork, sharedMovementEdges, visibleEdges, type NetEdge } from '@/lib/network'
import { createStore } from '@/lib/store'
import { seed } from './seed-fixture'

const store = createStore(seed)
const movementNames = Object.fromEntries(seed.movements.map((m) => [m.slug, m.name]))
const data = {
  periods: store.periods().map((p) => ({ slug: p.slug, title: p.title, rangeLabel: p.rangeLabel, start: p.start, end: p.end, order: p.order })),
  nodes: store.philosophers().map((p) => ({ slug: p.slug, name: p.name, dates: p.datesLabel, period: p.period ?? '', born: p.born, died: p.died, movement: '', movements: p.schools, line: '', profiled: p.profiled })),
  links: store.links(),
  movementNames,
}

describe('network layout', () => {
  it('places every philosopher, earlier thinkers to the left', () => {
    const { nodes } = layoutNetwork(data)
    expect(nodes).toHaveLength(seed.philosophers.length)
    const x = (s: string) => nodes.find((n) => n.slug === s)!.x
    expect(x('thales')).toBeLessThan(x('kant'))
    expect(x('kant')).toBeLessThan(x('derrida'))
  })
  it('computes shared-movement edges symmetrically, once per pair', () => {
    const edges = sharedMovementEdges(data)
    const keys = edges.map((e) => [e.from, e.to].sort().join('|'))
    expect(new Set(keys).size).toBe(keys.length)
    expect(edges.length).toBeGreaterThan(0)
    expect(edges.every((e) => e.kind === 'movement' && e.note)).toBe(true)
  })
  it('filters by kind and isolates the selected node', () => {
    const edges: NetEdge[] = [
      { from: 'a', to: 'b', kind: 'influence', note: '' },
      { from: 'b', to: 'c', kind: 'critique', note: '' },
    ]
    const all = { influence: true, critique: true, affinity: true, movement: false }
    expect(visibleEdges(edges, all, null)).toHaveLength(2)
    expect(visibleEdges(edges, { ...all, critique: false }, null)).toHaveLength(1)
    expect(visibleEdges(edges, all, 'a')).toHaveLength(1)
  })
})
