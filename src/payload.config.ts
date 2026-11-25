import { postgresAdapter } from '@payloadcms/db-postgres'
import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildConfig } from 'payload'
import { Courses, Events, Publications } from './cms/collections/Csp'
import { Media } from './cms/collections/Media'
import { Books, Halls, Tours } from './cms/collections/Museum'
import { Periods } from './cms/collections/Periods'
import { Philosophers } from './cms/collections/Philosophers'
import { Concepts, GlossaryTerms, Links, Movements, Videos } from './cms/collections/Taxonomy'
import { Users } from './cms/collections/Users'
import { SiteSettings } from './cms/globals'
import { withRevalidation } from './cms/hooks'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const url = process.env.DATABASE_URL ?? ''

/** Postgres (Supabase) when DATABASE_URL is a postgres URL; otherwise a local SQLite file. */
const db = /^postgres(ql)?:/.test(url)
  ? postgresAdapter({ pool: { connectionString: url } })
  : sqliteAdapter({ client: { url: url || `file:${path.resolve(dirname, '../data/csp.db')}` } })

const secret = process.env.PAYLOAD_SECRET
if (!secret && process.env.NODE_ENV === 'production' && !process.env.CI) {
  console.warn('[payload] PAYLOAD_SECRET is not set. Set it in .env before deploying.')
}

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: { baseDir: path.resolve(dirname) },
    meta: { titleSuffix: ' · CSP Museum admin' },
  },
  collections: [
    withRevalidation(Periods),
    withRevalidation(Philosophers),
    withRevalidation(Movements),
    withRevalidation(Concepts),
    withRevalidation(GlossaryTerms),
    withRevalidation(Links),
    withRevalidation(Videos),
    withRevalidation(Halls),
    withRevalidation(Books),
    withRevalidation(Tours),
    withRevalidation(Publications),
    withRevalidation(Events),
    withRevalidation(Courses),
    withRevalidation(Media),
    Users,
  ],
  globals: [SiteSettings],
  localization: {
    locales: [
      { code: 'en', label: 'English' },
      { code: 'si', label: 'සිංහල' },
    ],
    defaultLocale: 'en',
    fallback: true,
  },
  editor: lexicalEditor(),
  secret: secret || 'dev-only-insecure-secret-change-me',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db,
  telemetry: false,
})
