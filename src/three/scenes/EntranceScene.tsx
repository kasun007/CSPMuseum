'use client'

import { MeshReflectorMaterial } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import { ACESFilmicToneMapping, CanvasTexture, Fog, Object3D, Shape, SRGBColorSpace, TextureLoader, Vector3, type Group, type PointLight, type Texture } from 'three'
import { Column } from '../objects/Column'
import { Doors, easeInOut } from '../objects/Doors'
import { marbleTexture } from '../objects/marble'
import { useMuseumMaterials } from '../objects/materials'
import { createMotion, VisitorFigure } from '../objects/VisitorFigure'
import type { QualitySettings } from '../quality'

/*
 * The museum entrance, ported from design/museum-concept/scene.html `entrance()`:
 * a marble portico at night — five steps, ten fluted columns, a navy back wall with a lit
 * doorway in a gold frame, an entablature with the gold inscription, a pediment with a navy
 * tympanum and the CSP owl medallion, two lamp posts, moonlight and a reflective floor.
 */

const Z = -26
const CW = 42
const BASE_Y = 2.5
export const ENTRANCE_CAMERA = { position: [0, 3.6, 36] as const, target: [0, 9, Z] as const, fov: 48 }


function textCanvas(text: string, color: string) {
  const c = document.createElement('canvas')
  c.width = 3000
  c.height = 220
  const g = c.getContext('2d')!
  const family = getComputedStyle(document.documentElement).getPropertyValue('--font-sans').trim() || 'sans-serif'
  g.font = `500 118px ${family}`
  g.fillStyle = color
  g.textAlign = 'center'
  g.textBaseline = 'alphabetic'
  ;(g as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = '22px'
  g.fillText(text, c.width / 2, 150)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 8
  return t
}

function Inscription({ text }: { text: string }) {
  const { map, emissive } = useMemo(() => ({ map: textCanvas(text, '#a8834a'), emissive: textCanvas(text, '#ffffff') }), [text])
  useEffect(
    () => () => {
      map.dispose()
      emissive.dispose()
    },
    [map, emissive],
  )
  return (
    <mesh position={[0, BASE_Y + 15, Z + 1.72]}>
      <planeGeometry args={[30, 1.5]} />
      <meshStandardMaterial map={map} transparent metalness={0.9} roughness={0.3} emissive="#5a4318" emissiveMap={emissive} emissiveIntensity={0.9} />
    </mesh>
  )
}

function OwlMedallion() {
  const m = useMuseumMaterials()
  const ref = useRef<Texture | null>(null)
  const mat = useRef<import('three').MeshStandardMaterial>(null)
  useEffect(() => {
    let alive = true
    new TextureLoader().loadAsync('/brand/logo-owl.jpg').then((t) => {
      if (!alive || !mat.current) return t.dispose()
      t.colorSpace = SRGBColorSpace
      ref.current = t
      mat.current.map = t
      mat.current.needsUpdate = true
    })
    return () => {
      alive = false
      ref.current?.dispose()
    }
  }, [])
  const y = BASE_Y + 18.45
  return (
    <group position={[0, y, Z + 1.66]}>
      <mesh>
        <circleGeometry args={[1.35, 48]} />
        <meshStandardMaterial ref={mat} color="#ffffff" roughness={0.5} />
      </mesh>
      <mesh material={m.gold}>
        <torusGeometry args={[1.42, 0.1, 12, 64]} />
      </mesh>
    </group>
  )
}

function Pediment() {
  const m = useMuseumMaterials()
  const { outer, inner } = useMemo(() => {
    const outer = new Shape()
    outer.moveTo(-CW / 2 - 0.6, 0)
    outer.lineTo(CW / 2 + 0.6, 0)
    outer.lineTo(0, 5.2)
    outer.lineTo(-CW / 2 - 0.6, 0)
    const inner = new Shape()
    inner.moveTo(-CW / 2 + 1.4, 0)
    inner.lineTo(CW / 2 - 1.4, 0)
    inner.lineTo(0, 4.1)
    inner.lineTo(-CW / 2 + 1.4, 0)
    return { outer, inner }
  }, [])
  return (
    <>
      <mesh material={m.marble} position={[0, BASE_Y + 16.55, Z - 1.6]}>
        <extrudeGeometry args={[outer, { depth: 3.2, bevelEnabled: false }]} />
      </mesh>
      <mesh material={m.navy} position={[0, BASE_Y + 16.85, Z + 1.62]}>
        <shapeGeometry args={[inner]} />
      </mesh>
    </>
  )
}

/** Where the doors stand and where the vestibule behind them ends. */
export const DOOR_Z = Z - 3.0
const DW = 6
const DH = 10.5
const VZ0 = Z - 3.9
const VL = 12
const VW = 8.6
const VH = 11.5

/** Back wall with the doorway opening, gold frame, stylobate, doors, light leaks and the lit vestibule. */
function Doorway({ openRef }: { openRef: React.RefObject<number> }) {
  const m = useMuseumMaterials()
  const side = (CW - 2) / 2 - DW / 2
  const vz = VZ0 - VL / 2
  return (
    <group>
      {[-1, 1].map((sx) => (
        <mesh key={sx} material={m.navy} position={[sx * (DW / 2 + side / 2), BASE_Y + 7.5, Z - 3.4]}>
          <boxGeometry args={[side, 15, 1]} />
        </mesh>
      ))}
      <mesh material={m.navy} position={[0, BASE_Y + DH + (15 - DH) / 2, Z - 3.4]}>
        <boxGeometry args={[DW, 15 - DH, 1]} />
      </mesh>
      {[-1, 1].map((sx) => (
        <mesh key={`j${sx}`} material={m.gold} position={[sx * (DW / 2 + 0.3), BASE_Y + 5.4, DOOR_Z]}>
          <boxGeometry args={[0.6, 11.6, 0.6]} />
        </mesh>
      ))}
      <mesh material={m.gold} position={[0, BASE_Y + DH + 0.3, DOOR_Z]}>
        <boxGeometry args={[DW + 1.2, 0.6, 0.6]} />
      </mesh>
      {/* stylobate under the colonnade: the floor between the top step and the doors */}
      <mesh material={m.marble} position={[0, BASE_Y / 2, DOOR_Z]}>
        <boxGeometry args={[CW + 0.6, BASE_Y, 6.4]} />
      </mesh>
      <Doors width={DW} height={DH} openRef={openRef} position={[0, BASE_Y, DOOR_Z]} />
      {/* warm light leaking through the gap between the leaves and under them */}
      <mesh position={[0, BASE_Y + DH / 2, DOOR_Z - 0.14]}>
        <planeGeometry args={[0.08, DH - 0.1]} />
        <meshBasicMaterial color="#ffd9a0" toneMapped={false} />
      </mesh>
      <mesh position={[0, BASE_Y + 0.05, DOOR_Z - 0.14]}>
        <planeGeometry args={[DW, 0.1]} />
        <meshBasicMaterial color="#ffd9a0" toneMapped={false} />
      </mesh>
      {/* the vestibule: marble floor, navy walls with gold rail, the hall door glowing at the end */}
      <mesh material={m.marble} position={[0, BASE_Y - 0.1, vz]}>
        <boxGeometry args={[VW, 0.2, VL]} />
      </mesh>
      {[-1, 1].map((sx) => (
        <group key={`v${sx}`}>
          <mesh material={m.navy} position={[(sx * VW) / 2, BASE_Y + VH / 2, vz]}>
            <boxGeometry args={[0.4, VH, VL]} />
          </mesh>
          <mesh material={m.gold} position={[sx * (VW / 2 - 0.02), BASE_Y + 1.14, vz]}>
            <boxGeometry args={[0.42, 0.08, VL]} />
          </mesh>
          <mesh material={m.gold} position={[sx * 2.25, BASE_Y + 3, VZ0 - VL + 0.25]}>
            <boxGeometry args={[0.3, 6, 0.5]} />
          </mesh>
        </group>
      ))}
      <mesh material={m.navy} position={[0, BASE_Y + VH, vz]}>
        <boxGeometry args={[VW, 0.4, VL]} />
      </mesh>
      <mesh material={m.navy} position={[0, BASE_Y + VH / 2, VZ0 - VL]}>
        <boxGeometry args={[VW, VH, 0.4]} />
      </mesh>
      <mesh position={[0, BASE_Y + 3, VZ0 - VL + 0.22]}>
        <planeGeometry args={[4.2, 6]} />
        <meshBasicMaterial color="#ffd9a0" toneMapped={false} />
      </mesh>
    </group>
  )
}

const DOOR_LIGHTS = [
  { pos: [0, BASE_Y + 5, Z + 2.5], dim: 50, full: 170, dist: 20, color: '#ffc886' },
  { pos: [0, BASE_Y + 8, VZ0 - VL / 2], dim: 12, full: 70, dist: 14, color: '#ffc886' },
  { pos: [0, BASE_Y + 5, VZ0 - VL + 2], dim: 6, full: 35, dist: 10, color: '#ffd9a0' },
] as const

/** Warm lights at the door and in the vestibule: dim while closed, full once open (light tier: one interior light). */
function DoorLights({ openRef, light }: { openRef: React.RefObject<number>; light: boolean }) {
  const refs = useRef<(PointLight | null)[]>([])
  const spec = light ? DOOR_LIGHTS.slice(0, 2) : DOOR_LIGHTS
  useFrame(() => {
    const f = openRef.current ?? 0
    spec.forEach((l, i) => {
      const el = refs.current[i]
      if (el) el.intensity = l.dim + (l.full - l.dim) * f
    })
  })
  return (
    <>
      {spec.map((l, i) => (
        <pointLight
          key={i}
          ref={(el) => {
            refs.current[i] = el
          }}
          position={[l.pos[0], l.pos[1], l.pos[2]]}
          intensity={l.dim}
          distance={l.dist}
          decay={1.8}
          color={l.color}
        />
      ))}
    </>
  )
}

function Portico({ inscription, settings, openRef }: { inscription: string; settings: QualitySettings; openRef: React.RefObject<number> }) {
  const m = useMuseumMaterials()
  const sh = settings.shadows
  const xs = useMemo(() => Array.from({ length: 10 }, (_, i) => -CW / 2 + 2.4 + (i * (CW - 4.8)) / 9), [])
  return (
    <group>
      {/* steps */}
      {Array.from({ length: 5 }, (_, i) => (
        <mesh key={i} material={m.marble} position={[0, 0.25 + i * 0.5, Z + 5 - i * 0.7]} castShadow={sh} receiveShadow={sh}>
          <boxGeometry args={[CW + 8 - i * 1.2, 0.5, 10 - i * 1.4]} />
        </mesh>
      ))}
      <Doorway openRef={openRef} />
      {/* columns */}
      {xs.map((x) => (
        <Column key={x} position={[x, BASE_Y, Z]} shadows={sh} segments={settings.quality === 'light' ? 40 : 80} />
      ))}
      {/* entablature, inscription and gold band */}
      <mesh material={m.marble} position={[0, BASE_Y + 15, Z]} castShadow={sh}>
        <boxGeometry args={[CW + 0.6, 2.8, 3.4]} />
      </mesh>
      <Inscription text={inscription} />
      <mesh material={m.gold} position={[0, BASE_Y + 16.45, Z]}>
        <boxGeometry args={[CW + 0.8, 0.16, 3.5]} />
      </mesh>
      <Pediment />
      <OwlMedallion />
      {/* lamp posts */}
      {[-28, 28].map((x) => (
        <group key={x} position={[x, 0, Z + 18]}>
          <mesh material={m.gold} position={[0, 3, 0]}>
            <cylinderGeometry args={[0.12, 0.18, 6, 12]} />
          </mesh>
          <mesh position={[0, 6.2, 0]}>
            <sphereGeometry args={[0.45, 16, 12]} />
            <meshBasicMaterial color="#ffe0a8" toneMapped={false} />
          </mesh>
          {settings.quality !== 'light' ? <pointLight position={[0, 6.2, 0]} intensity={400} distance={18} decay={1.8} color="#ffd090" /> : null}
        </group>
      ))}
    </group>
  )
}

function Ground({ settings }: { settings: QualitySettings }) {
  const tex = useMemo(() => {
    const t = marbleTexture({ base: '#6f6b66', veins: 14, tiles: 4, size: Math.round(1024 * settings.textureScale), seed: 5 }).clone()
    t.repeat.set(26, 26)
    t.needsUpdate = true
    return t
  }, [settings.textureScale])
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[260, 260]} />
      {settings.reflections ? (
        <MeshReflectorMaterial map={tex} resolution={1024} mirror={0.6} mixStrength={1.2} mixBlur={0} blur={[0, 0]} roughness={0.3} metalness={0} depthScale={0} />
      ) : (
        <meshStandardMaterial map={tex} roughness={0.3} metalness={0} />
      )}
    </mesh>
  )
}

function Lights({ settings }: { settings: QualitySettings }) {
  const keyTarget = useMemo(() => {
    const o = new Object3D()
    o.position.set(0, BASE_Y + 12, Z)
    return o
  }, [])
  const ups = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => {
        const x = -CW / 2 + 2.4 + (i * (CW - 4.8)) / 9
        const o = new Object3D()
        o.position.set(x, BASE_Y + 12, Z)
        return { x, target: o }
      }),
    [],
  )
  const light = settings.quality === 'light'
  return (
    <>
      <hemisphereLight args={[0x5d7aa0, 0x0a0d12, light ? 1.6 : 0.55]} />
      <directionalLight
        position={[-30, 40, 30]}
        intensity={1.4}
        color="#b9c9ff"
        castShadow={settings.shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-40}
        shadow-camera-right={40}
        shadow-camera-top={40}
        shadow-camera-bottom={-10}
        shadow-camera-far={120}
      />
      <primitive object={keyTarget} />
      <spotLight position={[0, 3, 30]} target={keyTarget} intensity={light ? 5200 : 2800} distance={90} angle={0.42} penumbra={0.6} decay={1.4} color="#fff0d8" />
      {/* column uplights (full tier only: ten spotlights) */}
      {settings.quality === 'full'
        ? ups.map(({ x, target }) => (
            <group key={x}>
              <primitive object={target} />
              <spotLight position={[x, 0.4, Z + 3.2]} target={target} intensity={270} distance={22} angle={0.3} penumbra={0.7} decay={1.6} color="#ffe1b5" />
            </group>
          ))
        : null}
    </>
  )
}

/** Step fronts of the portico (walkthrough `stepY`): the visitor rises 0.5 m at each. */
function stepY(z: number) {
  let y = 0
  ;[-16, -17.4, -18.8, -20.2, -21.6].forEach((f, i) => {
    if (z < f) y = 0.5 * (i + 1)
  })
  return y
}

export type EntranceMode = 'tour' | 'enter' | 'exit' | null
export type EntrancePhase = 'idle' | 'approach' | 'climb' | 'wait' | 'doors' | 'through' | 'reduced' | 'out' | 'closing' | 'return' | 'done'
export type EntranceDebug = { phase: EntrancePhase; visitorZ: number; door: number; cam: [number, number, number] }

/**
 * The entry sequence (design/walkthrough `startIntro`): the visitor crosses the forecourt from
 * z ≈ +22, climbs the steps (feet follow each step), stops 2 m from the doors, the doors swing
 * open over 1.8 s while the camera rises and pulls back, and the visitor walks through; once the
 * camera is past the doorway `onDone` fires (the page then fades into Hall 1).
 * "enter" walks 1.5× faster than "tour". "exit" plays it backwards: the visitor steps out and the
 * doors close behind them. Paused = everything frozen, doors included.
 * Reduced motion: no walk or glide — the doors show open for 1 s, then `onDone`.
 */
function Sequence({
  mode,
  paused,
  reducedMotion,
  openRef,
  onPhase,
  onDone,
  debugRef,
}: {
  mode: EntranceMode
  paused: boolean
  reducedMotion: boolean
  openRef: React.RefObject<number>
  onPhase: (p: EntrancePhase) => void
  onDone: () => void
  debugRef?: React.RefObject<EntranceDebug | null>
}) {
  const visitor = useRef<Group>(null)
  const motion = useRef(createMotion())
  const st = useRef({ phase: 'idle' as EntrancePhase, wait: 0, t0: 0, door: null as null | { from: number; to: number; t: number }, exitT: 0 })
  const look = useMemo(() => new Vector3(...ENTRANCE_CAMERA.target), [])
  const home = useMemo(() => new Vector3(...ENTRANCE_CAMERA.position), [])
  const cb = useRef({ onPhase, onDone })
  useEffect(() => {
    cb.current = { onPhase, onDone }
  })
  const setPhase = useCallback((p: EntrancePhase) => {
    st.current.phase = p
    cb.current.onPhase(p)
  }, [])

  /* start a sequence */
  useEffect(() => {
    const v = visitor.current
    const s = st.current
    s.door = null
    if (!mode) {
      s.phase = 'idle'
      return
    }
    s.t0 = performance.now()
    if (mode === 'exit') {
      if (reducedMotion) {
        openRef.current = 0
        setPhase('done')
        cb.current.onDone()
        return
      }
      openRef.current = 1
      v?.position.set(0, 0, DOOR_Z - 2.2)
      motion.current.baseY = BASE_Y
      if (v) v.rotation.y = Math.PI
      s.exitT = 0
      setPhase('out')
      return
    }
    openRef.current = 0
    if (reducedMotion) {
      openRef.current = 1
      setPhase('reduced')
      return
    }
    v?.position.set(0, 0, 22)
    if (v) v.rotation.y = 0
    motion.current.baseY = 0
    setPhase('approach')
  }, [mode, reducedMotion, openRef, setPhase])

  useFrame(({ camera }, rawDt) => {
    const s = st.current
    const v = visitor.current
    const dt = Math.min(rawDt, 0.05)
    if (debugRef) debugRef.current = { phase: s.phase, visitorZ: v?.position.z ?? 0, door: (openRef.current ?? 0) * 100, cam: [camera.position.x, camera.position.y, camera.position.z] }
    if (!mode) {
      camera.position.copy(home)
      look.set(...ENTRANCE_CAMERA.target)
      camera.lookAt(look)
      return
    }
    if (s.phase === 'idle' || s.phase === 'done') return
    if (s.phase === 'reduced') {
      // hero view, doors open, no movement; a cut after 1 s
      camera.position.copy(home)
      camera.lookAt(look)
      if (performance.now() - s.t0 >= 1000) {
        setPhase('done')
        cb.current.onDone()
      }
      return
    }
    if (paused || !v) return

    // the doors (frozen with everything else while paused)
    if (s.door) {
      const d = s.door
      d.t = Math.min(1, d.t + dt / 1.8)
      openRef.current = d.from + (d.to - d.from) * easeInOut(d.t)
      if (d.t >= 1) {
        s.door = null
        if (s.phase === 'doors') setPhase('through')
        else if (s.phase === 'closing') {
          s.exitT = 0
          setPhase('return')
        }
      }
    }

    const a = v.position
    let moving = false
    if (mode === 'exit') {
      if (s.phase === 'out') {
        a.z += 2.2 * dt
        moving = true
        if (a.z >= DOOR_Z + 3.2) {
          s.door = { from: openRef.current ?? 1, to: 0, t: 0 }
          setPhase('closing')
        }
        camera.position.lerp(new Vector3(0, BASE_Y + 3.2, DOOR_Z + 9), Math.min(1, dt * 3))
        look.lerp(new Vector3(0, BASE_Y + 2.6, a.z - 1), Math.min(1, dt * 2))
      } else if (s.phase === 'return') {
        s.exitT += dt
        camera.position.lerp(home, Math.min(1, dt * 1.5))
        look.lerp(new Vector3(...ENTRANCE_CAMERA.target), Math.min(1, dt * 1.5))
        if (s.exitT > 1.8) {
          setPhase('done')
          cb.current.onDone()
        }
      }
      motion.current.baseY = stepY(a.z) * 0.9 + motion.current.baseY * 0.1
      motion.current.moving = moving
      motion.current.rate = 0.7
      camera.lookAt(look)
      return
    }

    const speed = mode === 'enter' ? 4.2 : 2.8
    const walkTo = (zt: number) => {
      const step = speed * dt
      if (a.z - zt <= step) {
        a.z = zt
        return true
      }
      a.z -= step
      return false
    }
    if (s.phase === 'approach') {
      moving = true
      if (walkTo(-15.4)) setPhase('climb')
    } else if (s.phase === 'climb') {
      moving = true
      if (walkTo(DOOR_Z + 2)) {
        s.wait = mode === 'enter' ? 2 / 3 : 1
        setPhase('wait')
      }
    } else if (s.phase === 'wait') {
      s.wait -= dt
      if (s.wait <= 0) {
        s.door = { from: 0, to: 1, t: 0 }
        setPhase('doors')
      }
    } else if (s.phase === 'through') {
      moving = true
      walkTo(DOOR_Z - 9)
      if (camera.position.z < DOOR_Z - 1.9) {
        setPhase('done')
        cb.current.onDone()
      }
    }
    motion.current.baseY = stepY(a.z) * 0.9 + motion.current.baseY * 0.1
    motion.current.moving = moving
    motion.current.rate = speed / 3.5
    const by = motion.current.baseY
    if (s.phase === 'doors') {
      // rise and pull back so both leaves are seen opening
      camera.position.lerp(new Vector3(0, by + 5.6, a.z + 11), Math.min(1, dt * 0.9))
      look.lerp(new Vector3(0, by + 4.6, DOOR_Z - 1), Math.min(1, dt * 2))
    } else {
      camera.position.lerp(new Vector3(a.x, by + 2.4, a.z + 5), Math.min(1, dt * 1.6))
      look.lerp(new Vector3(a.x, by + 1.8, a.z - 8), Math.min(1, dt * 2))
    }
    camera.lookAt(look)
  })
  return <VisitorFigure groupRef={visitor} motionRef={motion} visible={Boolean(mode) && !reducedMotion} />
}

export function EntranceScene({
  settings,
  inscription,
  ariaLabel,
  mode,
  paused,
  reducedMotion,
  onPhase,
  onDone,
  debugRef,
}: {
  settings: QualitySettings
  inscription: string
  ariaLabel: string
  mode: EntranceMode
  paused: boolean
  reducedMotion: boolean
  onPhase: (p: EntrancePhase) => void
  onDone: () => void
  debugRef?: React.RefObject<EntranceDebug | null>
}) {
  const openRef = useRef(0)
  return (
    <Canvas
      shadows={settings.shadows}
      dpr={settings.dpr}
      gl={{ antialias: settings.antialias, alpha: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.1 }}
      camera={{ fov: ENTRANCE_CAMERA.fov, near: 0.1, far: 500, position: [...ENTRANCE_CAMERA.position] }}
      onCreated={({ scene }) => {
        if (settings.fog) scene.fog = new Fog(0x0b1320, 40, 120)
      }}
      aria-label={ariaLabel}
      role="img"
    >
      <Lights settings={settings} />
      <DoorLights openRef={openRef} light={settings.quality === 'light'} />
      <Ground settings={settings} />
      <Portico inscription={inscription} settings={settings} openRef={openRef} />
      <Sequence mode={mode} paused={paused} reducedMotion={reducedMotion} openRef={openRef} onPhase={onPhase} onDone={onDone} debugRef={debugRef} />
    </Canvas>
  )
}
