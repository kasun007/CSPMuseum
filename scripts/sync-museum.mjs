/**
 * Copies the museum (design/museum) into public/museum so the site serves it at /museum/index.html.
 * design/museum stays the single source; public/museum is generated (gitignored). Only runtime files are copied:
 * not screenshots, notes, the kit's example or its duplicate .json areas.
 */
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'

const src = join(process.cwd(), 'design', 'museum')
const dest = join(process.cwd(), 'public', 'museum')
const files = ['index.html', 'classic.html', 'app', 'contemporary', 'futuristic', 'audio', 'data.js', 'media.json', 'assets', 'src', 'vendor', 'museum', 'museum-ancient', 'museum-contemporary', 'museum-futuristic', 'portraits', 'covers']
const skip = (p) => /^[\\/]museum[\\/][^\\/]+\.json$/.test(p)

rmSync(join(process.cwd(), 'public', 'walkthrough'), { recursive: true, force: true }) // the earlier walkthrough, removed
rmSync(dest, { recursive: true, force: true })
mkdirSync(dest, { recursive: true })
for (const f of files) {
  const p = join(src, f)
  if (existsSync(p)) cpSync(p, join(dest, f), { recursive: true, filter: (s) => !skip(s.slice(src.length)) })
}
console.log('museum synced to public/museum')
