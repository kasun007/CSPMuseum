/** Checks CMS rules against the local database: pnpm tsx --env-file-if-exists=.env scripts/verify-cms.ts */
import path from 'node:path'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const payload = await getPayload({ config })
let ok = true
try {
  await payload.create({
    collection: 'media',
    data: { alt: 'test', sourceUrl: 'https://example.org' } as never,
    filePath: path.resolve('public/brand/stand-in-bust.svg'),
  })
  console.log('FAIL: media without credit/licence was accepted')
  ok = false
} catch (e) {
  console.log('OK: media without credit/licence refused —', (e as Error).message.slice(0, 120))
}
const counts = await Promise.all(
  (['philosophers', 'periods', 'links', 'videos', 'halls', 'books', 'tours'] as const).map(async (c) => [c, (await payload.count({ collection: c })).totalDocs]),
)
console.log(Object.fromEntries(counts))
const profiled = await payload.count({ collection: 'philosophers', where: { profiled: { equals: true } } })
console.log('profiled philosophers:', profiled.totalDocs)
process.exit(ok ? 0 : 1)
