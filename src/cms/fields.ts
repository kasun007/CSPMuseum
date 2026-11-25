import type { Field } from 'payload'

/** A list of localized strings, stored as [{ text }] rows. */
export const textList = (name: string, opts: { localized?: boolean; label?: string } = {}): Field => ({
  name,
  label: opts.label,
  type: 'array',
  localized: opts.localized ?? true,
  fields: [{ name: 'text', type: 'textarea', required: true }],
})

export const slugField: Field = {
  name: 'slug',
  type: 'text',
  required: true,
  unique: true,
  index: true,
  admin: { position: 'sidebar', description: 'Lowercase id used in URLs, e.g. "socrates".' },
}

export const readingList = (name = 'reading'): Field => ({
  name,
  type: 'array',
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'author', type: 'text' },
    { name: 'note', type: 'text', localized: true },
  ],
})

export const difficultyField: Field = {
  name: 'difficulty',
  type: 'select',
  options: [
    { label: 'Beginner', value: '1' },
    { label: 'Intermediate', value: '2' },
    { label: 'Advanced', value: '3' },
  ],
}

/** Readable by anyone; only signed-in CMS users can write. */
export const publicRead = {
  read: () => true,
}
