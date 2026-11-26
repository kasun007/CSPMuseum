'use client'

import { useEffect, useMemo, useState } from 'react'
import { AdditiveBlending, CanvasTexture, SRGBColorSpace, type Texture } from 'three'
import { C } from '../palette'
import { useMuseumMaterials } from './materials'
import { TextPlane } from './TextPlane'

export type PortraitInfo = {
  slug: string
  name: string
  dates: string
  image: { url: string; credit: string; licence: string } | null
  completed?: boolean
}

type Props = {
  info: PortraitInfo
  position: [number, number, number]
  rotationY: number
  /** the concept frame is 2.4 × 3 m; the walkthrough hangs it at 0.78 */
  scale?: number
  /** highlighted (being viewed / hovered) */
  lit?: boolean
  standInLabel: string
  noDatesLabel: string
  /** index stored on the meshes for picking */
  pickIndex: number
}

const STAND_IN = '/brand/stand-in-bust.svg'
const texCache = new Map<string, Promise<Texture>>()

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((ok, fail) => {
    const i = new Image()
    i.crossOrigin = 'anonymous'
    i.onload = () => ok(i)
    i.onerror = fail
    i.src = src
  })
}

/**
 * The picture: a licensed photograph in grayscale (CSP imagery rule) covering the frame, or the
 * CSP stand-in bust on a dark radial ground. Never a generated likeness.
 */
function paintingTexture(url: string, licensed: boolean) {
  const key = `${url}|${licensed}`
  if (!texCache.has(key)) {
    texCache.set(
      key,
      loadImage(url).then((img) => {
        const w = 600
        const h = 760
        const c = document.createElement('canvas')
        c.width = w
        c.height = h
        const g = c.getContext('2d')!
        const iw = img.naturalWidth || img.width || 1
        const ih = img.naturalHeight || img.height || 1
        if (licensed) {
          g.fillStyle = '#111'
          g.fillRect(0, 0, w, h)
          const s = Math.max(w / iw, h / ih)
          g.filter = 'grayscale(1) contrast(1.1)'
          g.drawImage(img, (w - iw * s) / 2, (h - ih * s) / 2, iw * s, ih * s)
          g.filter = 'none'
        } else {
          const gr = g.createRadialGradient(w * 0.4, h * 0.3, 20, w * 0.5, h * 0.5, w * 0.9)
          gr.addColorStop(0, '#3b3a38')
          gr.addColorStop(1, '#0c0c0d')
          g.fillStyle = gr
          g.fillRect(0, 0, w, h)
          const s = Math.min((w * 0.76) / iw, (h * 0.8) / ih)
          g.drawImage(img, (w - iw * s) / 2, h * 0.12, iw * s, ih * s)
          let seed = 11
          const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
          for (let i = 0; i < 9000; i++) {
            g.fillStyle = `rgba(255,255,255,${r() * 0.025})`
            g.fillRect(r() * w, r() * h, 1, 1)
          }
        }
        const t = new CanvasTexture(c)
        t.colorSpace = SRGBColorSpace
        t.anisotropy = 4
        return t
      }),
    )
  }
  return texCache.get(key)!
}

let glow: CanvasTexture | null = null
/** Soft warm halo behind each frame (walkthrough `glowTex`): cheap stand-in for a spotlight. */
function glowTexture() {
  if (glow) return glow
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  const r = g.createRadialGradient(128, 90, 10, 128, 128, 128)
  r.addColorStop(0, 'rgba(255,226,180,.55)')
  r.addColorStop(0.55, 'rgba(255,214,160,.18)')
  r.addColorStop(1, 'rgba(255,214,160,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 256, 256)
  glow = new CanvasTexture(c)
  return glow
}

/** Frame, picture, name plate and halo — dimensions from walkthrough `buildMuseum()`. */
export function PortraitFrame({ info, position, rotationY, scale = 0.78, lit, standInLabel, noDatesLabel, pickIndex }: Props) {
  const m = useMuseumMaterials()
  const [tex, setTex] = useState<Texture | null>(null)
  const licensed = Boolean(info.image)
  const url = info.image?.url ?? STAND_IN
  useEffect(() => {
    let alive = true
    paintingTexture(url, licensed)
      .then((t) => alive && setTex(t))
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [url, licensed])
  const fw = 2.4 * scale
  const fh = 3 * scale
  const plateName = info.name.length > 22 ? (info.name.split(' ').pop() ?? info.name) : info.name
  const plateLines = useMemo(
    () => [
      { text: plateName, size: 0.11, weight: 600, color: C.ink },
      { text: info.dates || noDatesLabel, size: 0.067, weight: 400, color: C.muted },
      ...(licensed ? [] : [{ text: standInLabel, size: 0.048, weight: 400, color: C.muted }]),
      ...(info.completed ? [{ text: '✓', size: 0.07, weight: 600, color: C.accentDeep }] : []),
    ],
    [plateName, info.dates, licensed, info.completed, standInLabel, noDatesLabel],
  )
  const pick = { portrait: pickIndex }
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.6, -0.05]}>
        <planeGeometry args={[4.6, 6.4]} />
        <meshBasicMaterial map={glowTexture()} transparent blending={AdditiveBlending} depthWrite={false} opacity={lit ? 1 : 0.85} />
      </mesh>
      <mesh material={lit ? m.goldLit : m.gold} userData={pick}>
        <boxGeometry args={[fw + 0.28, fh + 0.28, 0.14]} />
      </mesh>
      <mesh userData={pick}>
        <boxGeometry args={[fw + 0.1, fh + 0.1, 0.16]} />
        <meshStandardMaterial color="#1a1814" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0, 0.09]} userData={pick}>
        <planeGeometry args={[fw, fh]} />
        {/* keyed so the material (and shader) is rebuilt when the texture arrives;
            photographs get little self-glow so the spotlight does not wash them out */}
        {tex ? (
          <meshStandardMaterial key="tex" map={tex} roughness={0.55} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={licensed ? 0.08 : 0.35} />
        ) : (
          <meshStandardMaterial key="blank" color="#1a1a1b" roughness={0.55} />
        )}
      </mesh>
      {/* in front of the dado (the walkthrough's 0.02 m offset sits behind it) */}
      <TextPlane position={[0, -fh / 2 - 0.4, 0.12]} lines={plateLines} width={1.4} background={C.paper} padding={0.05} resolution={440} />
    </group>
  )
}
