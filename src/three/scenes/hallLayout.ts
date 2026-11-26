/**
 * Geometry of one exhibition hall, taken from the design reference
 * (design/museum-concept/scene.html, `gallery()`): a 15 × 8 m navy gallery, 44 m long,
 * portraits 2.4 × 3 m in gold frames, camera at 3.4 m with a 58° field of view.
 * Hall-local coordinates: the entrance wall is at z = 0, the visitor walks toward −z,
 * the doorway to the next hall is in the far wall at z = −LENGTH.
 */
export const HALL = {
  WIDTH: 15,
  LENGTH: 44,
  HEIGHT: 8,
  EYE: 3.4,
  FOV: 58,
  /** centre of each picture */
  PORTRAIT_Y: 4.4,
  PORTRAIT_W: 2.4,
  PORTRAIT_H: 3,
  /** spacing on each wall; the right wall is offset by half a step */
  SPACING: 9.5,
  START: 4,
  END: 4,
  /** brass stanchion lines at ±x */
  ROPE_X: 4.6,
  DOOR_W: 3.6,
  DOOR_H: 5.6,
  BUST_Z: -20,
  /** skylight beams every 5 m */
  BEAM_STEP: 5,
} as const

export type PortraitSlot = {
  index: number
  slug: string
  side: 'left' | 'right'
  /** centre of the picture on the wall */
  position: [number, number, number]
  /** rotation about Y so the picture faces the room */
  rotationY: number
  /** a standing spot in the corridor in front of it (for hotspots / tours) */
  viewSpot: { x: number; z: number; yaw: number }
}

/** Alternate left/right; spacing ~9.5 m per wall, compressed if the hall has more portraits. */
export function layoutPortraits(slugs: string[]): PortraitSlot[] {
  const perWall = Math.max(1, Math.ceil(slugs.length / 2))
  const usable = HALL.LENGTH - HALL.START - HALL.END
  const spacing = Math.min(HALL.SPACING, perWall > 1 ? usable / (perWall - 0.5) : HALL.SPACING)
  const halfW = HALL.WIDTH / 2 - 0.3
  return slugs.map((slug, i) => {
    const side = i % 2 === 0 ? 'left' : 'right'
    const k = Math.floor(i / 2)
    const z = -(HALL.START + k * spacing + (side === 'right' ? spacing / 2 : 0))
    const x = side === 'left' ? -halfW : halfW
    // yaw: 0 faces −z; looking at the left wall (−x) is +π/2, right wall (+x) is −π/2
    const yaw = side === 'left' ? Math.PI / 2 : -Math.PI / 2
    return {
      index: i,
      slug,
      side,
      position: [x, HALL.PORTRAIT_Y, z],
      rotationY: side === 'left' ? Math.PI / 2 : -Math.PI / 2,
      viewSpot: { x: side === 'left' ? -HALL.ROPE_X + 1.2 : HALL.ROPE_X - 1.2, z, yaw },
    }
  })
}

export const SPAWN = { x: 0, z: -1.5, yaw: 0 }

/** Axis-aligned boxes the visitor cannot walk through: [cx, cz, halfX, halfZ]. */
export function colliders(): [number, number, number, number][] {
  const hw = HALL.WIDTH / 2
  const L = HALL.LENGTH
  const t = 0.25
  return [
    [-hw - t, -L / 2, t, L / 2 + 1], // left wall
    [hw + t, -L / 2, t, L / 2 + 1], // right wall
    [0, t, hw, t], // entrance wall
    // far wall either side of the doorway (the doorway itself is open)
    [-(hw + HALL.DOOR_W / 2) / 2, -L - t, (hw - HALL.DOOR_W / 2) / 2, t],
    [(hw + HALL.DOOR_W / 2) / 2, -L - t, (hw - HALL.DOOR_W / 2) / 2, t],
    // rope lines (keep a clear walking line, and visitors off the walls)
    [-HALL.ROPE_X, -L / 2, 0.06, (L - 4) / 2],
    [HALL.ROPE_X, -L / 2, 0.06, (L - 4) / 2],
    // central plinth and bust
    [0, HALL.BUST_Z, 0.8, 0.8],
  ]
}

/** Is a point inside any collider (with a body radius)? Used for the URL position guard. */
export function blocked(x: number, z: number, r = 0.35): boolean {
  return colliders().some(([cx, cz, hx, hz]) => Math.abs(x - cx) < hx + r && Math.abs(z - cz) < hz + r)
}

export function parsePos(v: string | null): { x: number; z: number; yaw: number } | null {
  if (!v) return null
  const [x, z, yaw] = v.split(',').map(Number)
  if (![x, z, yaw].every(Number.isFinite)) return null
  if (Math.abs(x) > HALL.WIDTH / 2 || z > 0 || z < -HALL.LENGTH) return null
  if (blocked(x, z)) return null
  return { x, z, yaw }
}

export const formatPos = (x: number, z: number, yaw: number) => `${x.toFixed(2)},${z.toFixed(2)},${yaw.toFixed(2)}`
