'use client'

import { MeshReflectorMaterial } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import { ACESFilmicToneMapping, CanvasTexture, Color, FogExp2, Object3D, Raycaster, SRGBColorSpace, Vector2, Vector3, type Group, type SpotLight } from 'three'
import { PedestalBust } from '../objects/Bust'
import { DisplayCase, type CaseBook } from '../objects/DisplayCase'
import { Doors } from '../objects/Doors'
import { marbleTexture } from '../objects/marble'
import { useMuseumMaterials } from '../objects/materials'
import { PortraitFrame, type PortraitInfo } from '../objects/PortraitFrame'
import { TextPlane } from '../objects/TextPlane'
import { createMotion, VisitorFigure } from '../objects/VisitorFigure'
import { C } from '../palette'
import type { QualitySettings } from '../quality'
import { angleTo, buildTour, bustSpots, collide, hallAt, resumeTour, WALK, type CaseSlot, type PortraitSlot, type WalkJob } from './walkLayout'

export type Viewing = { kind: 'portrait'; index: number } | { kind: 'book'; index: number } | null
export type WalkControl = { auto: boolean; paused: boolean; speed: number; eye: boolean }
export type WalkApi = {
  /** walk (or cut, with reduced motion) to stand in front of a portrait and look at it */
  visit: (portrait: number) => void
  /** start the guided walk again from a hall's entrance */
  restart: (fromHall: number) => void
}

export type MuseumSceneProps = {
  /** sign text per hall, e.g. "Hall 2 · Medieval philosophy" */
  hallSigns: string[]
  entranceSign: string
  endSign: string
  portraits: PortraitInfo[]
  portraitSlots: PortraitSlot[]
  books: CaseBook[]
  caseSlots: CaseSlot[]
  settings: QualitySettings
  reducedMotion: boolean
  control: WalkControl
  start: { x: number; z: number; yaw: number; hall: number }
  viewing: Viewing
  standInLabel: string
  noDatesLabel: string
  ariaLabel: string
  apiRef: React.RefObject<WalkApi | null>
  onHall: (h: number) => void
  onView: (v: Viewing) => void
  onManual: () => void
  onEnd: () => void
  onPose: (x: number, z: number, yaw: number) => void
  onReady: () => void
}

const { L, HW, HH } = WALK

/* ---------------- building ---------------- */

const OPEN = { current: 1 }

/** What you see through the open entry doors: a night sky gradient, dark ground and two lamp-post glows. */
function Forecourt() {
  const m = useMuseumMaterials()
  const sky = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 512
    c.height = 256
    const g = c.getContext('2d')!
    const r = g.createRadialGradient(256, 40, 10, 256, 90, 330)
    r.addColorStop(0, '#22384f')
    r.addColorStop(0.35, '#14263a')
    r.addColorStop(0.8, '#070a10')
    g.fillStyle = r
    g.fillRect(0, 0, 512, 256)
    const t = new CanvasTexture(c)
    t.colorSpace = SRGBColorSpace
    return t
  }, [])
  return (
    <group>
      <mesh position={[0, 8, 9]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[40, 20]} />
        <meshBasicMaterial map={sky} fog={false} />
      </mesh>
      <mesh position={[0, 0.02, 5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[16, 9]} />
        <meshBasicMaterial color="#0b1320" fog={false} />
      </mesh>
      {[-4.5, 4.5].map((x) => (
        <group key={x} position={[x, 0, 7.5]}>
          <mesh material={m.gold} position={[0, 2.2, 0]}>
            <cylinderGeometry args={[0.06, 0.09, 4.4, 8]} />
          </mesh>
          <mesh position={[0, 4.6, 0]}>
            <sphereGeometry args={[0.3, 14, 10]} />
            <meshBasicMaterial color="#ffe0a8" fog={false} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function CrossWall({ z, front, back, glowDoor }: { z: number; front?: string; back?: string; glowDoor?: boolean }) {
  const m = useMuseumMaterials()
  const ow = WALK.DOOR_W
  const oh = WALK.DOOR_H
  const side = (HW * 2 - ow) / 2
  return (
    <group position={[0, 0, z]}>
      {[-1, 1].map((s) => (
        <mesh key={s} material={m.wall} position={[s * (ow / 2 + side / 2), HH / 2, 0]}>
          <boxGeometry args={[side, HH, 0.5]} />
        </mesh>
      ))}
      <mesh material={m.wall} position={[0, oh + (HH - oh) / 2, 0]}>
        <boxGeometry args={[ow, HH - oh, 0.5]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={`j${s}`} material={m.gold} position={[s * (ow / 2 + 0.15), oh / 2, 0]}>
          <boxGeometry args={[0.3, oh, 0.7]} />
        </mesh>
      ))}
      <mesh material={m.gold} position={[0, oh + 0.15, 0]}>
        <boxGeometry args={[ow + 0.6, 0.3, 0.7]} />
      </mesh>
      {glowDoor ? (
        <mesh position={[0, oh / 2, -0.26]}>
          <planeGeometry args={[ow, oh]} />
          <meshBasicMaterial color="#ffd9a0" toneMapped={false} side={2} />
        </mesh>
      ) : null}
      {front ? <TextPlane position={[0, oh + 0.9, 0.28]} lines={[{ text: front, size: 0.36, weight: 400, color: C.tint }]} height={0.64} padding={0.1} resolution={180} /> : null}
      {back ? (
        <TextPlane position={[0, oh + 0.9, -0.28]} rotation={[0, Math.PI, 0]} lines={[{ text: back, size: 0.36, weight: 400, color: C.tint }]} height={0.64} padding={0.1} resolution={180} />
      ) : null}
    </group>
  )
}

function Building({ hallSigns, entranceSign, endSign, settings }: { hallSigns: string[]; entranceSign: string; endSign: string; settings: QualitySettings }) {
  const m = useMuseumMaterials()
  const nh = hallSigns.length
  const len = nh * L + 8
  const zc = -len / 2 + 4
  const tex = useMemo(() => {
    const t = marbleTexture({ base: '#d6d1c6', veins: 14, tiles: 4, size: Math.round(1024 * settings.textureScale), seed: 3 }).clone()
    t.repeat.set(2.5, (2.5 * len) / (HW * 2))
    t.needsUpdate = true
    return t
  }, [settings.textureScale, len])
  const beams = useMemo(() => {
    const zs: number[] = []
    for (let z = 2; z > -len + 4; z -= 5) zs.push(z)
    return zs
  }, [len])
  const posts = useMemo(() => {
    const out: { x: number; z: number }[] = []
    for (let h = 0; h < nh; h++) for (let z = -h * L - 4; z > -h * L - L + 6; z -= WALK.POST_STEP) out.push({ x: -WALK.POST_X, z }, { x: WALK.POST_X, z })
    return out
  }, [nh])
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, zc]}>
        <planeGeometry args={[HW * 2, len]} />
        {settings.reflections ? (
          <MeshReflectorMaterial map={tex} resolution={768} mirror={0.55} mixStrength={1.1} mixBlur={0} blur={[0, 0]} roughness={0.3} metalness={0} depthScale={0} />
        ) : (
          <meshStandardMaterial map={tex} roughness={settings.quality === 'light' ? 0.5 : 0.3} metalness={0} />
        )}
      </mesh>
      {[-1, 1].map((sx) => (
        <group key={sx}>
          <mesh material={m.wall} position={[sx * HW, HH / 2, zc]}>
            <boxGeometry args={[0.5, HH, len]} />
          </mesh>
          <mesh material={m.marble} position={[sx * (HW - 0.05), 0.55, zc]}>
            <boxGeometry args={[0.6, 1.1, len]} />
          </mesh>
          <mesh material={m.gold} position={[sx * (HW - 0.06), 1.14, zc]}>
            <boxGeometry args={[0.62, 0.08, len]} />
          </mesh>
          <mesh material={m.marble} position={[sx * (HW - 0.2), HH - 0.25, zc]}>
            <boxGeometry args={[0.9, 0.5, len]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, HH + 0.2, zc]}>
        <boxGeometry args={[HW * 2, 0.4, len]} />
        <meshStandardMaterial color="#0e1724" roughness={0.9} />
      </mesh>
      <mesh position={[0, HH - 0.01, zc]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3, len - 4]} />
        <meshBasicMaterial color="#4b5a70" />
      </mesh>
      {beams.map((z) => (
        <mesh key={z} material={m.marble} position={[0, HH - 0.1, z]}>
          <boxGeometry args={[HW * 2, 0.5, 0.4]} />
        </mesh>
      ))}
      {/* entry wall (lit door behind the visitor) and a doorway wall at the end of each hall */}
      <CrossWall z={0.25} back={entranceSign} />
      {/* the main doors stand open behind the visitor, onto the night forecourt */}
      <Doors width={WALK.DOOR_W} height={WALK.DOOR_H} openRef={OPEN} position={[0, 0, 0.25]} />
      <Forecourt />
      {hallSigns.map((sign, h) => (
        <CrossWall key={h} z={-(h + 1) * L} front={hallSigns[h + 1] ?? endSign} glowDoor={h === nh - 1} />
      ))}
      {/* hall name on the back of the previous wall, seen on entering each hall */}
      {hallSigns.map((sign, h) => (
        <TextPlane key={`n${h}`} position={[0, WALK.DOOR_H + 0.9, -h * L - 0.28]} rotation={[0, Math.PI, 0]} lines={[{ text: sign, size: 0.36, weight: 400, color: C.tint }]} height={0.64} padding={0.1} resolution={180} />
      ))}
      {bustSpots(nh).map((b, i) => (
        <PedestalBust key={i} position={[b.x, 0, b.z]} scale={WALK.BUST_SCALE} />
      ))}
      {posts.map((p, i) => (
        <mesh key={i} material={m.gold} position={[p.x, 0.48, p.z]}>
          <cylinderGeometry args={[0.04, 0.07, 0.95, 8]} />
        </mesh>
      ))}
    </group>
  )
}

/* ---------------- lights that follow the visitor ---------------- */

function FollowLights({ count, portraitSlots, visitor, hallCount }: { count: number; portraitSlots: PortraitSlot[]; visitor: React.RefObject<Group | null>; hallCount: number }) {
  const lights = useRef<(SpotLight | null)[]>([])
  const targets = useMemo(() => Array.from({ length: count }, () => new Object3D()), [count])
  const bust = useRef<import('three').PointLight>(null)
  const timer = useRef(0)
  useFrame((_, dt) => {
    timer.current -= dt
    const a = visitor.current?.position
    if (!a || timer.current > 0) return
    timer.current = 0.25
    const near = portraitSlots
      .map((p) => ({ p, d: Math.abs(p.z - a.z) }))
      .sort((x, y) => x.d - y.d)
      .slice(0, count)
    near.forEach(({ p }, i) => {
      const s = lights.current[i]
      if (!s) return
      s.position.set(p.side * (HW - 2.6), WALK.PORTRAIT_Y + 2.6, p.z)
      targets[i].position.set(p.side * (HW - 0.3), WALK.PORTRAIT_Y, p.z)
      targets[i].updateMatrixWorld()
    })
    bust.current?.position.set(0, 6, -hallAt(a.z, hallCount) * L - L + 3.2)
  })
  return (
    <>
      {targets.map((t, i) => (
        <group key={i}>
          <primitive object={t} />
          <spotLight
            ref={(el) => {
              lights.current[i] = el
            }}
            target={t}
            color="#ffe3b8"
            intensity={120}
            distance={9}
            angle={0.5}
            penumbra={0.6}
            decay={1.6}
          />
        </group>
      ))}
      <pointLight ref={bust} color="#fff0d8" intensity={20} distance={14} decay={1.6} />
    </>
  )
}

/* ---------------- the visitor controller ---------------- */

function Walker(p: MuseumSceneProps & { visitorRef: React.RefObject<Group | null> }) {
  const { apiRef, visitorRef } = p
  const { camera, gl, scene } = useThree()
  const motion = useRef(createMotion())
  const nh = p.hallSigns.length
  const busts = useMemo(() => bustSpots(nh), [nh])
  const fullTour = useMemo(() => buildTour(nh, p.portraitSlots, p.caseSlots), [nh, p.portraitSlots, p.caseSlots])
  const st = useRef({
    yaw: p.start.yaw,
    dragYaw: 0,
    pitch: 0,
    queue: [] as WalkJob[],
    hall: p.start.hall,
    keys: {} as Record<string, boolean>,
    viewing: null as Viewing,
    snap: true,
    lastPose: '',
    ready: false,
    ended: false,
    /** following a 'Walk here' route (works in both modes) */
    visiting: false,
  })
  const look = useMemo(() => new Vector3(), [])
  // latest props without re-subscribing listeners
  const props = useRef(p)
  useEffect(() => {
    props.current = p
  })

  const setView = useCallback((v: Viewing) => {
    const cur = st.current.viewing
    if (cur?.kind === v?.kind && cur?.index === v?.index) return
    st.current.viewing = v
    props.current.onView(v)
  }, [])

  /* place the visitor; start or resume the guided walk */
  useEffect(() => {
    const v = visitorRef.current
    if (!v) return
    v.position.set(p.start.x, 0, p.start.z)
    st.current.yaw = p.start.yaw
    st.current.snap = true
    st.current.queue = buildTour(nh, p.portraitSlots, p.caseSlots, p.start.hall)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on a new start position
  }, [p.start])

  /* switching auto on resumes from where the visitor stands */
  const wasAuto = useRef(p.control.auto)
  useEffect(() => {
    const v = visitorRef.current
    if (p.control.auto && !wasAuto.current && v) {
      st.current.queue = resumeTour(fullTour, v.position.z, p.portraitSlots, p.caseSlots)
      st.current.ended = false
    }
    wasAuto.current = p.control.auto
  }, [p.control.auto, fullTour, p.portraitSlots, p.caseSlots, visitorRef])

  /* imperative API */
  useEffect(() => {
    apiRef.current = {
      visit: (i) => {
        const s = props.current.portraitSlots[i]
        const v = visitorRef.current
        if (!s || !v) return
        const yaw = s.side < 0 ? Math.PI / 2 : -Math.PI / 2
        if (props.current.reducedMotion) {
          v.position.set(s.side * 2.3, 0, s.z)
          st.current.yaw = yaw
          st.current.snap = true
          st.current.queue = []
          setView({ kind: 'portrait', index: i })
          return
        }
        st.current.visiting = true
        st.current.queue = [
          { t: 'walk', x: v.position.x * 0.3, z: v.position.z },
          { t: 'walk', x: s.side * 2.3, z: s.z },
          { t: 'look', yaw, dur: Number.POSITIVE_INFINITY, portrait: i },
        ]
      },
      restart: (fromHall) => {
        const v = visitorRef.current
        if (!v) return
        v.position.set(0, 0, -fromHall * L - 3)
        st.current.yaw = 0
        st.current.dragYaw = 0
        st.current.snap = true
        st.current.ended = false
        st.current.queue = buildTour(nh, props.current.portraitSlots, props.current.caseSlots, fromHall)
      },
    }
  })

  /* keyboard: W A S D / arrows; pressing one during the guided walk switches to "Walk myself" */
  useEffect(() => {
    const KEYS = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      if (!KEYS.includes(k) || e.metaKey || e.ctrlKey || e.altKey) return
      const t = e.target as HTMLElement | null
      if (t?.closest?.('input, textarea, select, [contenteditable]')) return
      if (k.startsWith('arrow') && t && t !== document.body && t.tagName !== 'CANVAS') return
      st.current.keys[k] = true
      if (st.current.visiting) {
        st.current.visiting = false
        st.current.queue = []
      }
      if (props.current.control.auto) props.current.onManual()
      if (k.startsWith('arrow')) e.preventDefault()
    }
    const up = (e: KeyboardEvent) => {
      st.current.keys[e.key.toLowerCase()] = false
    }
    const blur = () => {
      st.current.keys = {}
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
    }
  }, [])

  /* drag to look, click a portrait or a case */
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
      if (props.current.control.auto) st.current.dragYaw -= dx * 0.004
      else st.current.yaw -= dx * 0.004
      st.current.pitch = Math.max(-0.5, Math.min(0.5, st.current.pitch - dy * 0.003))
      drag.x = e.clientX
      drag.y = e.clientY
    }
    const up = (e: PointerEvent) => {
      if (drag && !drag.moved && e.target === el) {
        const r = el.getBoundingClientRect()
        ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
        ray.setFromCamera(ndc, camera)
        const hit = ray.intersectObjects(scene.children, true).find((h) => h.distance < 30 && (h.object.userData.portrait !== undefined || h.object.userData.book !== undefined))
        if (hit) setView(hit.object.userData.book !== undefined ? { kind: 'book', index: hit.object.userData.book } : { kind: 'portrait', index: hit.object.userData.portrait })
        else setView(null)
      }
      drag = null
    }
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    return () => {
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
  }, [gl, camera, scene, setView])

  useFrame(({ camera }, rawDt) => {
    const v = visitorRef.current
    if (!v) return
    const dt = Math.min(rawDt, 0.05)
    const s = st.current
    const c = props.current.control
    const a = v.position
    let moving = false
    let rate = c.speed
    if (!s.ready) {
      s.ready = true
      props.current.onReady()
    }
    if (s.visiting || (c.auto && !c.paused)) {
      if (s.visiting && s.queue.length === 0) s.visiting = false
      const job = s.queue[0]
      if (job) {
        if (job.t === 'walk') {
          if (job.hall !== undefined && job.hall !== s.hall) {
            s.hall = job.hall
            props.current.onHall(job.hall)
          }
          const dx = job.x - a.x
          const dz = job.z - a.z
          const d = Math.hypot(dx, dz)
          // 'Walk here' moves at walking pace; the guided walk at its own (adjustable) pace
          const step = (s.visiting ? WALK.WALK_SPEED : WALK.AUTO_SPEED * c.speed) * dt
          if (d <= step || d < 0.02) {
            a.x = job.x
            a.z = job.z
            s.queue.shift()
          } else {
            a.x += (dx / d) * step
            a.z += (dz / d) * step
            s.yaw = angleTo(s.yaw, Math.atan2(-dx, -dz), Math.min(1, dt * 5))
            moving = true
          }
        } else if (job.t === 'look') {
          s.yaw = angleTo(s.yaw, job.yaw, Math.min(1, dt * 4))
          setView(job.book !== undefined ? { kind: 'book', index: job.book } : { kind: 'portrait', index: job.portrait! })
          job.dur -= dt * c.speed
          if (job.dur <= 0) {
            s.queue.shift()
            setView(null)
          }
        } else if (job.t === 'end' && !s.ended) {
          s.queue.shift()
          s.ended = true
          props.current.onEnd()
        }
      }
      s.dragYaw *= Math.pow(0.2, dt)
    } else if (!c.auto) {
      const k = s.keys
      const f = (k.w || k.arrowup ? 1 : 0) - (k.s || k.arrowdown ? 1 : 0)
      const t = (k.a || k.arrowleft ? 1 : 0) - (k.d || k.arrowright ? 1 : 0)
      s.yaw += t * dt * WALK.TURN_SPEED
      if (f) {
        a.x += -Math.sin(s.yaw) * f * WALK.WALK_SPEED * dt
        a.z += -Math.cos(s.yaw) * f * WALK.WALK_SPEED * dt
        moving = true
        rate = f > 0 ? 1.3 : 0.9
      }
      collide(a, nh, props.current.caseSlots, busts)
    }
    const h = hallAt(a.z, nh)
    if (h !== s.hall) {
      s.hall = h
      props.current.onHall(h)
    }
    v.rotation.y = s.yaw
    motion.current.moving = moving
    motion.current.rate = rate

    // camera: behind the visitor, or at eye height
    const lookYaw = s.yaw + s.dragYaw
    const fx = -Math.sin(lookYaw)
    const fz = -Math.cos(lookYaw)
    let cx: number, cy: number, cz: number, lx: number, ly: number, lz: number
    if (c.eye) {
      cx = a.x
      cy = WALK.EYE
      cz = a.z
      lx = cx + fx * 5
      lz = cz + fz * 5
      ly = cy + s.pitch * 5
    } else {
      cx = Math.max(-HW + 0.6, Math.min(HW - 0.6, a.x - fx * 3.3))
      cz = Math.min(a.z - fz * 3.3, -0.6)
      cy = 2.35
      // keep the camera on the visitor's side of a doorway wall
      for (let w = 1; w <= nh; w++) {
        const wz = -w * L
        if (a.z < wz && cz > wz - 0.6 && Math.abs(cx) > 1.6) cz = wz - 0.6
      }
      lx = a.x + fx * 3.2
      lz = a.z + fz * 3.2
      ly = 1.75 + s.pitch * 4
    }
    const reduced = props.current.reducedMotion
    const k = s.snap || reduced ? 1 : Math.min(1, dt * (c.eye ? 10 : 3))
    camera.position.lerp(new Vector3(cx, cy, cz), k)
    look.lerp(new Vector3(lx, ly, lz), s.snap || reduced ? 1 : Math.min(1, dt * 5))
    camera.lookAt(look)
    s.snap = false

    const key = `${a.x.toFixed(1)},${a.z.toFixed(1)},${s.yaw.toFixed(2)}`
    if (key !== s.lastPose) {
      s.lastPose = key
      props.current.onPose(a.x, a.z, s.yaw)
    }
  })

  return <VisitorFigure groupRef={visitorRef} motionRef={motion} visible={!p.control.eye} />
}

/**
 * The seven main halls as one walkable building with a visitor, ported from the approved
 * walkthrough (design/walkthrough/index.html). Tiers: full = reflective floor and five
 * following spotlights; simplified = no reflections; light = two spotlights, brighter ambient.
 */
export function MuseumScene(p: MuseumSceneProps) {
  const q = p.settings
  const visitor = useRef<Group>(null)
  const light = q.quality === 'light'
  return (
    <Canvas
      dpr={q.dpr}
      gl={{ antialias: q.antialias, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.1 }}
      camera={{ fov: 55, near: 0.1, far: 400, position: [p.start.x, 2.35, p.start.z + 3.3] }}
      onCreated={({ scene }) => {
        scene.background = new Color('#070a10')
        scene.fog = new FogExp2(0x070a10, 0.02)
      }}
      aria-label={p.ariaLabel}
      role="img"
      tabIndex={0}
      data-museum-stage="true"
    >
      <hemisphereLight args={[0x8090b0, 0x0b0d12, light ? 2.4 : 1.6]} />
      <directionalLight position={[0, 20, 10]} intensity={0.95} color="#dfe7ff" />
      <Building hallSigns={p.hallSigns} entranceSign={p.entranceSign} endSign={p.endSign} settings={q} />
      {p.portraitSlots.map((s) => (
        <PortraitFrame
          key={s.index}
          info={p.portraits[s.index]}
          position={[s.x, WALK.PORTRAIT_Y, s.z]}
          rotationY={s.rotationY}
          scale={WALK.PORTRAIT_SCALE}
          lit={p.viewing?.kind === 'portrait' && p.viewing.index === s.index}
          standInLabel={p.standInLabel}
          noDatesLabel={p.noDatesLabel}
          pickIndex={s.index}
        />
      ))}
      {p.caseSlots.map((c) => (
        <DisplayCase
          key={c.index}
          book={p.books[c.index]}
          position={[c.x, 0, c.z]}
          rotationY={c.rotationY}
          scale={WALK.CASE_SCALE}
          pickIndex={c.index}
          lit={p.viewing?.kind === 'book' && p.viewing.index === c.index}
        />
      ))}
      <FollowLights count={light ? 2 : 5} portraitSlots={p.portraitSlots} visitor={visitor} hallCount={p.hallSigns.length} />
      <Walker {...p} visitorRef={visitor} />
    </Canvas>
  )
}
