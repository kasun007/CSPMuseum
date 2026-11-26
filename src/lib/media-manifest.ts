/**
 * data/portraits/media.json — the list of real portraits and book covers CSP has cleared.
 * Same shape as design/walkthrough/media.json:
 *
 *   { "portraits": { "kant": { "src": "kant.jpg", "credit": "…", "licence": "Public domain", "source": "https://commons.wikimedia.org/wiki/File:…" } },
 *     "books":     { "critique-of-pure-reason": { "src": "critique-1781.jpg", "credit": "…", "licence": "…", "source": "…" } } }
 *
 * Every entry needs a file, a credit, a licence and the source page it was cleared from.
 * An entry marked `"pending": true` (supplied by the site owner, source not yet recorded) gives a
 * provenance note instead of a source page; its credit and licence must say so, because visitors see them.
 */
export type MediaEntry = { src: string; credit: string; licence: string; source: string; alt?: string; pending?: boolean }
export type MediaManifest = { portraits?: Record<string, MediaEntry>; books?: Record<string, MediaEntry> }

export type CheckedEntry = { kind: 'portrait' | 'book'; slug: string; entry: MediaEntry }
export type ManifestProblem = { kind: 'portrait' | 'book'; slug: string; problem: string }

const IMAGE = /\.(jpe?g|png|webp)$/i

/** Validate the manifest against known slugs and existing files; never guesses missing data. */
export function checkManifest(
  m: MediaManifest,
  known: { philosophers: Set<string>; books: Set<string> },
  fileExists: (src: string) => boolean,
): { ok: CheckedEntry[]; problems: ManifestProblem[] } {
  const ok: CheckedEntry[] = []
  const problems: ManifestProblem[] = []
  const groups: ['portrait' | 'book', Record<string, MediaEntry> | undefined, Set<string>][] = [
    ['portrait', m.portraits, known.philosophers],
    ['book', m.books, known.books],
  ]
  for (const [kind, group, slugs] of groups) {
    for (const [slug, e] of Object.entries(group ?? {})) {
      const bad = (problem: string) => problems.push({ kind, slug, problem })
      if (!slugs.has(slug)) bad(`unknown ${kind === 'portrait' ? 'philosopher' : 'book'} key`)
      else if (!e || typeof e !== 'object') bad('entry is not an object')
      else if (!e.src?.trim() || !IMAGE.test(e.src)) bad('src must be a .jpg, .png or .webp file name')
      else if (!fileExists(e.src)) bad(`file not found: ${e.src}`)
      else if (!e.credit?.trim()) bad('credit is missing')
      else if (!e.licence?.trim()) bad('licence is missing')
      else if (e.pending ? !e.source?.trim() : !/^https?:\/\//.test(e.source ?? '')) bad(e.pending ? 'a pending entry needs a provenance note in source' : 'source must be the page the image was cleared from (https://…)')
      else ok.push({ kind, slug, entry: e })
    }
  }
  return { ok, problems }
}
