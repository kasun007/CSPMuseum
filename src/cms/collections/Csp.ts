import type { CollectionConfig } from 'payload'
import { publicRead, slugField } from '../fields'

export const Publications: CollectionConfig = {
  slug: 'publications',
  access: publicRead,
  admin: { useAsTitle: 'title', group: 'CSP', description: "CSP's own books." },
  defaultSort: 'order',
  fields: [
    slugField,
    { name: 'order', type: 'number' },
    { name: 'title', type: 'text', required: true, localized: true },
    { name: 'authors', type: 'text', localized: true },
    { name: 'price', type: 'text' },
    { name: 'launchDate', type: 'date' },
    { name: 'cover', type: 'upload', relationTo: 'media' },
    { name: 'url', type: 'text' },
  ],
}

export const Events: CollectionConfig = {
  slug: 'events',
  access: publicRead,
  admin: { useAsTitle: 'title', group: 'CSP' },
  defaultSort: '-date',
  fields: [
    slugField,
    { name: 'date', type: 'date', required: true },
    { name: 'title', type: 'text', required: true, localized: true },
    { name: 'line', type: 'text', localized: true },
  ],
}

export const Courses: CollectionConfig = {
  slug: 'courses',
  access: publicRead,
  admin: { useAsTitle: 'title', group: 'CSP' },
  fields: [
    slugField,
    { name: 'title', type: 'text', required: true, localized: true },
    { name: 'short', label: 'Short title', type: 'text', localized: true },
    { name: 'duration', type: 'text', localized: true },
    { name: 'url', type: 'text' },
  ],
}
