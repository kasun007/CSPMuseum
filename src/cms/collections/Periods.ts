import type { CollectionConfig } from 'payload'
import { difficultyField, publicRead, readingList, slugField, textList } from '../fields'

export const Periods: CollectionConfig = {
  slug: 'periods',
  labels: { singular: 'Period / module', plural: 'Periods / modules' },
  access: publicRead,
  admin: { useAsTitle: 'title', defaultColumns: ['order', 'title', 'rangeLabel'], group: 'Syllabus' },
  defaultSort: 'order',
  fields: [
    slugField,
    { name: 'order', type: 'number', required: true },
    { name: 'title', type: 'text', required: true, localized: true },
    { name: 'rangeLabel', type: 'text', localized: true },
    { type: 'row', fields: [{ name: 'start', type: 'number' }, { name: 'end', type: 'number' }] },
    difficultyField,
    { name: 'intro', type: 'textarea', localized: true },
    { name: 'background', type: 'textarea', localized: true },
    textList('questions'),
    { name: 'movements', type: 'relationship', relationTo: 'movements', hasMany: true },
    textList('objectives'),
    textList('terms'),
    {
      name: 'arguments',
      type: 'array',
      localized: true,
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'text', type: 'textarea', required: true },
      ],
    },
    {
      name: 'selfcheck',
      label: 'Self-assessment',
      type: 'array',
      localized: true,
      fields: [
        { name: 'q', label: 'Question', type: 'textarea', required: true },
        { name: 'a', label: 'Answer', type: 'textarea', required: true },
      ],
    },
    textList('discussion'),
    readingList(),
    {
      name: 'videoSearches',
      type: 'array',
      admin: { description: 'Search links (not verified pages). Shown labelled as searches.' },
      fields: [
        { name: 'label', type: 'text', required: true, localized: true },
        { name: 'url', type: 'text', required: true },
        { name: 'source', type: 'select', options: ['youtube', 'bbc', 'web'], defaultValue: 'web' },
      ],
    },
    { name: 'videos', type: 'relationship', relationTo: 'videos', hasMany: true },
  ],
}
