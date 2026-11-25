import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, CollectionConfig } from 'payload'
import { invalidateContentCache } from '@/lib/content-cache'

/** After any content edit in /admin: drop the content cache and revalidate every static page. */
async function refresh() {
  invalidateContentCache()
  try {
    const { revalidatePath } = await import('next/cache')
    revalidatePath('/', 'layout')
  } catch {
    /* outside a Next.js request (e.g. pnpm seed) — nothing to revalidate */
  }
}

const afterChange: CollectionAfterChangeHook = async ({ doc }) => {
  await refresh()
  return doc
}
const afterDelete: CollectionAfterDeleteHook = async ({ doc }) => {
  await refresh()
  return doc
}

export function withRevalidation(c: CollectionConfig): CollectionConfig {
  return {
    ...c,
    hooks: {
      ...c.hooks,
      afterChange: [...(c.hooks?.afterChange ?? []), afterChange],
      afterDelete: [...(c.hooks?.afterDelete ?? []), afterDelete],
    },
  }
}
