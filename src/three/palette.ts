/** CSP token values for use in 3D materials (mirrors src/styles/tokens.css; no new UI colours). */
export const C = {
  ink: '#14263a',
  inkSoft: '#22384f',
  paper: '#f6f5f1',
  surface: '#ffffff',
  line: '#e3e1db',
  muted: '#5d6570',
  accent: '#a8834a',
  accentDeep: '#7d5f2c',
  tint: '#efe8da',
  /* 3D materials only */
  marble: '#e9e6df',
  marbleShade: '#cfcac0',
  night: '#0b1724',
} as const

/** Knowledge-network line styles: colour + dash pattern (never colour alone). */
export const LINK_STYLE = {
  influence: { color: C.accent, dashed: false, dashSize: 0, gapSize: 0, width: 2.5 },
  critique: { color: C.accentDeep, dashed: true, dashSize: 0.6, gapSize: 0.35, width: 2.5 },
  affinity: { color: C.line, dashed: true, dashSize: 0.08, gapSize: 0.22, width: 2 },
  movement: { color: C.muted, dashed: false, dashSize: 0, gapSize: 0, width: 1 },
} as const
