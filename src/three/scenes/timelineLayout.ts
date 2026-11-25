import type { TLNode, TLPeriod } from '@/components/timeline/types'

export const PLATFORM_W = 12
export const PLATFORM_D = 6
export const PLATFORM_GAP = 5

export function platformX(index: number) {
  return index * (PLATFORM_W + PLATFORM_GAP)
}

/** Position each thinker on their period's platform, spaced by birth year, in three rows. */
export function layoutTimeline(periods: TLPeriod[], nodes: TLNode[]) {
  const pos = new Map<string, [number, number, number]>()
  periods.forEach((p, i) => {
    const cx = platformX(i)
    const people = nodes
      .filter((n) => n.period === p.slug)
      .sort((a, b) => (a.born ?? 1e9) - (b.born ?? 1e9))
    const span = Math.max(1, p.end - p.start)
    const lastX = [-Infinity, -Infinity, -Infinity]
    const maxX = cx + PLATFORM_W / 2 - 0.6
    people.forEach((n, j) => {
      /* half by date, half by rank: keeps chronology while avoiding clumps */
      const dateT = n.born === null ? 1 : Math.min(1, Math.max(0, (n.born - p.start) / span))
      const rankT = people.length > 1 ? j / (people.length - 1) : 0.5
      const t = 0.5 * dateT + 0.5 * rankT
      const row = j % 3
      const x = Math.min(maxX, Math.max(cx - PLATFORM_W / 2 + 0.8 + t * (PLATFORM_W - 1.6), lastX[row] + 1.1))
      lastX[row] = x
      const z = (row - 1) * 1.7
      pos.set(n.slug, [x, 0.35, z])
    })
  })
  return pos
}
