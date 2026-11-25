/** Pure progress helpers, usable on server and client. */
export type ProgressMap = Record<string, string>

export const itemKey = (type: 'philosopher' | 'module', slug: string) => `${type}:${slug}`

/** Fraction of keys complete, 0..1 */
export function fractionDone(progress: ProgressMap, keys: string[]): number {
  if (!keys.length) return 0
  return keys.filter((k) => progress[k]).length / keys.length
}
