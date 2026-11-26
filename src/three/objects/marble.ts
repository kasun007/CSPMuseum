'use client'

import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'

/** Deterministic pseudo-random, so the veining is the same on every visit. */
function rng(seed: number) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}

const cache = new Map<string, CanvasTexture>()

type Opts = {
  /** base stone colour */
  base?: string
  /** number of veins */
  veins?: number
  /** tile joints per texture edge (0 = none) */
  tiles?: number
  size?: number
  seed?: number
}

/**
 * Procedural marble, ported from the design reference (scene.html `noiseCanvas`):
 * fine speckle, wandering grey veins and optional tile joints.
 * Cached per option set; callers set `repeat` on a clone if they need a different tiling.
 */
export function marbleTexture({ base = '#ece8df', veins = 9, tiles = 0, size = 512, seed = 7 }: Opts = {}) {
  const key = `${base}-${veins}-${tiles}-${size}-${seed}`
  const hit = cache.get(key)
  if (hit) return hit
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')!
  const r = rng(seed)
  g.fillStyle = base
  g.fillRect(0, 0, size, size)
  for (let i = 0; i < (size * size) / 30; i++) {
    const light = r() > 0.5
    g.fillStyle = light ? `rgba(255,250,240,${r() * 0.05})` : `rgba(90,85,80,${r() * 0.05})`
    g.fillRect(r() * size, r() * size, 2 + r() * 5, 2 + r() * 5)
  }
  for (let k = 0; k < veins; k++) {
    g.strokeStyle = `rgba(110,104,96,${0.08 + r() * 0.18})`
    g.lineWidth = 0.6 + r() * 1.6
    g.beginPath()
    let x = r() * size
    let y = -10
    g.moveTo(x, y)
    while (y < size + 10) {
      x += (r() - 0.5) * 26
      y += 6 + r() * 14
      g.lineTo(x, y)
    }
    g.stroke()
  }
  if (tiles) {
    g.strokeStyle = 'rgba(40,38,34,0.35)'
    g.lineWidth = 2
    for (let i = 0; i <= size; i += size / tiles) {
      g.beginPath()
      g.moveTo(i, 0)
      g.lineTo(i, size)
      g.moveTo(0, i)
      g.lineTo(size, i)
      g.stroke()
    }
  }
  const tex = new CanvasTexture(c)
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 8
  cache.set(key, tex)
  return tex
}
