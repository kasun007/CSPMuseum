/** Shared in-memory content cache, cleared by CMS change hooks. No server-only import so the seed script can load it. */
export const contentCache = new Map<string, { at: number; store: Promise<unknown> }>()

export function invalidateContentCache() {
  contentCache.clear()
}
