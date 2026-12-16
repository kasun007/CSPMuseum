/**
 * Copies the museum (design/museum) into public/museum so the site serves it at /museum/index.html.
 * design/museum stays the single source; public/museum is generated (gitignored). Only runtime files are copied:
 * not screenshots, notes, the kit's example or its duplicate .json areas.
 *
 * Incremental: a file is copied only if it is new or its size or modification time changed, and files no longer in the
 * source are removed — so `pnpm dev` and `pnpm build` no longer copy all ~340 MB every time.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, utimesSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'

const root = process.cwd()
const src = join(root, 'design', 'museum')
const dest = join(root, 'public', 'museum')
const files = ['index.html', 'classic.html', 'app', 'contemporary', 'futuristic', 'audio', 'data.js', 'media.json', 'assets', 'src', 'vendor', 'museum', 'museum-ancient', 'museum-contemporary', 'museum-futuristic', 'portraits', 'covers', 'shared']
const skip = (rel) => /^museum[\\/][^\\/]+\.json$/.test(rel) || /(^|[\\/])\.DS_Store$/.test(rel)

rmSync(join(root, 'public', 'walkthrough'), { recursive: true, force: true }) // the earlier walkthrough, removed

/** every file under a path, relative to `base` */
function walk(p, base, out = []) {
  if (!existsSync(p)) return out
  const st = statSync(p)
  if (st.isDirectory()) for (const e of readdirSync(p)) walk(join(p, e), base, out)
  else out.push(relative(base, p))
  return out
}

const wanted = new Set(files.flatMap((f) => walk(join(src, f), src)).filter((r) => !skip(r)))
let copied = 0
let removed = 0
for (const rel of wanted) {
  const a = join(src, rel)
  const b = join(dest, rel)
  const sa = statSync(a)
  if (existsSync(b)) {
    const sb = statSync(b)
    if (sb.size === sa.size && Math.abs(sb.mtimeMs - sa.mtimeMs) < 1) continue
  }
  mkdirSync(dirname(b), { recursive: true })
  rmSync(b, { force: true }) // (a read-only copy cannot be overwritten in place)
  copyFileSync(a, b)
  utimesSync(b, sa.atime, sa.mtime) // keep the source's time, so the next run can tell it is unchanged
  copied++
}
for (const rel of walk(dest, dest)) {
  if (!wanted.has(rel)) {
    rmSync(join(dest, rel), { force: true })
    removed++
  }
}
console.log(`museum synced to public/museum (${copied} copied, ${removed} removed, ${wanted.size - copied} unchanged)`)
