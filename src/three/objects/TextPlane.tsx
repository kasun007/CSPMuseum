'use client'

import type { ThreeElements } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'

export type TextLine = { text: string; size: number; weight?: number; color?: string; tracking?: number; font?: 'sans' | 'si' }

type Props = Omit<ThreeElements['mesh'], 'children'> & {
  lines: TextLine[]
  /** world height of the plane; width follows the text */
  height?: number
  /** fixed world width (text is centred) */
  width?: number
  background?: string | null
  padding?: number
  align?: 'left' | 'center'
  border?: string | null
  /** canvas pixels per world unit */
  resolution?: number
}

function fontFamily(kind: 'sans' | 'si' = 'sans') {
  if (typeof document === 'undefined') return 'sans-serif'
  const css = getComputedStyle(document.documentElement)
  return (css.getPropertyValue(kind === 'si' ? '--font-si-sans' : '--font-sans') || 'sans-serif').trim()
}

/**
 * Text drawn into a canvas texture on a plane (name plates, inscriptions, doorway signs).
 * Uses the site's Work Sans / Noto Sans Sinhala, so 3D text matches the brand without
 * fetching a separate font. The texture is disposed on unmount.
 */
export function TextPlane({ lines, height, width, background = null, padding = 0.08, align = 'center', border = null, resolution = 512, ...mesh }: Props) {
  const linesKey = JSON.stringify(lines)
  const { texture, w, h } = useMemo(() => {
    const lines = JSON.parse(linesKey) as TextLine[]
    const scale = resolution
    const pad = padding * scale
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!
    const measure = lines.map((l) => {
      ctx.font = `${l.weight ?? 500} ${l.size * scale}px ${fontFamily(l.font)}`
      const tracking = (l.tracking ?? 0) * l.size * scale
      return ctx.measureText(l.text).width + tracking * Math.max(0, l.text.length - 1)
    })
    const lineH = lines.map((l) => l.size * scale * 1.3)
    const contentW = Math.max(1, ...measure)
    const contentH = lineH.reduce((a, b) => a + b, 0)
    const cw = width ? width * scale : contentW + pad * 2
    const ch = height ? height * scale : contentH + pad * 2
    canvas.width = Math.ceil(cw)
    canvas.height = Math.ceil(ch)
    if (background) {
      ctx.fillStyle = background
      ctx.fillRect(0, 0, canvas.width, canvas.height)
    }
    if (border) {
      ctx.strokeStyle = border
      ctx.lineWidth = Math.max(2, scale * 0.01)
      ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, canvas.width - ctx.lineWidth, canvas.height - ctx.lineWidth)
    }
    let y = (canvas.height - contentH) / 2
    lines.forEach((l, i) => {
      ctx.font = `${l.weight ?? 500} ${l.size * scale}px ${fontFamily(l.font)}`
      ctx.fillStyle = l.color ?? '#14263a'
      ctx.textBaseline = 'middle'
      const tracking = (l.tracking ?? 0) * l.size * scale
      const tw = measure[i]
      let x = align === 'center' ? (canvas.width - tw) / 2 : pad
      const cy = y + lineH[i] / 2
      if (tracking) {
        for (const ch of l.text) {
          ctx.fillText(ch, x, cy)
          x += ctx.measureText(ch).width + tracking
        }
      } else {
        ctx.fillText(l.text, x, cy)
      }
      y += lineH[i]
    })
    const tex = new CanvasTexture(canvas)
    tex.colorSpace = SRGBColorSpace
    tex.anisotropy = 4
    return { texture: tex, w: canvas.width / scale, h: canvas.height / scale }
  }, [linesKey, height, width, background, padding, align, border, resolution])

  useEffect(() => () => texture.dispose(), [texture])

  return (
    <mesh {...mesh}>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial map={texture} transparent={!background} toneMapped={false} />
    </mesh>
  )
}
