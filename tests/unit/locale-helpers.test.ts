import { describe, expect, it } from 'vitest'
import { mentions, splitAround, splitHl } from '@/lib/locale'
import { fractionDone } from '@/lib/progress-keys'

describe('heading helpers', () => {
  it('splitHl takes the last word', () => {
    expect(splitHl('Ancient philosophy')).toEqual({ before: 'Ancient', hl: 'philosophy' })
    expect(splitHl('Kant')).toEqual({ before: '', hl: 'Kant' })
  })
  it('splitAround highlights the name inside the full name', () => {
    expect(splitAround('Socrates of Athens', 'Socrates')).toEqual({ before: '', hl: 'Socrates', after: ' of Athens' })
    expect(splitAround('Immanuel Kant', 'Kant')).toEqual({ before: 'Immanuel', hl: 'Kant', after: '' })
  })
  it('mentions matches surnames on word boundaries', () => {
    expect(mentions("Parmenides against change", 'Parmenides')).toBe(true)
    expect(mentions('Platonism', 'Plato')).toBe(true)
    expect(mentions('Aristotle on substance', 'Plato')).toBe(false)
  })
})

describe('progress', () => {
  it('fractionDone', () => {
    expect(fractionDone({ a: 'x' }, ['a', 'b'])).toBe(0.5)
    expect(fractionDone({}, [])).toBe(0)
  })
})
