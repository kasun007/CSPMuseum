/**
 * Copies the design walkthrough (design/walkthrough) into public/walkthrough so the site serves it at
 * /walkthrough/index.html. design/walkthrough stays the single source; public/walkthrough is generated
 * (gitignored). Only runtime files are copied — not screenshots or notes.
 */
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'

const src = join(process.cwd(), 'design', 'walkthrough')
const dest = join(process.cwd(), 'public', 'walkthrough')
const files = ['index.html', 'media.json', 'assets', 'portraits', 'covers']

rmSync(dest, { recursive: true, force: true })
mkdirSync(dest, { recursive: true })
for (const f of files) {
  const from = join(src, f)
  if (existsSync(from)) cpSync(from, join(dest, f), { recursive: true })
}
console.log('walkthrough synced to public/walkthrough')
