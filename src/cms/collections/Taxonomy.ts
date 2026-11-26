import type { CollectionConfig } from 'payload'
import { publicRead, slugField } from '../fields'

export const Movements: CollectionConfig = {
  slug: 'movements',
  access: publicRead,
  admin: { useAsTitle: 'name', group: 'Syllabus' },
  fields: [
    slugField,
    { name: 'name', type: 'text', required: true, localized: true },
    { name: 'period', type: 'relationship', relationTo: 'periods' },
    { name: 'span', type: 'text', localized: true },
    { name: 'description', type: 'textarea', localized: true },
  ],
}

export const Concepts: CollectionConfig = {
  slug: 'concepts',
  access: publicRead,
  admin: { useAsTitle: 'name', group: 'Syllabus' },
  fields: [
    slugField,
    { name: 'name', type: 'text', required: true, localized: true },
    { name: 'definition', type: 'textarea', localized: true },
    { name: 'philosophers', type: 'relationship', relationTo: 'philosophers', hasMany: true },
  ],
}

export const GlossaryTerms: CollectionConfig = {
  slug: 'glossary-terms',
  labels: { singular: 'Glossary term', plural: 'Glossary terms' },
  access: publicRead,
  admin: { useAsTitle: 'term', group: 'Syllabus' },
  fields: [
    slugField,
    { name: 'term', type: 'text', required: true, localized: true },
    { name: 'definition', type: 'textarea', required: true, localized: true },
  ],
}

export const Links: CollectionConfig = {
  slug: 'links',
  access: publicRead,
  admin: { useAsTitle: 'note', defaultColumns: ['from', 'to', 'kind', 'note'], group: 'Syllabus' },
  fields: [
    { name: 'key', type: 'text', unique: true, index: true, admin: { hidden: true } },
    { name: 'from', type: 'relationship', relationTo: 'philosophers', required: true },
    { name: 'to', type: 'relationship', relationTo: 'philosophers', required: true },
    {
      name: 'kind',
      type: 'select',
      required: true,
      options: [
        { label: 'Documented influence', value: 'influence' },
        { label: 'Critique or response', value: 'critique' },
        { label: 'Broad affinity', value: 'affinity' },
      ],
    },
    { name: 'note', label: 'Evidence note', type: 'text', required: true, localized: true },
  ],
}

export const Videos: CollectionConfig = {
  slug: 'videos',
  access: publicRead,
  admin: { useAsTitle: 'title', group: 'Syllabus' },
  fields: [
    slugField,
    { name: 'title', type: 'text', required: true },
    { name: 'series', type: 'text' },
    { type: 'row', fields: [{ name: 'length', type: 'text' }, { name: 'year', type: 'number' }] },
    { name: 'topic', type: 'text', localized: true },
    { name: 'description', type: 'textarea', localized: true },
    { name: 'philosophers', type: 'relationship', relationTo: 'philosophers', hasMany: true },
    {
      name: 'links',
      type: 'array',
      fields: [
        { name: 'label', type: 'text', required: true, localized: true },
        { name: 'source', type: 'text' },
        { name: 'url', type: 'text', required: true },
      ],
    },
    { name: 'relatedReading', type: 'text' },
    {
      name: 'verified',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar', description: 'Only verified videos are shown. Tick after opening every link.' },
    },
    { name: 'verifiedOn', type: 'date', admin: { position: 'sidebar' } },
    { name: 'youtubeId', label: 'YouTube video ID', type: 'text', admin: { position: 'sidebar', description: '11 characters, e.g. from youtube.com/watch?v=… — lets the video play in the Video Hall.' } },
    { name: 'published', type: 'text', admin: { position: 'sidebar', description: 'Upload date (YYYY-MM-DD).' } },
    {
      name: 'channel',
      type: 'select',
      defaultValue: 'other',
      options: [
        { label: 'Eidos by CSP', value: 'eidos' },
        { label: 'Other', value: 'other' },
      ],
      admin: { position: 'sidebar' },
    },
  ],
}
