import type { GlobalConfig } from 'payload'

export const SiteSettings: GlobalConfig = {
  slug: 'site',
  label: 'Site settings',
  access: { read: () => true },
  admin: { group: 'Admin' },
  fields: [
    {
      name: 'sources',
      label: 'Content sources',
      type: 'array',
      fields: [
        { name: 'title', type: 'text', required: true },
        { name: 'url', type: 'text', required: true },
      ],
    },
  ],
}
