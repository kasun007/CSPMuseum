'use client'

import type { ThreeElements, ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { CanvasTexture, SRGBColorSpace, type Object3D, type SpotLight, type Texture } from 'three'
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

type Props = ThreeElements['group'] & {
  info: PortraitInfo
  width?: number
  height?: number
  /** in view (reticle) — frame and light brighten slightly */
  inView?: boolean
  /** pointer hover — lighter gold edge */
  hovered?: boolean
  selected?: boolean
  spotlight?: boolean
  /** spotlight intensity (physically based units; tuned to match the design reference) */
  lightIntensity?: number
  shadows?: boolean
  standInLabel: string
  onSelectPortrait?: (slug: string) => void
  onHoverPortrait?: (slug: string | null) => void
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
 * The picture as shown in the design reference: the image centred on a dark radial ground
 * with a faint grain. Licensed photographs are drawn grayscale with raised contrast
 * (design.md · Imagery); otherwise the CSP stand-in bust is drawn.
 */
function paintingTexture(url: string, licensed: boolean) {
  const key = `${url}|${licensed}`
  if (!texCache.has(key)) {
    texCache.set(
      key,
      loadImage(url).then((img) => {
        const w = 600
        const h = 750
        const c = document.createElement('canvas')
        c.width = w
        c.height = h
        const g = c.getContext('2d')!
        const gr = g.createRadialGradient(w * 0.4, h * 0.3, 20, w * 0.5, h * 0.5, w * 0.9)
        gr.addColorStop(0, '#3b3a38')
        gr.addColorStop(1, '#0c0c0d')
        g.fillStyle = gr
        g.fillRect(0, 0, w, h)
        const iw = img.naturalWidth || img.width || 1
        const ih = img.naturalHeight || img.height || 1
        if (licensed) {
          // cover the frame
          const s = Math.max(w / iw, h / ih)
          g.filter = 'grayscale(1) contrast(1.1)'
          g.drawImage(img, (w - iw * s) / 2, (h - ih * s) / 2, iw * s, ih * s)
          g.filter = 'none'
        } else {
          // stand-in bust sits in the frame like the reference painting
          const s = Math.min((w * 0.76) / iw, (h * 0.8) / ih)
          g.drawImage(img, (w - iw * s) / 2, h * 0.1, iw * s, ih * s)
        }
        let seed = 11
        const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
        for (let i = 0; i < 9000; i++) {
          g.fillStyle = `rgba(255,255,255,${r() * 0.025})`
          g.fillRect(r() * w, r() * h, 1, 1)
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

/**
 * Gold frame, dark inner frame, the picture, a paper name plate (name, dates and the stand-in
 * note) and a warm spotlight — dimensions from scene.html `portrait()`.
 */
export function PortraitFrame({
  info,
  width = 2.4,
  height = 3,
  inView,
  hovered,
  selected,
  spotlight = true,
  lightIntensity = 420,
  shadows = false,
  standInLabel,
  onSelectPortrait,
  onHoverPortrait,
  ...group
}: Props) {
  const m = useMuseumMaterials()
  const [tex, setTex] = useState<Texture | null>(null)
  const light = useRef<SpotLight>(null)
  const target = useRef<Object3D>(null)
  useEffect(() => {
    if (light.current && target.current) light.current.target = target.current
  })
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

  const plateLines = useMemo(
    () => [
      { text: info.name, size: 0.11, weight: 600, color: C.ink },
      { text: info.dates || '—', size: 0.067, weight: 400, color: C.muted },
      ...(licensed ? [] : [{ text: standInLabel, size: 0.05, weight: 400, color: C.muted }]),
      ...(info.completed ? [{ text: '✓', size: 0.07, weight: 600, color: C.accentDeep }] : []),
    ],
    [info.name, info.dates, licensed, info.completed, standInLabel],
  )
  const lit = inView || hovered || selected
  const handlers = {
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation()
      onSelectPortrait?.(info.slug)
    },
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation()
      onHoverPortrait?.(info.slug)
      document.body.style.cursor = 'pointer'
    },
    onPointerOut: () => {
      onHoverPortrait?.(null)
      document.body.style.cursor = ''
    },
  }
  return (
    <group {...group}>
      <group userData={{ portrait: info.slug }} {...handlers}>
        {/* gold frame */}
        <mesh material={lit ? m.goldLit : m.gold} castShadow={shadows} userData={{ portrait: info.slug }}>
          <boxGeometry args={[width + 0.36, height + 0.36, 0.16]} />
        </mesh>
        {/* dark inner frame */}
        <mesh userData={{ portrait: info.slug }}>
          <boxGeometry args={[width + 0.12, height + 0.12, 0.18]} />
          <meshStandardMaterial color="#1a1814" roughness={0.6} />
        </mesh>
        {/* the picture */}
        <mesh position={[0, 0, 0.1]} userData={{ portrait: info.slug }}>
          <planeGeometry args={[width, height]} />
          {/* keyed so the material is rebuilt (and its shader recompiled) when the texture arrives */}
          {tex ? <meshStandardMaterial key="tex" map={tex} roughness={0.55} /> : <meshStandardMaterial key="blank" color="#1a1a1b" roughness={0.55} />}
        </mesh>
      </group>
      {/* name plate */}
      <TextPlane
        position={[0, -height / 2 - 0.62, 0.03]}
        lines={plateLines}
        width={1.5}
        background={C.paper}
        padding={0.06}
        resolution={500}
      />
      <object3D ref={target} position={[0, 0, 0.1]} />
      {spotlight ? (
        <spotLight
          ref={light}
          position={[0, height / 2 + 2.6, 2.4]}
          angle={0.42}
          penumbra={0.55}
          intensity={lit ? lightIntensity * 1.35 : lightIntensity}
          distance={10}
          decay={1.6}
          color="#ffe3b8"
          castShadow={false}
        />
      ) : null}
    </group>
  )
}
