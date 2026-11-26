/**
 * Layout of the museum building, from the approved walkthrough design
 * (design/walkthrough/index.html, `buildMuseum()`): the seven main halls form one continuous
 * gallery, 15 m wide and 8 m high; each hall is 44 m long and ends in a cross wall with a
 * 4.2 × 6 m doorway framed in gold. Hall h (0-based) runs from z = −h·44 to z = −(h+1)·44.
 * The visitor walks toward −z. All measurements in metres.
 */
export const WALK = {
  L: 44,
  HW: 7.5,
  HH: 8,
  /** portraits are 0.78 × the concept frame (2.4 × 3 m), centred at 2.75 m */
  PORTRAIT_SCALE: 0.78,
  PORTRAIT_Y: 2.75,
  DOOR_W: 4.2,
  DOOR_H: 6,
  /** display cases stand 3.4 m from the centre line, opposite their portrait, at 0.55 scale */
  CASE_X: 3.4,
  CASE_SCALE: 0.55,
  /** busts flank each far doorway */
  BUST_X: 4.3,
  BUST_SCALE: 0.62,
  /** stanchion posts along both walls */
  POST_X: 5.6,
  POST_STEP: 6,
  /** visitor speeds (m/s) and look durations (s) */
  WALK_SPEED: 2.4,
  TURN_SPEED: 1.8,
  AUTO_SPEED: 1.5,
  LOOK_PORTRAIT: 3.2,
  LOOK_BOOK: 3.4,
  EYE: 1.65,
} as const

export const hallZ0 = (h: number) => -h * WALK.L

export type Side = -1 | 1

export type PortraitSlot = {
  /** index across the whole building */
  index: number
  hall: number
  slug: string
  /** -1 = left wall, 1 = right wall */
  side: Side
  x: number
  z: number
  rotationY: number
}

export type CaseSlot = {
  index: number
  hall: number
  slug: string
  /** the portrait it stands opposite */
  beside: string
  /** index of that portrait slot */
  after: number
  side: Side
  x: number
  z: number
  rotationY: number
}

/** Portraits alternate left (first) and right, evenly spaced from 6 m to 36 m into the hall. */
export function portraitSlots(halls: string[][]): PortraitSlot[] {
  const out: PortraitSlot[] = []
  halls.forEach((slugs, h) => {
    const n = slugs.length
    const z0 = hallZ0(h)
    slugs.forEach((slug, k) => {
      const side: Side = k % 2 ? 1 : -1
      out.push({
        index: out.length,
        hall: h,
        slug,
        side,
        x: side * (WALK.HW - 0.3),
        z: z0 - 6 - k * ((WALK.L - 14) / Math.max(1, n - 1)),
        rotationY: (-side * Math.PI) / 2,
      })
    })
  })
  return out
}

/** A case for each book, across the gallery from the portrait it belongs beside. */
export function caseSlots(books: { slug: string; hall: number; beside: string }[], portraits: PortraitSlot[]): CaseSlot[] {
  const out: CaseSlot[] = []
  for (const b of books) {
    const p = portraits.find((q) => q.hall === b.hall && q.slug === b.beside)
    if (!p) continue
    out.push({
      index: out.length,
      hall: b.hall,
      slug: b.slug,
      beside: b.beside,
      after: p.index,
      side: p.side,
      x: -p.side * WALK.CASE_X,
      z: p.z,
      rotationY: p.side < 0 ? -Math.PI / 2 : Math.PI / 2,
    })
  }
  return out
}

export const bustSpots = (hallCount: number) =>
  Array.from({ length: hallCount }, (_, h) => [-1, 1].map((s) => ({ x: s * WALK.BUST_X, z: hallZ0(h) - WALK.L + 3.2 }))).flat()

export type WalkJob =
  | { t: 'walk'; x: number; z: number; hall?: number }
  | { t: 'look'; yaw: number; dur: number; portrait?: number; book?: number }
  | { t: 'end' }

/**
 * The guided walk: for each hall from `fromHall`, walk in, stop at each portrait and look at it,
 * then at its book case (if any), walk out through the far door; finish with an end card.
 */
export function buildTour(hallCount: number, portraits: PortraitSlot[], cases: CaseSlot[], fromHall = 0): WalkJob[] {
  const q: WalkJob[] = []
  for (let h = fromHall; h < hallCount; h++) {
    const z0 = hallZ0(h)
    q.push({ t: 'walk', x: 0, z: z0 - 3, hall: h })
    for (const p of portraits.filter((x) => x.hall === h)) {
      q.push({ t: 'walk', x: p.side * 2.3, z: p.z })
      q.push({ t: 'look', yaw: p.side < 0 ? Math.PI / 2 : -Math.PI / 2, dur: WALK.LOOK_PORTRAIT, portrait: p.index })
      const c = cases.find((x) => x.after === p.index)
      if (c) q.push({ t: 'look', yaw: p.side < 0 ? -Math.PI / 2 : Math.PI / 2, dur: WALK.LOOK_BOOK, book: c.index })
    }
    q.push({ t: 'walk', x: 0, z: z0 - WALK.L + 6 })
    q.push({ t: 'walk', x: 0, z: z0 - WALK.L - 1.5 })
  }
  q.push({ t: 'walk', x: 0, z: -hallCount * WALK.L + 4.5 })
  q.push({ t: 'end' })
  return q
}

/** Resume the guided walk from where the visitor stands: drop everything already passed. */
export function resumeTour(full: WalkJob[], z: number, portraits: PortraitSlot[], cases: CaseSlot[]): WalkJob[] {
  let q = full.filter((a) => a.t !== 'walk' || a.z < z - 0.5)
  q = q.filter((a) => a.t !== 'look' || (a.book !== undefined ? cases[a.book].z : portraits[a.portrait!].z) < z - 0.5)
  const i = q.findIndex((a) => a.t === 'walk')
  return q.slice(Math.max(0, i))
}

/** Keep the visitor inside the walls, through the doorways, and out of cases and busts (mutates p). */
export function collide(p: { x: number; z: number }, hallCount: number, cases: { x: number; z: number }[], busts: { x: number; z: number }[]) {
  p.x = Math.max(-WALK.HW + 0.9, Math.min(WALK.HW - 0.9, p.x))
  p.z = Math.min(-0.8, Math.max(-hallCount * WALK.L + 1, p.z))
  // the open entry door leaves stand just inside the entry wall
  if (p.z > -2.4 && Math.abs(p.x) > 1.5 && Math.abs(p.x) < 3.1) p.x = Math.sign(p.x) * (Math.abs(p.x) < 2.3 ? 1.5 : 3.1)
  for (let h = 1; h <= hallCount; h++) {
    const wz = -h * WALK.L
    if (Math.abs(p.z - wz) < 0.7 && Math.abs(p.x) > WALK.DOOR_W / 2 - 0.4) p.z = p.z > wz ? wz + 0.7 : wz - 0.7
  }
  const push = (o: { x: number; z: number }, r: number) => {
    let dx = p.x - o.x
    const dz = p.z - o.z
    if (Math.abs(dx) + Math.abs(dz) < 1e-6) dx = 1e-3 // exactly at the centre: push sideways
    const d = Math.hypot(dx, dz)
    if (d < r) {
      p.x = o.x + (dx / d) * r
      p.z = o.z + (dz / d) * r
    }
  }
  cases.forEach((c) => push(c, 1.05))
  busts.forEach((b) => push(b, 0.9))
  return p
}

export const hallAt = (z: number, hallCount: number) => Math.max(0, Math.min(hallCount - 1, Math.floor(-z / WALK.L)))

/** Fraction of hall h the visitor has walked (0 at its entrance, 1 at its far door). */
export const hallProgress = (z: number, h: number) => Math.max(0, Math.min(1, (hallZ0(h) - z) / WALK.L))

/** ?pos=x,z,yaw is relative to the hall's entrance, so a link names the hall and the spot in it. */
export function parsePos(v: string | null, hall: number): { x: number; z: number; yaw: number } | null {
  if (!v) return null
  const [x, zl, yaw] = v.split(',').map(Number)
  if (![x, zl, yaw].every(Number.isFinite)) return null
  if (Math.abs(x) > WALK.HW - 0.9 || zl > -0.8 || zl < -WALK.L) return null
  return { x, z: hallZ0(hall) + zl, yaw }
}

export const formatPos = (x: number, z: number, yaw: number, hall: number) => `${x.toFixed(2)},${(z - hallZ0(hall)).toFixed(2)},${yaw.toFixed(2)}`

export function angleTo(a: number, b: number, k: number) {
  const d = ((((b - a + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI
  return a + d * k
}
