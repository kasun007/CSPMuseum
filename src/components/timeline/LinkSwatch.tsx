import type { LinkKind } from '@/lib/types'

const DASH: Record<LinkKind | 'movement', string | undefined> = {
  influence: undefined,
  critique: '7 4',
  affinity: '1.5 4',
  movement: undefined,
}
const COLOR: Record<LinkKind | 'movement', string> = {
  influence: 'var(--color-accent)',
  critique: 'var(--color-accent-deep)',
  affinity: 'var(--color-muted)',
  movement: 'var(--color-line)',
}

/** Small line sample: link kinds differ by pattern as well as colour. */
export function LinkSwatch({ kind }: { kind: LinkKind | 'movement' }) {
  return (
    <svg width="34" height="10" viewBox="0 0 34 10" aria-hidden="true" style={{ flex: 'none' }}>
      <line x1="1" y1="5" x2="33" y2="5" stroke={COLOR[kind]} strokeWidth={kind === 'movement' ? 1.5 : 2.5} strokeDasharray={DASH[kind]} strokeLinecap="round" />
    </svg>
  )
}

export const LINK_DASH = DASH
export const LINK_COLOR = COLOR
