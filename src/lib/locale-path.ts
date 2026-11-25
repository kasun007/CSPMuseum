import { locales, type Locale } from '@/i18n/routing'

/**
 * Returns the same page in another locale, keeping path, query and hash,
 * e.g. /en/museum/hall-1?pos=1,2,0 -> /si/museum/hall-1?pos=1,2,0
 */
export function switchLocalePath(href: string, target: Locale): string {
  const match = href.match(/^([^?#]*)(.*)$/)
  const path = match?.[1] ?? '/'
  const rest = match?.[2] ?? ''
  const segments = path.split('/').filter(Boolean)
  if (segments.length && (locales as readonly string[]).includes(segments[0])) segments.shift()
  return `/${[target, ...segments].join('/')}${rest}`
}

/** Strips a leading locale segment: /si/syllabus -> /syllabus */
export function stripLocale(path: string): string {
  const segments = path.split('/').filter(Boolean)
  if (segments.length && (locales as readonly string[]).includes(segments[0])) segments.shift()
  return `/${segments.join('/')}`
}
