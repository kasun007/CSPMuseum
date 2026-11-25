import en from '../../messages/en.json'
import si from '../../messages/si.json'
import type { Locale } from './routing'

type Messages = { [key: string]: string | Messages }

/** Keys present in `base` but missing (or empty) in `override`, as dotted paths. */
export function missingKeys(base: Messages, override: Messages, prefix = ''): string[] {
  const out: string[] = []
  for (const [k, v] of Object.entries(base)) {
    const path = prefix ? `${prefix}.${k}` : k
    const o = override[k]
    if (typeof v === 'string') {
      if (typeof o !== 'string' || o.trim() === '') out.push(path)
    } else {
      out.push(...missingKeys(v, typeof o === 'object' && o ? o : {}, path))
    }
  }
  return out
}

/** Deep-merge: `override` wins wherever it has a non-empty string. */
export function withFallback(base: Messages, override: Messages): Messages {
  const out: Messages = {}
  for (const [k, v] of Object.entries(base)) {
    const o = override[k]
    if (typeof v === 'string') out[k] = typeof o === 'string' && o.trim() !== '' ? o : v
    else out[k] = withFallback(v, typeof o === 'object' && o ? o : {})
  }
  return out
}

let warned = false

/**
 * Sinhala strings come only from CSP (never machine-translated). Any string CSP has
 * not supplied falls back to English; in development we log which ones.
 */
export function getMessages(locale: Locale): Messages {
  if (locale === 'en') return en as Messages
  if (process.env.NODE_ENV === 'development' && !warned) {
    warned = true
    const missing = missingKeys(en as Messages, si as Messages)
    if (missing.length) {
      console.warn(
        `[i18n] missing translation: ${missing.length} Sinhala UI strings fall back to English (e.g. ${missing.slice(0, 5).join(', ')})`,
      )
    }
  }
  return withFallback(en as Messages, si as Messages)
}
