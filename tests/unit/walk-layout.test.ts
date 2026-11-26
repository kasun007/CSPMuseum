import { describe, expect, it } from 'vitest'
import { buildTour, caseSlots, collide, formatPos, hallAt, parsePos, portraitSlots, resumeTour, WALK } from '@/three/scenes/walkLayout'

const halls = [['thales', 'socrates', 'plato', 'aristotle'], ['augustine', 'aquinas']]
const portraits = portraitSlots(halls)
const cases = caseSlots([{ slug: 'republic', hall: 0, beside: 'plato' }, { slug: 'summa', hall: 1, beside: 'aquinas' }, { slug: 'lost', hall: 1, beside: 'nobody' }], portraits)

describe('walkthrough layout', () => {
  it('alternates portraits left then right, from 6 m to 36 m into each hall', () => {
    expect(portraits.map((p) => p.side)).toEqual([-1, 1, -1, 1, -1, 1])
    expect(portraits[0].z).toBeCloseTo(-6)
    expect(portraits[3].z).toBeCloseTo(-36)
    expect(portraits[4].z).toBeCloseTo(-WALK.L - 6)
    expect(portraits[4].hall).toBe(1)
  })
  it('puts a case across the gallery from its portrait and skips unknown portraits', () => {
    expect(cases).toHaveLength(2)
    const plato = portraits[2]
    expect(cases[0]).toMatchObject({ after: plato.index, z: plato.z, x: -plato.side * WALK.CASE_X })
  })
  it('the guided walk visits every portrait and case, in order, then ends', () => {
    const q = buildTour(2, portraits, cases)
    const looks = q.filter((j) => j.t === 'look')
    expect(looks.filter((j) => j.portrait !== undefined).map((j) => j.portrait)).toEqual([0, 1, 2, 3, 4, 5])
    expect(looks.filter((j) => j.book !== undefined)).toHaveLength(2)
    expect(q.at(-1)).toEqual({ t: 'end' })
    // can start from a later hall
    expect(buildTour(2, portraits, cases, 1).some((j) => j.t === 'look' && j.portrait === 0)).toBe(false)
  })
  it('resuming drops what is already behind the visitor', () => {
    const q = resumeTour(buildTour(2, portraits, cases), -20, portraits, cases)
    expect(q[0].t).toBe('walk')
    expect(q.some((j) => j.t === 'look' && j.portrait === 0)).toBe(false)
    expect(q.some((j) => j.t === 'look' && j.portrait === 2)).toBe(true)
  })
  it('walls stop the visitor except at the doorway', () => {
    expect(collide({ x: 99, z: -10 }, 2, [], []).x).toBeCloseTo(WALK.HW - 0.9)
    const wall = collide({ x: 4, z: -WALK.L + 0.1 }, 2, [], [])
    expect(Math.abs(wall.z + WALK.L)).toBeCloseTo(0.7)
    expect(collide({ x: 0, z: -WALK.L }, 2, [], []).z).toBe(-WALK.L)
    const c = collide({ x: cases[0].x, z: cases[0].z }, 2, cases, [])
    expect(Math.hypot(c.x - cases[0].x, c.z - cases[0].z)).toBeCloseTo(1.05)
  })
  it('knows which hall a point is in', () => {
    expect(hallAt(-1, 7)).toBe(0)
    expect(hallAt(-WALK.L - 1, 7)).toBe(1)
    expect(hallAt(-999, 7)).toBe(6)
  })
  it('round-trips a hall-relative URL position and rejects bad ones', () => {
    const v = formatPos(1.234, -WALK.L * 2 - 12.5, 0.3, 2)
    expect(v).toBe('1.23,-12.50,0.30')
    expect(parsePos(v, 2)).toEqual({ x: 1.23, z: -WALK.L * 2 - 12.5, yaw: 0.3 })
    expect(parsePos('99,-5,0', 0)).toBeNull()
    expect(parsePos('0,5,0', 0)).toBeNull()
    expect(parsePos('nonsense', 0)).toBeNull()
  })
})
