'use client'

import { useEffect, useState } from 'react'
import { useLightweight } from '@/lib/preferences'

/** Rendering tiers shared by every 3D scene. */
export type Quality = 'full' | 'simplified' | 'light'

export type QualitySettings = {
  quality: Quality
  shadows: boolean
  reflections: boolean
  dpr: [number, number]
  /** max dynamic lights per room */
  lights: number
  textureScale: number
  antialias: boolean
  fog: boolean
}

export const QUALITY_SETTINGS: Record<Quality, QualitySettings> = {
  full: { quality: 'full', shadows: true, reflections: true, dpr: [1, 2], lights: 16, textureScale: 1, antialias: true, fog: true },
  simplified: { quality: 'simplified', shadows: false, reflections: false, dpr: [1, 1.5], lights: 6, textureScale: 0.75, antialias: true, fog: true },
  light: { quality: 'light', shadows: false, reflections: false, dpr: [0.75, 1], lights: 1, textureScale: 0.5, antialias: false, fog: false },
}

export function parseQuality(v: string | null | undefined): Quality | null {
  return v === 'full' || v === 'simplified' || v === 'light' ? v : null
}

/** detect-gpu tier (0–3) + device → quality. Phones and weak GPUs get "light", tablets "simplified". */
export function qualityFromTier(tier: number, isMobile: boolean, width: number): Quality {
  if (tier <= 1) return 'light'
  if (isMobile && width < 760) return 'light'
  if (isMobile || width < 1100 || tier === 2) return 'simplified'
  return 'full'
}

/** Under 760 px (or in light mode) the 2D views are the default. */
export function prefers2D(quality: Quality, width: number): boolean {
  return quality === 'light' || width < 760
}

let detected: Promise<Quality> | null = null

function detect(): Promise<Quality> {
  detected ??= import('detect-gpu')
    .then(({ getGPUTier }) => getGPUTier({ benchmarksURL: '/benchmarks' }))
    .then((r) => qualityFromTier(r.tier, Boolean(r.isMobile), window.innerWidth))
    .catch(() => qualityFromTier(2, /Mobi|Android/i.test(navigator.userAgent), window.innerWidth))
  return detected
}

/**
 * Current quality tier: ?quality= override > Lightweight mode toggle > detected tier.
 * `ready` is false until detection finishes (scenes should wait to mount).
 */
export function useQuality(): { quality: Quality; settings: QualitySettings; ready: boolean } {
  const [lightweight] = useLightweight()
  const [state, setState] = useState<{ q: Quality; ready: boolean }>({ q: 'simplified', ready: false })
  useEffect(() => {
    let alive = true
    const override = parseQuality(new URLSearchParams(window.location.search).get('quality'))
    const p = override ? Promise.resolve(override) : detect()
    p.then((q) => alive && setState({ q, ready: true }))
    return () => {
      alive = false
    }
  }, [])
  const quality: Quality = lightweight ? 'light' : state.q
  return { quality, settings: QUALITY_SETTINGS[quality], ready: state.ready || lightweight }
}
