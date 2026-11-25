import { describe, expect, it } from 'vitest'
import { parseQuality, prefers2D, qualityFromTier } from '@/three/quality'
import { timeToUnit, yearLabel } from '@/lib/timescale'

describe('quality tiers', () => {
  it('maps GPU tier and device to a quality', () => {
    expect(qualityFromTier(3, false, 1600)).toBe('full')
    expect(qualityFromTier(2, false, 1600)).toBe('simplified')
    expect(qualityFromTier(3, true, 900)).toBe('simplified')
    expect(qualityFromTier(3, true, 400)).toBe('light')
    expect(qualityFromTier(1, false, 1600)).toBe('light')
  })
  it('parses overrides', () => {
    expect(parseQuality('light')).toBe('light')
    expect(parseQuality('ultra')).toBeNull()
  })
  it('defaults to 2D on phones and in light mode', () => {
    expect(prefers2D('full', 500)).toBe(true)
    expect(prefers2D('light', 1600)).toBe(true)
    expect(prefers2D('full', 1600)).toBe(false)
  })
})

describe('time scale', () => {
  it('is monotonic and bounded', () => {
    let last = -1
    for (let y = -700; y <= 2050; y += 25) {
      const x = timeToUnit(y)
      expect(x).toBeGreaterThanOrEqual(last)
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThanOrEqual(1)
      last = x
    }
  })
  it('labels BCE years', () => {
    expect(yearLabel(-470)).toBe('470 BCE')
    expect(yearLabel(1724)).toBe('1724')
  })
})
