import type { CollectionConfig, Validate } from 'payload'
import { difficultyField, publicRead, readingList, slugField, textList } from '../fields'

/** A portrait may only be attached if its Media record has a credit and a licence. */
const portraitHasLicence: Validate = async (value, { req }) => {
  if (!value) return true
  const id = typeof value === 'object' && value !== null && 'id' in value ? (value as { id: number | string }).id : value
  try {
    const media = await req.payload.findByID({ collection: 'media', id: id as string, depth: 0, req })
    if (!media?.credit?.trim() || !media?.licence?.trim()) {
      return 'This image has no credit or licence. Add both to the media item before using it as a portrait.'
    }
  } catch {
    return 'Portrait image not found.'
  }
  return true
}

export const Philosophers: CollectionConfig = {
  slug: 'philosophers',
  access: publicRead,
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'datesLabel', 'period', 'hall', 'profiled'], group: 'Syllabus' },
  fields: [
    slugField,
    {
      name: 'profiled',
      type: 'checkbox',
      defaultValue: true,
      admin: { position: 'sidebar', description: 'Untick for name-only records awaiting a profile ("To be added").' },
    },
    {
      name: 'cspConfirmed',
      label: 'CSP-affiliated (confirmed by CSP)',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar', description: 'Only tick when CSP has confirmed the affiliation.' },
    },
    { name: 'name', type: 'text', required: true, localized: true },
    { name: 'fullName', type: 'text', localized: true },
    {
      type: 'row',
      fields: [
        { name: 'born', type: 'number', admin: { description: 'Year; negative for BCE.' } },
        { name: 'died', type: 'number', admin: { description: 'Empty for living thinkers.' } },
        { name: 'datesLabel', type: 'text', localized: true, admin: { description: 'As shown, e.g. "c. 470 – 399 BCE" or "b. 1956".' } },
      ],
    },
    { name: 'period', type: 'relationship', relationTo: 'periods' },
    { name: 'hall', type: 'relationship', relationTo: 'halls' },
    { name: 'place', type: 'text', localized: true },
    { name: 'schools', type: 'relationship', relationTo: 'movements', hasMany: true },
    difficultyField,
    { name: 'bio', type: 'textarea', localized: true },
    textList('contributions'),
    textList('concepts'),
    {
      name: 'works',
      type: 'array',
      fields: [
        { name: 'title', type: 'text', required: true, localized: true },
        { name: 'year', type: 'text' },
      ],
    },
    { name: 'criticisms', type: 'textarea', localized: true },
    { name: 'understand', label: 'Understand their philosophy (plain language)', type: 'textarea', localized: true },
    readingList(),
    { name: 'referenceUrl', type: 'text' },
    { name: 'note', type: 'textarea', localized: true, admin: { description: 'Short note for reference-only records.' } },
    {
      name: 'portrait',
      type: 'upload',
      relationTo: 'media',
      validate: portraitHasLicence,
      admin: { description: 'Licensed image only. Leave empty to show the labelled stand-in.' },
    },
  ],
}
