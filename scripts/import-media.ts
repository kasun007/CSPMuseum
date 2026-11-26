/**
 * Loads CSP-cleared portraits and book covers into Payload.
 *
 *   1. Put the image files in data/portraits/ (e.g. data/portraits/kant.jpg).
 *   2. List each one in data/portraits/media.json with credit, licence and source page.
 *   3. pnpm portraits --check   (validate only)   ·   pnpm portraits   (upload and link)
 *
 * Nothing is fetched from the internet and nothing is guessed: an entry without a credit,
 * a licence or a source page is refused, and the CMS refuses it again on save.
 * Run it again after editing media.json; it updates entries in place.
 */
import fs from 'node:fs'
import path from 'node:path'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { checkManifest, type MediaManifest } from '../src/lib/media-manifest'

const dir = path.join(process.cwd(), 'data/portraits')
const manifestPath = path.join(dir, 'media.json')
const checkOnly = process.argv.includes('--check')

type Doc = { id: number | string; slug?: string; name?: string; title?: string }

async function main() {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as MediaManifest
  const payload = await getPayload({ config })
  const all = async (collection: 'philosophers' | 'books') =>
    (await payload.find({ collection, limit: 0, pagination: false, depth: 0, locale: 'en' })).docs as unknown as Doc[]
  const philosophers = await all('philosophers')
  const books = await all('books')
  const { ok, problems } = checkManifest(
    manifest,
    { philosophers: new Set(philosophers.map((p) => p.slug!)), books: new Set(books.map((b) => b.slug!)) },
    (src) => fs.existsSync(path.join(dir, path.basename(src))),
  )
  for (const p of problems) console.log(`✗ ${p.kind} ${p.slug}: ${p.problem}`)
  console.log(`${ok.length} ready, ${problems.length} refused`)
  if (checkOnly || ok.length === 0) process.exit(problems.length ? 1 : 0)

  for (const { kind, slug, entry } of ok) {
    const target = (kind === 'portrait' ? philosophers : books).find((d) => d.slug === slug)!
    const label = kind === 'portrait' ? target.name : target.title
    const filePath = path.join(dir, path.basename(entry.src))
    const meta = {
      alt: entry.alt?.trim() || (kind === 'portrait' ? `Portrait of ${label}` : `Cover of ${label}`),
      credit: entry.credit.trim(),
      licence: entry.licence.trim(),
      sourceUrl: (entry.source ?? '').trim(),
    }
    const found = await payload.find({ collection: 'media', where: { filename: { equals: path.basename(filePath) } }, limit: 1, depth: 0 })
    const mediaId = found.docs[0]
      ? (await payload.update({ collection: 'media', id: found.docs[0].id, data: meta, locale: 'en' })).id
      : (await payload.create({ collection: 'media', data: meta, filePath, locale: 'en' })).id
    if (kind === 'portrait') await payload.update({ collection: 'philosophers', id: target.id, data: { portrait: mediaId } as never, locale: 'en' })
    else await payload.update({ collection: 'books', id: target.id, data: { cover: mediaId } as never, locale: 'en' })
    console.log(`✓ ${kind} ${slug} ← ${path.basename(filePath)} (${meta.licence})`)
  }
  process.exit(problems.length ? 1 : 0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
