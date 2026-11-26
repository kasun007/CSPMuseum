'use client'

import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import {
  ACESFilmicToneMapping,
  BoxGeometry,
  CanvasTexture,
  Color,
  FogExp2,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
  Raycaster,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  Vector3,
  type Group,
  type Texture,
} from 'three'
import { useMuseumMaterials } from '../objects/materials'
import { TextPlane } from '../objects/TextPlane'
import { createMotion, VisitorFigure } from '../objects/VisitorFigure'
import { C } from '../palette'
import type { QualitySettings } from '../quality'

/*
 * The CSP Library: a reading room with dark wood bookcases, CSP's own publications face-out in
 * lit niches (three on each side), a reading table with brass lamps and a gold sign. The other
 * shelves hold plain, untitled spines — decoration only, never invented titles.
 * Room: 14 m wide (x ±7), 22 m deep (entrance at z = 0, back wall at z = −22), 7 m high.
 */

export type LibraryBook = { slug: string; title: string; cover: string | null }
export type LibraryApi = { visit: (i: number) => void }

const W = 7
const D = 22
const H = 7
const CASE_X = 6.75
const NICHE_Z = [-6, -11, -16]
const BOOK_Y = 1.8

/** Niche i: left wall for 0–2, right wall for 3–5; the visitor stands 2.2 m in front of it. */
export function nicheSlot(i: number) {
  const side = i < 3 ? -1 : 1
  const z = NICHE_Z[i % 3]
  return { side, z, x: side * (CASE_X - 0.35), stand: { x: side * 4.2, z, yaw: side < 0 ? Math.PI / 2 : -Math.PI / 2 } }
}

let woodTex: CanvasTexture | null = null
function woodTexture() {
  if (woodTex) return woodTex
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 512
  const g = c.getContext('2d')!
  let seed = 9
  const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  for (let x = 0; x < 256; x += 32) {
    const shade = 70 + Math.floor(r() * 30)
    g.fillStyle = `rgb(${shade + 40},${shade + 12},${shade - 20})`
    g.fillRect(x, 0, 32, 512)
    g.strokeStyle = 'rgba(20,10,4,.55)'
    g.lineWidth = 2
    g.strokeRect(x, 0, 32, 512)
    for (let k = 0; k < 18; k++) {
      g.strokeStyle = `rgba(30,14,4,${0.06 + r() * 0.12})`
      g.lineWidth = 1
      g.beginPath()
      const xx = x + r() * 32
      g.moveTo(xx, 0)
      g.bezierCurveTo(xx + (r() - 0.5) * 10, 170, xx + (r() - 0.5) * 10, 340, xx + (r() - 0.5) * 6, 512)
      g.stroke()
    }
    const joint = Math.floor(r() * 512)
    g.fillStyle = 'rgba(20,10,4,.6)'
    g.fillRect(x, joint, 32, 2)
  }
  woodTex = new CanvasTexture(c)
  woodTex.wrapS = woodTex.wrapT = RepeatWrapping
  woodTex.colorSpace = SRGBColorSpace
  woodTex.anisotropy = 8
  return woodTex
}

const WOOD_DARK = new MeshStandardMaterial({ color: 0x2b1a10, roughness: 0.55, metalness: 0.05 })
const WOOD_TRIM = new MeshStandardMaterial({ color: 0x3a2416, roughness: 0.5, metalness: 0.05 })
const NICHE_BACK = new MeshStandardMaterial({ color: 0x14263a, roughness: 0.9 })
const SPINE_COLOURS = ['#4a1f1f', '#2d3c55', '#3e4b2e', '#5a4a2a', '#22384f', '#6b2b2b', '#3a3a3a', '#d8cbb0', '#7a5a34', '#1f2f2a']

/** A wall of bookcases along z (side walls) or x (back wall), with a gap (the niche) where asked. */
function bookcaseSpines(cases: { cx: number; cz: number; along: 'x' | 'z'; width: number; niche: boolean }[]) {
  const shelves = [0.32, 0.92, 1.52, 2.12, 2.72, 3.32, 3.92, 4.52]
  const items: { x: number; y: number; z: number; w: number; h: number; d: number; c: string }[] = []
  let seed = 3
  const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  for (const cs of cases) {
    for (const y of shelves) {
      let u = -cs.width / 2 + 0.08
      while (u < cs.width / 2 - 0.1) {
        const w = 0.04 + r() * 0.05
        const h = 0.38 + r() * 0.16
        // leave the niche (middle 1.7 m, from 1.2 m to 2.5 m high) empty for the face-out CSP book
        const inNiche = cs.niche && Math.abs(u) < 0.85 && y > 1.0 && y < 2.4
        if (!inNiche && r() > 0.04) {
          const c = SPINE_COLOURS[Math.floor(r() * SPINE_COLOURS.length)]
          if (cs.along === 'z') items.push({ x: cs.cx, y: y + h / 2, z: cs.cz + u, w: 0.28, h, d: w, c })
          else items.push({ x: cs.cx + u, y: y + h / 2, z: cs.cz, w, h, d: 0.28, c })
        }
        u += w + 0.004
      }
    }
  }
  return items
}

function Bookcases() {
  const ref = useRef<InstancedMesh>(null)
  const cases = useMemo(
    () => [
      ...[-1, 1].flatMap((s) => NICHE_Z.map((z) => ({ cx: s * (CASE_X - 0.1), cz: z, along: 'z' as const, width: 4.6, niche: true }))),
      ...[-4.6, 0, 4.6].map((x) => ({ cx: x, cz: -D + 0.35, along: 'x' as const, width: 4.4, niche: false })),
    ],
    [],
  )
  const spines = useMemo(() => bookcaseSpines(cases), [cases])
  useEffect(() => {
    const m = ref.current
    if (!m) return
    const o = new Object3D()
    const col = new Color()
    spines.forEach((b, i) => {
      o.position.set(b.x, b.y, b.z)
      o.scale.set(b.w, b.h, b.d)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
      m.setColorAt(i, col.set(b.c))
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }, [spines])
  const geo = useMemo(() => new BoxGeometry(1, 1, 1), [])
  const spineMat = useMemo(() => new MeshStandardMaterial({ roughness: 0.75 }), [])
  return (
    <group>
      {cases.map((c, i) => (
        <group key={i} position={[c.cx, 0, c.cz]} rotation={[0, c.along === 'x' ? Math.PI / 2 : 0, 0]}>
          {/* carcass: back, sides, top, shelves */}
          <mesh material={WOOD_DARK} position={[c.cx < 0 && c.along === 'z' ? -0.2 : c.along === 'z' ? 0.2 : 0.2, 2.6, 0]}>
            <boxGeometry args={[0.06, 5.2, c.width]} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} material={WOOD_TRIM} position={[0, 2.6, (s * c.width) / 2]}>
              <boxGeometry args={[0.46, 5.2, 0.08]} />
            </mesh>
          ))}
          <mesh material={WOOD_TRIM} position={[0, 5.24, 0]}>
            <boxGeometry args={[0.56, 0.16, c.width + 0.16]} />
          </mesh>
          {[0.3, 0.9, 1.5, 2.1, 2.7, 3.3, 3.9, 4.5, 5.1].map((y) => (
            <mesh key={y} material={WOOD_DARK} position={[0, y, 0]}>
              <boxGeometry args={[0.42, 0.04, c.width]} />
            </mesh>
          ))}
        </group>
      ))}
      <instancedMesh ref={ref} args={[geo, spineMat, spines.length]} />
    </group>
  )
}

const coverCache = new Map<string, Promise<Texture>>()
function useCover(url: string | null) {
  const mat = useRef<MeshStandardMaterial>(null)
  useEffect(() => {
    if (!url) return
    let alive = true
    if (!coverCache.has(url))
      coverCache.set(
        url,
        new TextureLoader().loadAsync(url).then((t) => {
          t.colorSpace = SRGBColorSpace // covers in true colour
          t.anisotropy = 4
          return t
        }),
      )
    coverCache.get(url)!.then((t) => {
      if (!alive || !mat.current) return
      mat.current.map = t
      mat.current.emissiveMap = t
      mat.current.color.set('#ffffff')
      mat.current.needsUpdate = true
    })
    return () => {
      alive = false
    }
  }, [url])
  return mat
}

/** A CSP book face-out in its lit niche, with a navy back panel and a gold-edged title plate. */
function NicheBook({ book, index, lit, spot }: { book: LibraryBook; index: number; lit: boolean; spot: boolean }) {
  const m = useMuseumMaterials()
  const slot = nicheSlot(index)
  const mat = useCover(book.cover)
  const target = useMemo(() => new Object3D(), [])
  const rotY = slot.side < 0 ? Math.PI / 2 : -Math.PI / 2
  const pick = { pub: index }
  return (
    <group position={[slot.x, 0, slot.z]} rotation={[0, rotY, 0]}>
      <mesh material={NICHE_BACK} position={[0, 1.8, -0.03]}>
        <planeGeometry args={[1.7, 1.3]} />
      </mesh>
      {/* the book on a small gold stand, leaning back slightly */}
      <mesh position={[0, BOOK_Y, 0.06]} rotation={[-0.08, 0, 0]} userData={pick}>
        <boxGeometry args={[0.62, 0.9, 0.06]} />
        <meshStandardMaterial ref={mat} color="#3a3a3a" roughness={0.6} emissive="#ffffff" emissiveIntensity={lit ? 0.12 : 0.07} />
      </mesh>
      <mesh material={m.gold} position={[0, BOOK_Y - 0.48, 0.1]}>
        <boxGeometry args={[0.5, 0.04, 0.16]} />
      </mesh>
      <TextPlane
        position={[0, 1.26, 0.02]}
        lines={[{ text: book.title.length > 34 ? `${book.title.slice(0, 32)}…` : book.title, size: 0.055, weight: 600, color: C.ink }]}
        width={1.3}
        background={C.paper}
        padding={0.035}
        resolution={500}
      />
      <primitive object={target} position={[0, BOOK_Y, 0]} />
      {spot ? <spotLight position={[0, 3.4, 1.4]} target={target} intensity={lit ? 30 : 22} distance={6} angle={0.45} penumbra={0.7} decay={1.6} color="#ffe3b8" /> : null}
    </group>
  )
}

function Room({ signText, lamps }: { signText: string; lamps: boolean }) {
  const m = useMuseumMaterials()
  const floor = useMemo(() => {
    const t = woodTexture().clone()
    t.repeat.set(4, 6)
    t.needsUpdate = true
    return t
  }, [])
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -D / 2]}>
        <planeGeometry args={[W * 2, D]} />
        <meshStandardMaterial map={floor} roughness={0.55} />
      </mesh>
      {/* walls and ceiling */}
      {[-1, 1].map((s) => (
        <mesh key={s} material={m.wall} position={[s * W, H / 2, -D / 2]}>
          <boxGeometry args={[0.3, H, D]} />
        </mesh>
      ))}
      <mesh material={m.wall} position={[0, H / 2, -D]}>
        <boxGeometry args={[W * 2, H, 0.3]} />
      </mesh>
      {/* entrance wall with the doorway back to the museum */}
      {[-1, 1].map((s) => (
        <mesh key={`e${s}`} material={m.wall} position={[s * (W / 2 + 1.05), H / 2, 0]}>
          <boxGeometry args={[W - 2.1, H, 0.3]} />
        </mesh>
      ))}
      <mesh material={m.wall} position={[0, (H + 4.2) / 2, 0]}>
        <boxGeometry args={[2.1 * 2, H - 4.2, 0.3]} />
      </mesh>
      <mesh position={[0, 2.1, 0.2]}>
        <planeGeometry args={[4.2, 4.2]} />
        <meshBasicMaterial color="#ffd9a0" toneMapped={false} />
      </mesh>
      <mesh position={[0, H + 0.1, -D / 2]}>
        <boxGeometry args={[W * 2, 0.2, D]} />
        <meshStandardMaterial color="#0e1724" roughness={0.9} />
      </mesh>
      {/* coffered ceiling beams in dark wood with a gold edge */}
      {Array.from({ length: 5 }, (_, i) => -2 - i * 4.5).map((z) => (
        <mesh key={z} material={WOOD_TRIM} position={[0, H - 0.15, z]}>
          <boxGeometry args={[W * 2, 0.3, 0.3]} />
        </mesh>
      ))}
      <mesh material={m.gold} position={[0, H - 0.32, -D / 2]}>
        <boxGeometry args={[0.06, 0.04, D]} />
      </mesh>
      {/* reading table with two brass lamps */}
      <group position={[0, 0, -11]}>
        <mesh material={WOOD_TRIM} position={[0, 0.76, 0]}>
          <boxGeometry args={[1.6, 0.08, 5.2]} />
        </mesh>
        {[-1, 1].flatMap((sx) =>
          [-1, 1].map((sz) => (
            <mesh key={`${sx}${sz}`} material={WOOD_DARK} position={[sx * 0.7, 0.37, sz * 2.4]}>
              <boxGeometry args={[0.1, 0.74, 0.1]} />
            </mesh>
          )),
        )}
        {[-1.4, 1.4].map((z) => (
          <group key={z} position={[0, 0.8, z]}>
            <mesh material={m.gold} position={[0, 0.2, 0]}>
              <cylinderGeometry args={[0.02, 0.06, 0.4, 10]} />
            </mesh>
            <mesh position={[0, 0.44, 0]}>
              <sphereGeometry args={[0.13, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color="#1f3a2a" metalness={0.4} roughness={0.4} side={2} />
            </mesh>
            <mesh position={[0, 0.4, 0]}>
              <sphereGeometry args={[0.05, 10, 8]} />
              <meshBasicMaterial color="#ffe6b8" toneMapped={false} />
            </mesh>
            {lamps ? <pointLight position={[0, 0.38, 0]} intensity={14} distance={5} decay={1.6} color="#ffd9a0" /> : null}
          </group>
        ))}
      </group>
      {/* gold sign above the back bookcases */}
      <TextPlane position={[0, 5.9, -D + 0.2]} lines={[{ text: signText.toUpperCase(), size: 0.42, weight: 500, color: '#a8834a', tracking: 0.18 }]} height={0.8} padding={0.1} resolution={180} />
      <mesh material={m.gold} position={[0, 5.42, -D + 0.18]}>
        <boxGeometry args={[4.2, 0.04, 0.04]} />
      </mesh>
    </group>
  )
}

/** Third-person visitor: W/S walk, A/D turn, drag to look, click a book; `visit` walks to a niche. */
function Walker({
  apiRef,
  eye,
  reducedMotion,
  onView,
  onReady,
}: {
  apiRef: React.RefObject<LibraryApi | null>
  eye: boolean
  reducedMotion: boolean
  onView: (i: number | null) => void
  onReady: () => void
}) {
  const visitorRef = useRef<Group>(null)
  const motion = useRef(createMotion())
  const { gl, camera, scene } = useThree()
  const st = useRef({ yaw: 0, dragYaw: 0, pitch: 0, keys: {} as Record<string, boolean>, goal: null as null | { x: number; z: number; yaw: number; i: number }, ready: false, snap: true })
  const look = useMemo(() => new Vector3(0, 1.8, -10), [])
  const cb = useRef({ onView, onReady, reducedMotion, eye })
  useEffect(() => {
    cb.current = { onView, onReady, reducedMotion, eye }
  })
  const view = useCallback((i: number | null) => cb.current.onView(i), [])

  useEffect(() => {
    apiRef.current = {
      visit: (i) => {
        const s = nicheSlot(i).stand
        const v = visitorRef.current
        if (cb.current.reducedMotion && v) {
          v.position.set(s.x, 0, s.z)
          st.current.yaw = s.yaw
          st.current.snap = true
          view(i)
          return
        }
        st.current.goal = { ...s, i }
      },
    }
  }, [apiRef, view])

  useEffect(() => {
    const KEYS = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      if (!KEYS.includes(k) || e.metaKey || e.ctrlKey || e.altKey) return
      const t = e.target as HTMLElement | null
      if (t?.closest?.('input, textarea, select, [contenteditable]')) return
      if (k.startsWith('arrow') && t && t !== document.body && t.tagName !== 'CANVAS') return
      st.current.keys[k] = true
      st.current.goal = null
      if (k.startsWith('arrow')) e.preventDefault()
    }
    const up = (e: KeyboardEvent) => {
      st.current.keys[e.key.toLowerCase()] = false
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [])

  useEffect(() => {
    const el = gl.domElement
    let drag: { x: number; y: number; moved: boolean } | null = null
    const ray = new Raycaster()
    const ndc = new Vector2()
    const down = (e: PointerEvent) => {
      drag = { x: e.clientX, y: e.clientY, moved: false }
    }
    const move = (e: PointerEvent) => {
      if (!drag) return
      const dx = e.clientX - drag.x
      const dy = e.clientY - drag.y
      if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true
      if (!drag.moved) return
      st.current.yaw -= dx * 0.004
      st.current.pitch = Math.max(-0.5, Math.min(0.5, st.current.pitch - dy * 0.003))
      drag.x = e.clientX
      drag.y = e.clientY
    }
    const upFn = (e: PointerEvent) => {
      if (drag && !drag.moved && e.target === el) {
        const r = el.getBoundingClientRect()
        ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
        ray.setFromCamera(ndc, camera)
        const hit = ray.intersectObjects(scene.children, true).find((h) => h.object.userData.pub !== undefined)
        view(hit ? (hit.object.userData.pub as number) : null)
      }
      drag = null
    }
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', upFn)
    return () => {
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', upFn)
    }
  }, [gl, camera, scene, view])

  useFrame(({ camera: cam }, rawDt) => {
    const v = visitorRef.current
    if (!v) return
    const s = st.current
    if (!s.ready) {
      s.ready = true
      v.position.set(0, 0, -2)
      cb.current.onReady()
    }
    const dt = Math.min(rawDt, 0.05)
    const a = v.position
    let moving = false
    if (s.goal) {
      const g = s.goal
      const dx = g.x - a.x
      const dz = g.z - a.z
      const d = Math.hypot(dx, dz)
      const step = 2.4 * dt
      if (d <= step) {
        a.x = g.x
        a.z = g.z
        const dy = ((g.yaw - s.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI
        s.yaw += dy * Math.min(1, dt * 5)
        if (Math.abs(dy) < 0.02) {
          view(g.i)
          s.goal = null
        }
      } else {
        a.x += (dx / d) * step
        a.z += (dz / d) * step
        const want = Math.atan2(-dx, -dz)
        const dy = ((want - s.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI
        s.yaw += dy * Math.min(1, dt * 5)
        moving = true
      }
    } else {
      const k = s.keys
      const f = (k.w || k.arrowup ? 1 : 0) - (k.s || k.arrowdown ? 1 : 0)
      const t = (k.a || k.arrowleft ? 1 : 0) - (k.d || k.arrowright ? 1 : 0)
      s.yaw += t * dt * 1.8
      if (f) {
        a.x += -Math.sin(s.yaw) * f * 2.4 * dt
        a.z += -Math.cos(s.yaw) * f * 2.4 * dt
        moving = true
      }
    }
    // stay in the room and off the reading table
    a.x = Math.max(-5.7, Math.min(5.7, a.x))
    a.z = Math.max(-D + 1.6, Math.min(-0.8, a.z))
    if (Math.abs(a.x) < 1.2 && a.z < -7.9 && a.z > -14.1) {
      const toSide = 1.2 - Math.abs(a.x)
      const toEnd = Math.min(a.z + 14.1, -7.9 - a.z)
      if (toSide < toEnd) a.x = Math.sign(a.x || 1) * 1.2
      else a.z = a.z + 14.1 < -7.9 - a.z ? -14.1 : -7.9
    }
    v.rotation.y = s.yaw
    motion.current.moving = moving
    motion.current.rate = 1
    const lookYaw = s.yaw
    const fx = -Math.sin(lookYaw)
    const fz = -Math.cos(lookYaw)
    const reduced = cb.current.reducedMotion
    let cp: Vector3
    let lt: Vector3
    if (cb.current.eye) {
      cp = new Vector3(a.x, 1.65, a.z)
      lt = new Vector3(a.x + fx * 5, 1.65 + s.pitch * 5, a.z + fz * 5)
    } else {
      cp = new Vector3(Math.max(-6.4, Math.min(6.4, a.x - fx * 3.3)), 2.35, Math.min(-0.5, a.z - fz * 3.3))
      lt = new Vector3(a.x + fx * 3.2, 1.75 + s.pitch * 4, a.z + fz * 3.2)
    }
    const k = s.snap || reduced ? 1 : Math.min(1, dt * (cb.current.eye ? 10 : 3))
    cam.position.lerp(cp, k)
    look.lerp(lt, s.snap || reduced ? 1 : Math.min(1, dt * 5))
    cam.lookAt(look)
    s.snap = false
  })
  return <VisitorFigure groupRef={visitorRef} motionRef={motion} visible={!eye} />
}

export function LibraryScene({
  books,
  settings,
  signText,
  ariaLabel,
  viewing,
  eye,
  reducedMotion,
  apiRef,
  onView,
  onReady,
}: {
  books: LibraryBook[]
  settings: QualitySettings
  signText: string
  ariaLabel: string
  viewing: number | null
  eye: boolean
  reducedMotion: boolean
  apiRef: React.RefObject<LibraryApi | null>
  onView: (i: number | null) => void
  onReady: () => void
}) {
  const light = settings.quality === 'light'
  return (
    <Canvas
      dpr={settings.dpr}
      gl={{ antialias: settings.antialias, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.1 }}
      camera={{ fov: 55, near: 0.1, far: 120, position: [0, 2.35, 1.3] }}
      onCreated={({ scene }) => {
        scene.background = new Color('#0a0d12')
        scene.fog = new FogExp2(0x0a0d12, 0.025)
      }}
      aria-label={ariaLabel}
      role="img"
      tabIndex={0}
      data-museum-stage="true"
    >
      <hemisphereLight args={[0xffe8c8, 0x1a120c, light ? 2.2 : 1.2]} />
      <directionalLight position={[0, 12, 6]} intensity={0.6} color="#fff0d8" />
      <Room signText={signText} lamps={!light} />
      <Bookcases />
      {books.slice(0, 6).map((b, i) => (
        <NicheBook key={b.slug} book={b} index={i} lit={viewing === i} spot={!light} />
      ))}
      <Walker apiRef={apiRef} eye={eye} reducedMotion={reducedMotion} onView={onView} onReady={onReady} />
    </Canvas>
  )
}
