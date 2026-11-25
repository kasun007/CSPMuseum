import { describe, expect, it } from 'vitest'
import { missingKeys, withFallback } from '@/i18n/messages'

describe('message fallback', () => {
  const en = { a: 'A', nested: { b: 'B', c: 'C' } }
  it('falls back to English for missing or empty Sinhala strings', () => {
    expect(withFallback(en, { nested: { b: 'බ', c: '' } })).toEqual({ a: 'A', nested: { b: 'බ', c: 'C' } })
  })
  it('lists missing keys', () => {
    expect(missingKeys(en, { nested: { b: 'බ' } })).toEqual(['a', 'nested.c'])
  })
})
