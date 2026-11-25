import { hasLocale } from 'next-intl'
import { routing, type Locale } from '@/i18n/routing'

export function asLocale(l: string): Locale {
  return hasLocale(routing.locales, l) ? l : routing.defaultLocale
}

/** Split a title so its last word can be the single gold word. */
export function splitHl(title: string): { before: string; hl: string } {
  const i = title.trim().lastIndexOf(' ')
  if (i < 0) return { before: '', hl: title }
  return { before: title.slice(0, i), hl: title.slice(i + 1) }
}

/** Highlight `word` inside `text` if present; else highlight the last word. */
export function splitAround(text: string, word: string): { before: string; hl: string; after: string } {
  const i = word ? text.indexOf(word) : -1
  if (i < 0) {
    const s = splitHl(text)
    return { before: s.before, hl: s.hl, after: '' }
  }
  return { before: text.slice(0, i).trimEnd(), hl: word, after: text.slice(i + word.length) }
}

/** Mentions of a thinker in module text (for arguments and questions that involve them). */
export function mentions(text: string, name: string): boolean {
  if (!name) return false
  const surname = name.split(' ').pop() ?? name
  return new RegExp(`\\b${surname.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'u').test(text)
}
