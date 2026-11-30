/**
 * Copies the design folders the site serves as static files:
 *   design/museum      → public/museum       (/museum/index.html — the museum, the site's home)
 *   design/walkthrough → public/walkthrough  (/walkthrough/index.html — the guided walkthrough)
 * design/ stays the single source; public/museum and public/walkthrough are generated (gitignored).
 * Only runtime files are copied — not screenshots, notes, the kit's example or its duplicate .json areas.
 */
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'

const jobs = [
  { from: 'walkthrough', files: ['index.html', 'media.json', 'assets', 'portraits', 'covers'] },
  { from: 'museum', files: ['index.html', 'data.js', 'assets', 'src', 'vendor', 'museum'], skip: (p) => /museum[\\/][^\\/]+\.json$/.test(p) },
]
for (const { from, files, skip } of jobs) {
  const src = join(process.cwd(), 'design', from)
  const dest = join(process.cwd(), 'public', from)
  rmSync(dest, { recursive: true, force: true })
  mkdirSync(dest, { recursive: true })
  for (const f of files) {
    const p = join(src, f)
    if (existsSync(p)) cpSync(p, join(dest, f), { recursive: true, filter: (s) => !(skip && skip(s.slice(src.length))) })
  }
  console.log(`${from} synced to public/${from}`)
}
