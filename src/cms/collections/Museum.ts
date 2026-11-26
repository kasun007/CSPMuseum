import type { CollectionConfig } from 'payload'
import { publicRead, slugField } from '../fields'

export const Halls: CollectionConfig = {
  slug: 'halls',
  access: publicRead,
  admin: { useAsTitle: 'title', defaultColumns: ['number', 'title', 'wing'], group: 'Museum' },
  defaultSort: 'number',
  fields: [
    slugField,
    { name: 'number', type: 'number', required: true },
    { name: 'title', type: 'text', required: true, localized: true },
    { name: 'rangeLabel', type: 'text', localized: true },
    { name: 'periods', type: 'relationship', relationTo: 'periods', hasMany: true },
    {
      name: 'philosophers',
      type: 'relationship',
      relationTo: 'philosophers',
      hasMany: true,
      admin: { description: 'Portraits in walking order.' },
    },
    { name: 'wing', type: 'select', options: ['main', 'world'], defaultValue: 'main', required: true },
  ],
}

export const Books: CollectionConfig = {
  slug: 'books',
  access: publicRead,
  admin: { useAsTitle: 'title', group: 'Museum' },
  fields: [
    slugField,
    { name: 'title', type: 'text', required: true, localized: true },
    { name: 'author', type: 'relationship', relationTo: 'philosophers' },
    { name: 'authorText', label: 'Author (if not a philosopher in the museum)', type: 'text' },
    {
      name: 'shelf',
      type: 'select',
      defaultValue: 'primary',
      options: [
        { label: 'Primary text', value: 'primary' },
        { label: 'Further reading', value: 'further' },
      ],
    },
    { name: 'firstPublished', type: 'text' },
    { name: 'cspEdition', label: 'CSP edition', type: 'checkbox', defaultValue: false },
    { name: 'background', type: 'textarea', localized: true },
    { name: 'arguments', type: 'textarea', localized: true },
    { name: 'importance', type: 'textarea', localized: true },
    { name: 'related', type: 'relationship', relationTo: 'philosophers', hasMany: true },
    { name: 'introductions', type: 'array', fields: [{ name: 'text', type: 'text', required: true }] },
    {
      name: 'legalTexts',
      type: 'array',
      admin: { description: 'Links to legally accessible original texts, with their licence.' },
      fields: [
        { name: 'label', type: 'text', required: true },
        { name: 'url', type: 'text', required: true },
        { name: 'licence', type: 'text', required: true },
      ],
    },
    { name: 'cover', type: 'upload', relationTo: 'media' },
    { name: 'standInColour', type: 'text', admin: { description: 'Background of the typographic stand-in cover shown until a licensed cover is uploaded (hex).' } },
    { name: 'caption', type: 'textarea', localized: true, admin: { description: 'One line shown on the display case in the hall.' } },
    { name: 'hall', type: 'relationship', relationTo: 'halls', admin: { description: 'Hall whose display cases show this book.' } },
    { name: 'beside', type: 'relationship', relationTo: 'philosophers', admin: { description: 'The case stands opposite this portrait.' } },
  ],
}

export const Tours: CollectionConfig = {
  slug: 'tours',
  access: publicRead,
  admin: { useAsTitle: 'title', group: 'Museum' },
  defaultSort: 'order',
  fields: [
    slugField,
    { name: 'order', type: 'number' },
    { name: 'title', type: 'text', required: true, localized: true },
    { name: 'durationLabel', type: 'text', localized: true },
    { name: 'draft', type: 'checkbox', defaultValue: true, admin: { description: 'Untick once CSP has reviewed the route.' } },
    {
      name: 'stops',
      type: 'array',
      fields: [
        { name: 'hall', type: 'relationship', relationTo: 'halls', required: true },
        { name: 'philosopher', type: 'relationship', relationTo: 'philosophers' },
        { name: 'book', type: 'relationship', relationTo: 'books' },
        { name: 'narration', type: 'textarea', localized: true },
        { name: 'audio', type: 'upload', relationTo: 'media' },
      ],
    },
  ],
}
