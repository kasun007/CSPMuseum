import { describe, expect, it } from 'vitest'
import { stripLocale, switchLocalePath } from '@/lib/locale-path'

describe('switchLocalePath', () => {
  it('swaps the locale segment and keeps the rest of the path', () => {
    expect(switchLocalePath('/en/philosophers/socrates', 'si')).toBe('/si/philosophers/socrates')
    expect(switchLocalePath('/si/syllabus/ancient', 'en')).toBe('/en/syllabus/ancient')
  })
  it('keeps query string and hash (museum position)', () => {
    expect(switchLocalePath('/en/museum/hall-1?pos=1.5,-3,0.2#x', 'si')).toBe(
      '/si/museum/hall-1?pos=1.5,-3,0.2#x',
    )
  })
  it('handles the home page and paths without a locale', () => {
    expect(switchLocalePath('/en', 'si')).toBe('/si')
    expect(switchLocalePath('/', 'si')).toBe('/si')
    expect(switchLocalePath('/timeline', 'en')).toBe('/en/timeline')
  })
  it('does not strip a segment that only looks like a locale prefix', () => {
    expect(switchLocalePath('/english/page', 'si')).toBe('/si/english/page')
  })
})

describe('stripLocale', () => {
  it('removes the locale', () => {
    expect(stripLocale('/si/syllabus')).toBe('/syllabus')
    expect(stripLocale('/en')).toBe('/')
  })
})
