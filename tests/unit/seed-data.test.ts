import { describe, expect, it } from 'vitest'
import { referenceUrl, searchUrl, slugify } from '@/lib/seed-data'
import { seed } from './seed-fixture'

describe('seed transform', () => {
  it('has 46 profiled philosophers plus name-only records', () => {
    expect(seed.philosophers.filter((p) => p.profiled)).toHaveLength(46)
    const nameOnly = seed.philosophers.filter((p) => !p.profiled).map((p) => p.slug)
    expect(nameOnly).toEqual(expect.arrayContaining(['saussure', 'levi-strauss', 'badiou', 'meillassoux', 'harman']))
  })
  it('leaves every name-only field empty (shown as "To be added")', () => {
    const badiou = seed.philosophers.find((p) => p.slug === 'badiou')!
    expect(badiou.bio).toBe('')
    expect(badiou.works).toEqual([])
    expect(badiou.datesLabel).toBe('')
    expect(badiou.born).toBeNull()
  })
  it('has 7 periods, 82 links, 10 + 15 Eidos videos, 11 halls, 9 tours, 16 books', () => {
    expect(seed.periods).toHaveLength(7)
    expect(seed.links).toHaveLength(82)
    expect(seed.videos.filter((v) => v.channel === 'other')).toHaveLength(10)
    expect(seed.videos.filter((v) => v.channel === 'eidos')).toHaveLength(15)
    expect(seed.halls).toHaveLength(11)
    expect(seed.tours).toHaveLength(9)
    expect(seed.books).toHaveLength(16)
  })
  it('every link and hall points to a known philosopher', () => {
    const ids = new Set(seed.philosophers.map((p) => p.slug))
    for (const l of seed.links) {
      expect(ids.has(l.from), l.from).toBe(true)
      expect(ids.has(l.to), l.to).toBe(true)
    }
    for (const h of seed.halls) for (const p of h.philosophers) expect(ids.has(p), p).toBe(true)
  })
  it('places the minimum philosophers from the requirements in halls 1–7', () => {
    const hall = (n: number) => seed.halls.find((h) => h.number === n)!.philosophers
    expect(hall(1)).toEqual(expect.arrayContaining(['thales', 'socrates', 'plato', 'aristotle', 'heraclitus', 'parmenides', 'epicurus']))
    expect(hall(6)).toEqual(expect.arrayContaining(['saussure', 'levi-strauss', 'foucault', 'derrida', 'deleuze', 'lacan']))
    expect(hall(7)).toEqual(expect.arrayContaining(['badiou', 'meillassoux', 'harman', 'zizek', 'butler']))
    for (const n of [8, 9, 10, 11]) expect(hall(n)).toEqual([])
  })
  it('hangs portraits in the approved walkthrough order', () => {
    const hall = (n: number) => seed.halls.find((h) => h.number === n)!.philosophers
    expect(hall(1)).toEqual(['thales', 'socrates', 'plato', 'aristotle', 'heraclitus', 'parmenides', 'epicurus'])
    expect(hall(6).slice(0, 2)).toEqual(['saussure', 'levi-strauss'])
  })
  it('places every book in a hall, opposite a portrait in that hall', () => {
    for (const b of seed.books) {
      const h = seed.halls.find((x) => x.slug === b.hall)
      expect(h, b.slug).toBeTruthy()
      expect(h!.philosophers, b.slug).toContain(b.beside)
    }
  })
  it('never invents legal-text links or book summaries', () => {
    for (const b of seed.books) {
      expect(b.legalTexts).toEqual([])
      expect(b.background).toBe('')
    }
  })
  it('no philosopher is CSP-affiliated by default', () => {
    expect(seed.philosophers.some((p) => p.cspConfirmed)).toBe(false)
  })
  it('no seeded portrait exists (stand-ins until licensed images are entered)', () => {
    expect(seed.philosophers.every((p) => p.portrait === null)).toBe(true)
  })
})

describe('seed helpers', () => {
  it('slugify', () => expect(slugify('A priori / a posteriori')).toBe('a-priori-a-posteriori'))
  it('referenceUrl', () => {
    expect(referenceUrl('socrates')).toBe('https://plato.stanford.edu/entries/socrates/')
    expect(referenceUrl('wiki:Ferdinand_de_Saussure')).toBe('https://en.wikipedia.org/wiki/Ferdinand_de_Saussure')
    expect(referenceUrl()).toBeNull()
  })
  it('searchUrl labels searches by source', () => {
    expect(searchUrl({ q: 'kant lecture' })).toEqual({ url: 'https://www.youtube.com/results?search_query=kant%20lecture', source: 'youtube' })
    expect(searchUrl({ bbc: 'In Our Time' }).source).toBe('bbc')
  })
  it('Eidos videos are playable YouTube uploads; other videos play only if they link to YouTube', () => {
    for (const v of seed.videos.filter((x) => x.channel === 'eidos')) {
      expect(v.youtubeId).toMatch(/^[A-Za-z0-9_-]{11}$/)
      expect(v.links[0].url).toBe(`https://www.youtube.com/watch?v=${v.youtubeId}`)
    }
    const sandel = seed.videos.find((v) => v.slug === 'sandel-justice-1')!
    expect(sandel.youtubeId).toMatch(/^[A-Za-z0-9_-]{11}$/)
    expect(seed.videos.find((v) => v.slug === 'magee-burnyeat-plato')!.youtubeId).toBeNull()
  })
})
