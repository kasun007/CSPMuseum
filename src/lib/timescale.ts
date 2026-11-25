/**
 * Piecewise-linear time axis: early centuries (with few, sparse dates) are compressed
 * so the crowded modern period stays readable. Breakpoints are [year, position 0..1].
 */
export const TIME_BREAKS: [number, number][] = [
  [-650, 0],
  [0, 0.16],
  [500, 0.24],
  [1400, 0.36],
  [1600, 0.47],
  [1800, 0.62],
  [1900, 0.77],
  [2000, 0.94],
  [2030, 1],
]

export function timeToUnit(year: number, breaks = TIME_BREAKS): number {
  if (year <= breaks[0][0]) return breaks[0][1]
  for (let i = 1; i < breaks.length; i++) {
    const [y1, x1] = breaks[i]
    const [y0, x0] = breaks[i - 1]
    if (year <= y1) return x0 + ((year - y0) / (y1 - y0)) * (x1 - x0)
  }
  return breaks[breaks.length - 1][1]
}

/** Display a signed year: -470 -> "470 BCE", 1724 -> "1724" */
export function yearLabel(y: number): string {
  return y < 0 ? `${-y} BCE` : String(y)
}

export const AXIS_TICKS = [-600, -300, 0, 500, 1000, 1400, 1600, 1700, 1800, 1850, 1900, 1950, 2000]
