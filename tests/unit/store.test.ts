import { describe, expect, it } from 'vitest'
import { createStore } from '@/lib/store'
import { seed } from './seed-fixture'

const store = createStore(seed)

describe('content store', () => {
  it('getPeriod / neighbours', () => {
    expect(store.period('ancient')?.title).toBe('Ancient Philosophy')
    expect(store.periodNeighbours('ancient').prev).toBeNull()
    expect(store.periodNeighbours('ancient').next?.slug).toBe('medieval')
    expect(store.periodNeighbours('contemporary').next).toBeNull()
  })
  it('getPhilosopher and hallOf', () => {
    expect(store.philosopher('socrates')?.datesLabel).toBe('c. 470 – 399 BCE')
    expect(store.hallOf('socrates')?.number).toBe(1)
    expect(store.hallOf('kant')?.number).toBe(3)
    expect(store.philosopher('nobody')).toBeNull()
  })
  it('getLinksFor and related with kinds', () => {
    const rel = store.related('kant')
    expect(rel.length).toBeGreaterThan(0)
    expect(rel.every((r) => ['influence', 'critique', 'affinity'].includes(r.kind))).toBe(true)
    expect(rel.some((r) => r.philosopher.slug === 'hume')).toBe(true)
  })
  it('philosophers are in study order', () => {
    const list = store.philosophers()
    expect(list[0].slug).toBe('thales')
    const order = list.map((p) => store.period(p.period ?? '')?.order ?? 99)
    expect([...order].sort((a, b) => a - b)).toEqual(order)
  })
  it('next hall follows the main loop only', () => {
    expect(store.nextHall('hall-1')?.slug).toBe('hall-2')
    expect(store.nextHall('hall-7')).toBeNull()
    expect(store.nextHall('hall-8')).toBeNull()
  })
  it('getBooks, getTours', () => {
    expect(store.books().map((b) => b.slug)).toContain('critique-of-pure-reason')
    expect(store.booksBy('kant')).toHaveLength(1)
    expect(store.tours()[0].slug).toBe('ancient-greek')
    expect(store.tours()).toHaveLength(9)
  })
  it('videos are verified only', () => {
    expect(store.videosFor('plato').length).toBeGreaterThan(0)
    expect(store.videos().every((v) => v.verified)).toBe(true)
  })
  it('unit number within module', () => {
    expect(store.unitNumber('thales')).toBe(1)
  })
})
