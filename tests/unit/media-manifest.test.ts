import { describe, expect, it } from 'vitest'
import { checkManifest } from '@/lib/media-manifest'

const known = { philosophers: new Set(['kant', 'hume']), books: new Set(['critique-of-pure-reason']) }
const good = { src: 'kant.jpg', credit: 'Johann Gottlieb Becker, 1768', licence: 'Public domain', source: 'https://commons.wikimedia.org/wiki/File:Kant.jpg' }

describe('media manifest', () => {
  it('accepts a complete entry', () => {
    const r = checkManifest({ portraits: { kant: good } }, known, () => true)
    expect(r.problems).toEqual([])
    expect(r.ok).toEqual([{ kind: 'portrait', slug: 'kant', entry: good }])
  })
  it('refuses entries without credit, licence or source page', () => {
    const r = checkManifest(
      { portraits: { kant: { ...good, licence: '' }, hume: { ...good, source: '' } }, books: { 'critique-of-pure-reason': { ...good, credit: ' ' } } },
      known,
      () => true,
    )
    expect(r.ok).toEqual([])
    expect(r.problems.map((p) => p.problem)).toEqual(['licence is missing', expect.stringMatching(/^source must be/), 'credit is missing'])
  })
  it('a pending entry gives a provenance note instead of a source page, and still needs credit and licence', () => {
    const pending = { src: 'kant.jpg', credit: 'Supplied by the site owner', licence: 'Licence to be confirmed', source: 'Supplied by the site owner; source to be recorded', pending: true }
    expect(checkManifest({ portraits: { kant: pending } }, known, () => true).problems).toEqual([])
    expect(checkManifest({ portraits: { kant: { ...pending, licence: '' } } }, known, () => true).problems.map((p) => p.problem)).toEqual(['licence is missing'])
    expect(checkManifest({ portraits: { kant: { ...pending, source: '' } } }, known, () => true).problems.map((p) => p.problem)).toEqual(['a pending entry needs a provenance note in source'])
  })
  it('refuses unknown keys, missing files and non-images', () => {
    const r = checkManifest({ portraits: { plato: good, kant: { ...good, src: 'kant.pdf' }, hume: { ...good, src: 'hume.jpg' } } }, known, (f) => f !== 'hume.jpg')
    expect(r.problems.map((p) => p.problem)).toEqual(['unknown philosopher key', expect.stringMatching(/^src must be/), 'file not found: hume.jpg'])
  })
})
