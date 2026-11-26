'use client'

import { MeshReflectorMaterial } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { ACESFilmicToneMapping, CanvasTexture, Fog, Object3D, Shape, SRGBColorSpace, TextureLoader, Vector3, type Group, type Texture } from 'three'
import { Column } from '../objects/Column'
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

export type EntranceSceneProps = {
  settings: QualitySettings
  inscription: string
  ariaLabel: string
  entering: boolean
  reducedMotion: boolean
  onEntered: () => void
}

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

function Portico({ inscription, settings }: { inscription: string; settings: QualitySettings }) {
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
      {/* back wall, doorway and its gold frame */}
      <mesh material={m.navy} position={[0, BASE_Y + 7.5, Z - 3.4]}>
        <boxGeometry args={[CW - 2, 15, 1]} />
      </mesh>
      <mesh material={m.gold} position={[0, BASE_Y + 5.4, Z - 3.0]}>
        <boxGeometry args={[7.2, 11.6, 0.6]} />
      </mesh>
      <mesh position={[0, BASE_Y + 5.25, Z - 2.65]}>
        <planeGeometry args={[6, 10.5]} />
        <meshBasicMaterial color="#ffd9a0" toneMapped={false} />
      </mesh>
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
      {/* door glow */}
      {!light ? <pointLight position={[0, BASE_Y + 5, Z - 0.5]} intensity={176} distance={26} decay={1.8} color="#ffc886" /> : null}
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

/**
 * Holds the opening view. On "Enter the museum" the visitor appears on the forecourt and walks
 * up the steps and through the lit doorway while the camera follows (walkthrough `approach`).
 * With reduced motion there is no walk: `onEntered` fires straight away.
 */
function Approach({ entering, reducedMotion, onEntered }: { entering: boolean; reducedMotion: boolean; onEntered: () => void }) {
  const visitor = useRef<Group>(null)
  const motion = useRef(createMotion())
  const done = useRef(false)
  const look = useMemo(() => new Vector3(...ENTRANCE_CAMERA.target), [])
  const home = useMemo(() => new Vector3(...ENTRANCE_CAMERA.position), [])
  useEffect(() => {
    if (entering && reducedMotion && !done.current) {
      done.current = true
      onEntered()
    }
    if (entering && visitor.current) visitor.current.position.set(0, 0, 22)
  }, [entering, reducedMotion, onEntered])
  useFrame(({ camera }, rawDt) => {
    const v = visitor.current
    if (!entering || reducedMotion || !v) {
      camera.position.copy(home)
      camera.lookAt(look)
      return
    }
    const dt = Math.min(rawDt, 0.05)
    const a = v.position
    a.z -= 4.2 * dt
    motion.current.baseY = stepY(a.z) * 0.9 + motion.current.baseY * 0.1
    motion.current.moving = true
    motion.current.rate = 1.2
    camera.position.lerp(new Vector3(a.x, motion.current.baseY + 2.4, a.z + 5.2), Math.min(1, dt * 1.6))
    look.lerp(new Vector3(a.x, motion.current.baseY + 1.8, a.z - 8), Math.min(1, dt * 2))
    camera.lookAt(look)
    if (a.z < -27.4 && !done.current) {
      done.current = true
      onEntered()
    }
  })
  return <VisitorFigure groupRef={visitor} motionRef={motion} visible={entering && !reducedMotion} />
}

export function EntranceScene({ settings, inscription, ariaLabel, entering, reducedMotion, onEntered }: EntranceSceneProps) {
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
      <Ground settings={settings} />
      <Portico inscription={inscription} settings={settings} />
      <Approach entering={entering} reducedMotion={reducedMotion} onEntered={onEntered} />
    </Canvas>
  )
}
