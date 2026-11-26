import { describe, expect, it } from 'vitest'
import { blocked, formatPos, HALL, layoutPortraits, parsePos, SPAWN } from '@/three/scenes/hallLayout'

describe('hall layout', () => {
  it('alternates portraits on both walls, in order, about 9.5 m apart', () => {
    const slots = layoutPortraits(['a', 'b', 'c', 'd', 'e', 'f'])
    expect(slots.map((s) => s.side)).toEqual(['left', 'right', 'left', 'right', 'left', 'right'])
    expect(slots[2].position[2] - slots[0].position[2]).toBeCloseTo(-HALL.SPACING)
    for (let i = 1; i < slots.length; i++) expect(slots[i].position[2]).toBeLessThan(slots[i - 1].position[2])
  })
  it('fits ten portraits inside the hall', () => {
    const slots = layoutPortraits(Array.from({ length: 10 }, (_, i) => `p${i}`))
    for (const s of slots) {
      expect(s.position[2]).toBeLessThan(-HALL.START + 0.01)
      expect(s.position[2]).toBeGreaterThan(-HALL.LENGTH + HALL.END - 0.01)
    }
  })
  it('spawn and view spots are walkable', () => {
    expect(blocked(SPAWN.x, SPAWN.z)).toBe(false)
    for (const s of layoutPortraits(['a', 'b', 'c', 'd'])) expect(blocked(s.viewSpot.x, s.viewSpot.z)).toBe(false)
  })
  it('walls, ropes and the plinth block movement', () => {
    expect(blocked(-HALL.WIDTH / 2, -10)).toBe(true)
    expect(blocked(HALL.ROPE_X, -20)).toBe(true)
    expect(blocked(0, HALL.BUST_Z)).toBe(true)
    expect(blocked(0, -HALL.LENGTH)).toBe(false) // doorway is open
  })
  it('round-trips a URL position and rejects bad ones', () => {
    const v = formatPos(1.234, -12.5, 0.3)
    expect(parsePos(v)).toEqual({ x: 1.23, z: -12.5, yaw: 0.3 })
    expect(parsePos('99,0,0')).toBeNull()
    expect(parsePos(`0,${HALL.BUST_Z},0`)).toBeNull()
    expect(parsePos('nonsense')).toBeNull()
  })
})
