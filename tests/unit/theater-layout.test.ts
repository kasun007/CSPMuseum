import { describe, expect, it } from 'vitest'
import { AUDIENCE, BEST_SEAT, blocked, floorY, LANDING_Y, nearestSeat, pathToSeat, rowZ, SEATS, TH, walkwayZ } from '@/three/scenes/theaterLayout'

describe('theatre layout', () => {
  it('has 96 seats on rising rows', () => {
    expect(SEATS).toHaveLength(TH.ROWS * 2 * TH.SEATS_PER_SIDE)
    for (const s of SEATS) expect(floorY(s.z)).toBeCloseTo(s.y)
  })
  it('each row walkway is on that row’s own step and free to walk', () => {
    for (let r = 0; r < TH.ROWS; r++) {
      expect(floorY(walkwayZ(r))).toBeCloseTo(r * TH.RISE)
      for (const x of [-5, -2, 2, 5]) expect(blocked(x, walkwayZ(r))).toBe(false)
    }
  })
  it('seats, walls and the stage block; the aisle and entrance do not', () => {
    expect(blocked(SEATS[0].x, SEATS[0].z)).toBe(true)
    expect(blocked(0, rowZ(3))).toBe(false)
    expect(blocked(TH.ENTRY.x, TH.ENTRY.z)).toBe(false)
    expect(floorY(TH.ENTRY.z)).toBe(LANDING_Y)
    expect(blocked(0, -23)).toBe(true)
    expect(blocked(TH.HW, -5)).toBe(true)
  })
  it('a path from the entrance to the best seat only crosses free floor', () => {
    const pts = [TH.ENTRY, ...pathToSeat(TH.ENTRY.x, TH.ENTRY.z, BEST_SEAT)]
    for (let i = 1; i < pts.length; i++)
      for (let t = 0; t <= 1; t += 0.05) expect(blocked(pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t, pts[i - 1].z + (pts[i].z - pts[i - 1].z) * t)).toBe(false)
    const last = pts[pts.length - 1]
    expect(last.x).toBeCloseTo(SEATS[BEST_SEAT].x)
  })
  it('audience seats are never offered', () => {
    for (const a of AUDIENCE) expect(nearestSeat(SEATS[a].x, walkwayZ(SEATS[a].row), 0.1)).toBeNull()
    expect(AUDIENCE).not.toContain(BEST_SEAT)
  })
})
