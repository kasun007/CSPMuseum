'use client'

import { useEffect, useMemo, useState } from 'react'
import { BoxGeometry, CanvasTexture, EdgesGeometry, MeshStandardMaterial, SRGBColorSpace, type Texture } from 'three'
import { useMuseumMaterials } from './materials'

export type CaseBook = {
  slug: string
  title: string
  author: string
  year: string
  /** licensed cover (credit + licence in the CMS), shown in true colour */
  cover: { url: string } | null
  /** background of the typographic stand-in cover */
  colour: string
}

const coverCache = new Map<string, Promise<Texture>>()

function fontFamily() {
  return getComputedStyle(document.documentElement).getPropertyValue('--font-sans').trim() || 'sans-serif'
}

/** A licensed cover, or the walkthrough's typographic stand-in (colour, gold rule, author, title, year). */
function coverTexture(b: CaseBook) {
  const key = b.cover?.url ?? `stand-in:${b.slug}:${b.colour}:${b.title}:${b.year}`
  if (!coverCache.has(key)) {
    coverCache.set(
      key,
      new Promise<Texture>((ok) => {
        const c = document.createElement('canvas')
        c.width = 500
        c.height = 700
        const g = c.getContext('2d')!
        const done = () => {
          const t = new CanvasTexture(c)
          t.colorSpace = SRGBColorSpace
          ok(t)
        }
        if (b.cover) {
          const img = new Image()
          img.crossOrigin = 'anonymous'
          img.onload = () => {
            g.drawImage(img, 0, 0, 500, 700)
            done()
          }
          img.onerror = done
          img.src = b.cover.url
          return
        }
        const f = fontFamily()
        g.fillStyle = b.colour || '#14263a'
        g.fillRect(0, 0, 500, 700)
        let seed = 5
        const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
        for (let i = 0; i < 6000; i++) {
          g.fillStyle = `rgba(255,255,255,${r() * 0.04})`
          g.fillRect(r() * 500, r() * 700, 2, 2)
        }
        g.strokeStyle = '#a8834a'
        g.lineWidth = 3
        g.strokeRect(30, 30, 440, 640)
        g.fillStyle = '#d8bd86'
        g.textAlign = 'center'
        g.font = `500 28px ${f}`
        g.fillText(b.author.toUpperCase(), 250, 110)
        g.font = `500 46px ${f}`
        const lines: string[] = []
        let line = ''
        for (const w of b.title.split(' ')) {
          if ((line + ' ' + w).trim().length > 14) {
            lines.push(line.trim())
            line = w
          } else line += ' ' + w
        }
        lines.push(line.trim())
        lines.forEach((l, i) => g.fillText(l, 250, 300 + i * 56))
        g.font = `400 26px ${f}`
        g.fillText(b.year, 250, 600)
        done()
      }),
    )
  }
  return coverCache.get(key)!
}

/** Marble pedestal, gold trim, glass vitrine with gold edges, the book on a gold stand (walkthrough `displayCase`). */
export function DisplayCase({ book, position, rotationY, scale = 0.55, pickIndex, lit }: { book: CaseBook; position: [number, number, number]; rotationY: number; scale?: number; pickIndex: number; lit?: boolean }) {
  const m = useMuseumMaterials()
  const [tex, setTex] = useState<Texture | null>(null)
  useEffect(() => {
    let alive = true
    coverTexture(book).then((t) => alive && setTex(t))
    return () => {
      alive = false
    }
  }, [book])
  const { side, back, glass } = useMemo(
    () => ({
      side: new MeshStandardMaterial({ color: 0xe9e2d0 }),
      back: new MeshStandardMaterial({ color: 0x222222 }),
      glass: new EdgesGeometry(new BoxGeometry(2.2, 2.4, 2.2)),
    }),
    [],
  )
  const front = useMemo(
    () => (tex ? new MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: lit ? 0.45 : 0.3 }) : side),
    [tex, side, lit],
  )
  useEffect(() => () => void (front !== side && front.dispose()), [front, side])
  const pick = { book: pickIndex }
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh material={m.marble} position={[0, 1.6, 0]} userData={pick}>
        <boxGeometry args={[2.4, 3.2, 2.4]} />
      </mesh>
      <mesh material={m.gold} position={[0, 3.22, 0]}>
        <boxGeometry args={[2.5, 0.08, 2.5]} />
      </mesh>
      <mesh position={[0, 4.25, 0]} rotation={[-0.18, 0, 0]} material={[side, side, side, side, front, back]} userData={pick}>
        <boxGeometry args={[1.25, 1.75, 0.22]} />
      </mesh>
      <mesh material={m.gold} position={[0, 3.35, 0.1]}>
        <boxGeometry args={[0.9, 0.08, 0.8]} />
      </mesh>
      <mesh position={[0, 4.45, 0]} userData={pick}>
        <boxGeometry args={[2.2, 2.4, 2.2]} />
        <meshPhysicalMaterial color="#ffffff" transparent opacity={0.12} roughness={0.05} metalness={0} clearcoat={1} depthWrite={false} />
      </mesh>
      <lineSegments geometry={glass} position={[0, 4.45, 0]}>
        <lineBasicMaterial color="#a8834a" transparent opacity={0.8} />
      </lineSegments>
    </group>
  )
}
