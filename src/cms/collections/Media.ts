import type { CollectionConfig } from 'payload'
import { publicRead } from '../fields'

/**
 * Every image needs credit, licence and source. A portrait cannot be published
 * without them, and no AI-generated image may be presented as authentic.
 */
export const Media: CollectionConfig = {
  slug: 'media',
  access: publicRead,
  admin: { group: 'Content', description: 'Portraits, covers and audio. Credit, licence and source are required for every file.' },
  upload: {
    staticDir: 'media',
    mimeTypes: ['image/*', 'audio/*'],
  },
  fields: [
    { name: 'alt', type: 'text', required: true, localized: true, admin: { description: 'Describe the image for screen readers.' } },
    { name: 'credit', type: 'text', required: true, admin: { description: 'e.g. "Photograph by …, Museum name".' } },
    { name: 'licence', type: 'text', required: true, admin: { description: 'e.g. "Public domain" or "Used with permission of …".' } },
    { name: 'sourceUrl', type: 'text', required: true, admin: { description: 'Where the image and its licence can be checked.' } },
  ],
}
