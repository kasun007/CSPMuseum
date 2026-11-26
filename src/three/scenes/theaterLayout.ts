/**
 * Geometry of the Video Theatre (metres). The visitor enters through the door in the back wall
 * (z ≈ 0) onto a landing, walks down the centre aisle of a raked auditorium and sits facing the
 * screen at the far end (−z). Pure functions, unit-tested.
 */
export const TH = {
  HW: 9,
  ROWS: 8,
  ROW_STEP: 1.15,
  RISE: 0.3,
  /** centre z of the front row */
  FRONT_Z: -12,
  /** centre aisle half-width */
  AISLE: 1.2,
  SEATS_PER_SIDE: 6,
  SEAT_PITCH: 0.62,
  /** x of the first seat beside the aisle */
  SEAT_X0: 1.55,
  BACK_Z: 0.8,
  STAGE_FRONT: -21.6,
  SCREEN: { w: 12, h: 6.75, y: 5.1, z: -25.6 },
  ENTRY: { x: 0, z: -0.4 },
} as const

export const rowZ = (r: number) => TH.FRONT_Z + r * TH.ROW_STEP
/** each row's tread is centred a little in front of its seats, so the legroom walkway is on the same step */
export const TREAD_OFFSET = -0.275
export const treadZ = (r: number) => rowZ(r) + TREAD_OFFSET
/** front edge of the entrance landing */
export const LANDING_Z = treadZ(TH.ROWS - 1) + TH.ROW_STEP / 2
export const LANDING_Y = TH.ROWS * TH.RISE
/** front edge of the front row's tread */
export const FLAT_Z = treadZ(0) - TH.ROW_STEP / 2

/** Floor height under a point: flat by the stage, one tread per row, the landing at the back. */
export function floorY(z: number): number {
  if (z >= LANDING_Z) return LANDING_Y
  if (z <= FLAT_Z) return 0
  const r = Math.round((z - treadZ(0)) / TH.ROW_STEP)
  return Math.max(0, Math.min(TH.ROWS - 1, r)) * TH.RISE
}

export type Seat = { index: number; row: number; side: -1 | 1; k: number; x: number; y: number; z: number }

/** All seats; index order is row by row, left block then right block, outward from the aisle. */
export const SEATS: Seat[] = (() => {
  const out: Seat[] = []
  for (let row = 0; row < TH.ROWS; row++)
    for (const side of [-1, 1] as const)
      for (let k = 0; k < TH.SEATS_PER_SIDE; k++)
        out.push({ index: out.length, row, side, k, x: side * (TH.SEAT_X0 + k * TH.SEAT_PITCH), y: row * TH.RISE, z: rowZ(row) })
  return out
})()

/** Seats taken by the (generic) audience, so the room is not empty; never offered to the visitor. */
export const AUDIENCE = [
  SEATS.find((s) => s.row === 1 && s.side === 1 && s.k === 2)!.index,
  SEATS.find((s) => s.row === 2 && s.side === -1 && s.k === 3)!.index,
  SEATS.find((s) => s.row === 4 && s.side === 1 && s.k === 0)!.index,
  SEATS.find((s) => s.row === 5 && s.side === -1 && s.k === 1)!.index,
  SEATS.find((s) => s.row === 6 && s.side === 1 && s.k === 4)!.index,
]

/** The seat offered by "Take a seat": fourth row, beside the aisle on the left — a good view of the screen. */
export const BEST_SEAT = SEATS.find((s) => s.row === 3 && s.side === -1 && s.k === 0)!.index

/** z of the walkway in front of a row's seats (between them and the seat backs of the row ahead). */
export const walkwayZ = (row: number) => rowZ(row) - 0.58

/** Can the visitor (radius ≈ 0.2 m) stand here? Seats, walls, the stage and the back wall block. */
export function blocked(x: number, z: number): boolean {
  if (Math.abs(x) > TH.HW - 0.6 || z > TH.BACK_Z - 0.5 || z < TH.STAGE_FRONT + 0.4) return true
  if (Math.abs(x) < TH.AISLE - 0.2) return false
  for (let r = 0; r < TH.ROWS; r++) {
    const z0 = rowZ(r)
    if (z > z0 - 0.34 && z < z0 + 0.5 && Math.abs(x) < TH.SEAT_X0 + (TH.SEATS_PER_SIDE - 0.5) * TH.SEAT_PITCH + 0.2) return true
  }
  return false
}

/** The seat whose walkway spot is nearest the visitor, if within reach (for E / "Sit here"). */
export function nearestSeat(x: number, z: number, reach = 1): number | null {
  let best: number | null = null
  let d = reach
  for (const s of SEATS) {
    if (AUDIENCE.includes(s.index)) continue
    const dd = Math.hypot(s.x - x, walkwayZ(s.row) - z)
    if (dd < d) {
      d = dd
      best = s.index
    }
  }
  return best
}

/**
 * Waypoints from (x, z) to stand in front of a seat: to the aisle, along the aisle to the seat's row,
 * then along the row. The caller then turns to face the screen and sits back into the seat.
 */
export function pathToSeat(x: number, z: number, seat: number): { x: number; z: number }[] {
  const s = SEATS[seat]
  const wz = walkwayZ(s.row)
  const pts: { x: number; z: number }[] = []
  const onRow = Math.abs(z - wz) < 0.25
  if (!onRow) {
    if (Math.abs(x) > TH.AISLE - 0.4) {
      // leave a row walkway (or the landing) towards the aisle first
      pts.push({ x: 0, z })
    }
    pts.push({ x: 0, z: wz })
  }
  pts.push({ x: s.x, z: wz })
  return pts
}
