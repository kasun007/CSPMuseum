import type { TimelineData } from '@/components/timeline/types'
import type { LinkKind } from './types'
import { timeToUnit } from './timescale'

export type NetEdge = { from: string; to: string; kind: LinkKind | 'movement'; note: string }
export type NetNode = { slug: string; name: string; x: number; row: number; movement: string; dates: string; profiled: boolean }

/** x = time (0..1, piecewise), row = primary movement cluster (in study order). */
export function layoutNetwork(data: TimelineData) {
  const periodOrder = new Map(data.periods.map((p) => [p.slug, p.order]))
  const firstSchool = (n: TimelineData['nodes'][number]) => n.movements[0] ?? ''
  const clusters = [...new Set(data.nodes.map(firstSchool))].sort((a, b) => {
    const na = data.nodes.find((n) => firstSchool(n) === a)!
    const nb = data.nodes.find((n) => firstSchool(n) === b)!
    return (periodOrder.get(na.period) ?? 99) - (periodOrder.get(nb.period) ?? 99) || (na.born ?? 1e9) - (nb.born ?? 1e9)
  })
  const nodes: NetNode[] = data.nodes.map((n) => {
    const fallbackYear = data.periods.find((p) => p.slug === n.period)?.end ?? 2000
    const year = n.born !== null ? n.born + 30 : Math.min(fallbackYear, 2025)
    return {
      slug: n.slug,
      name: n.name,
      x: timeToUnit(year),
      row: clusters.indexOf(firstSchool(n)),
      movement: firstSchool(n) ? (data.movementNames[firstSchool(n)] ?? '') : '',
      dates: n.dates,
      profiled: n.profiled,
    }
  })
  return { nodes, clusters }
}

/** "Shared movement" edges: every pair counted in the same school (deduplicated). */
export function sharedMovementEdges(data: TimelineData): NetEdge[] {
  const out: NetEdge[] = []
  const seen = new Set<string>()
  for (const a of data.nodes)
    for (const b of data.nodes) {
      if (a.slug >= b.slug) continue
      const common = a.movements.filter((m) => b.movements.includes(m))
      if (!common.length) continue
      const key = `${a.slug}|${b.slug}`
      if (seen.has(key)) continue
      seen.add(key)
      out.push({ from: a.slug, to: b.slug, kind: 'movement', note: common.map((m) => data.movementNames[m] ?? m).join(', ') })
    }
  return out
}

export function visibleEdges(edges: NetEdge[], filters: Record<NetEdge['kind'], boolean>, selected: string | null) {
  return edges.filter((e) => filters[e.kind] && (!selected || e.from === selected || e.to === selected))
}
