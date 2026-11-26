'use client'

import { MeshReflectorMaterial } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { CuboidCollider, Physics, RigidBody } from '@react-three/rapier'
import { Suspense, useMemo } from 'react'
import { ACESFilmicToneMapping, Color, FogExp2, Object3D } from 'three'
import { createInput, FirstPerson, type CameraApi, type MoveInput, type Pose } from '../controls/FirstPerson'
import { PedestalBust } from '../objects/Bust'
import { Doorway } from '../objects/Doorway'
import { marbleTexture } from '../objects/marble'
import { useMuseumMaterials } from '../objects/materials'
import { PortraitFrame, type PortraitInfo } from '../objects/PortraitFrame'
import { StanchionRow } from '../objects/Stanchion'
import { TextPlane } from '../objects/TextPlane'
import { C } from '../palette'
import type { QualitySettings } from '../quality'
import { colliders, HALL, layoutPortraits } from './hallLayout'

export type HallSceneProps = {
  /** shown on the wall above the doorway, e.g. "Hall 2 · Medieval philosophy" */
  doorLabel: string
  /** shown on the entrance wall, e.g. "Hall 1 · Ancient philosophy" */
  title: string
  portraits: PortraitInfo[]
  settings: QualitySettings
  start: Pose
  enabled: boolean
  reducedMotion: boolean
  inputRef: React.RefObject<MoveInput>
  apiRef: React.RefObject<CameraApi | null>
  inView: string | null
  hovered: string | null
  selected: string | null
  standInLabel: string
  ariaLabel: string
  onSelect: (slug: string) => void
  onHover: (slug: string | null) => void
  onInView: (slug: string | null) => void
  onPose?: (pose: Pose) => void
  onNearDoor?: () => void
  onDoor?: () => void
  onReady?: () => void
}

export { createInput }

const L = HALL.LENGTH
const HW = HALL.WIDTH / 2
const HH = HALL.HEIGHT

/** Navy walls with marble dado, gold rail and cornice; skylight ceiling with marble beams. */
function Architecture({ title, doorLabel, shadows }: { title: string; doorLabel: string; shadows: boolean }) {
  const m = useMuseumMaterials()
  const doorSide = (HALL.WIDTH - HALL.DOOR_W) / 2
  return (
    <group>
      {[-1, 1].map((sx) => (
        <group key={sx}>
          <mesh material={m.wall} position={[sx * HW, HH / 2, -L / 2]} receiveShadow={shadows}>
            <boxGeometry args={[0.5, HH, L]} />
          </mesh>
          <mesh material={m.marble} position={[sx * (HW - 0.05), 0.55, -L / 2]}>
            <boxGeometry args={[0.6, 1.1, L]} />
          </mesh>
          <mesh material={m.gold} position={[sx * (HW - 0.06), 1.14, -L / 2]}>
            <boxGeometry args={[0.62, 0.08, L]} />
          </mesh>
          <mesh material={m.marble} position={[sx * (HW - 0.2), HH - 0.25, -L / 2]}>
            <boxGeometry args={[0.9, 0.5, L]} />
          </mesh>
          {/* far wall either side of the doorway */}
          <mesh material={m.wall} position={[sx * (HALL.DOOR_W / 2 + doorSide / 2), HH / 2, -L]}>
            <boxGeometry args={[doorSide, HH, 0.5]} />
          </mesh>
        </group>
      ))}
      {/* far wall above the doorway */}
      <mesh material={m.wall} position={[0, (HH + HALL.DOOR_H) / 2, -L]}>
        <boxGeometry args={[HALL.DOOR_W + 0.02, HH - HALL.DOOR_H, 0.5]} />
      </mesh>
      {/* entrance wall with the hall title, facing the room */}
      <mesh material={m.wall} position={[0, HH / 2, 0.25]}>
        <boxGeometry args={[HALL.WIDTH, HH, 0.5]} />
      </mesh>
      <TextPlane position={[0, HH - 1.6, -0.02]} rotation={[0, Math.PI, 0]} lines={[{ text: title, size: 0.42, weight: 400, color: C.tint }]} padding={0.1} resolution={160} />
      {/* ceiling, skylight strip and beams */}
      <mesh position={[0, HH + 0.2, -L / 2]}>
        <boxGeometry args={[HALL.WIDTH, 0.4, L]} />
        <meshStandardMaterial color="#0e1724" roughness={0.9} />
      </mesh>
      <mesh position={[0, HH - 0.01, -L / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3, L - 4]} />
        <meshBasicMaterial color="#4b5a70" />
      </mesh>
      {Array.from({ length: Math.floor(L / HALL.BEAM_STEP) - 1 }, (_, i) => (
        <mesh key={i} material={m.marble} position={[0, HH - 0.1, -(i + 1) * HALL.BEAM_STEP]}>
          <boxGeometry args={[HALL.WIDTH, 0.5, 0.4]} />
        </mesh>
      ))}
      <Doorway position={[0, 0, -L + 0.25]} label={doorLabel} width={HALL.DOOR_W} height={HALL.DOOR_H} />
      {/* stanchion posts along the walking line */}
      {[-HALL.ROPE_X, HALL.ROPE_X].map((x) => (
        <StanchionRow key={x} x={x} from={-4.5} to={-L + 6} />
      ))}
    </group>
  )
}

/** Reflective marble floor (full tier) or plain polished marble (simplified, light). */
function Floor({ reflections, textureScale }: { reflections: boolean; textureScale: number }) {
  const tex = useMemo(() => {
    const t = marbleTexture({ base: '#d6d1c6', veins: 14, tiles: 4, size: Math.round(1024 * textureScale), seed: 3 }).clone()
    t.repeat.set(10, 10)
    t.needsUpdate = true
    return t
  }, [textureScale])
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -L / 2]} receiveShadow>
      <planeGeometry args={[80, 80]} />
      {reflections ? (
        <MeshReflectorMaterial map={tex} resolution={1024} mirror={0.55} mixStrength={1.1} mixBlur={0} blur={[0, 0]} roughness={0.3} metalness={0} depthScale={0} />
      ) : (
        <meshStandardMaterial map={tex} roughness={0.3} metalness={0} />
      )}
    </mesh>
  )
}

function Walls() {
  return (
    <RigidBody type="fixed" colliders={false}>
      {colliders().map(([cx, cz, hx, hz], i) => (
        <CuboidCollider key={i} args={[hx, 2, hz]} position={[cx, 1, cz]} />
      ))}
    </RigidBody>
  )
}

/**
 * One exhibition hall, ported from design/museum-concept/scene.html `gallery()`.
 * Tiers: full = reflective floor, shadows, a spotlight per portrait;
 * simplified = no reflections or shadows; light = one key light, no spotlights.
 */
export function HallScene(p: HallSceneProps) {
  const { settings: q } = p
  const slots = useMemo(() => layoutPortraits(p.portraits.map((x) => x.slug)), [p.portraits])
  const bySlug = useMemo(() => new Map(p.portraits.map((x) => [x.slug, x])), [p.portraits])
  const spots = q.quality !== 'light'
  return (
    <Canvas
      shadows={q.shadows}
      dpr={q.dpr}
      gl={{ antialias: q.antialias, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.1 }}
      camera={{ fov: HALL.FOV, near: 0.1, far: 200, position: [p.start.x, HALL.EYE, p.start.z] }}
      onCreated={({ scene }) => {
        scene.background = new Color('#05070b')
        if (q.fog) scene.fog = new FogExp2(0x070a10, 0.022)
      }}
      aria-label={p.ariaLabel}
      role="img"
      tabIndex={0}
      data-museum-stage="true"
    >
      <hemisphereLight args={[0x8090b0, 0x0b0d12, spots ? 0.9 : 2.2]} />
      <directionalLight
        position={[0, 20, 4]}
        intensity={1.1}
        color="#dfe7ff"
        castShadow={q.shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
      />
      <Suspense fallback={null}>
        <Floor reflections={q.reflections} textureScale={q.textureScale} />
      </Suspense>
      <Architecture title={p.title} doorLabel={p.doorLabel} shadows={q.shadows} />
      {slots.map((s) => {
        const info = bySlug.get(s.slug)!
        return (
          <PortraitFrame
            key={s.slug}
            info={info}
            position={s.position}
            rotation={[0, s.rotationY, 0]}
            width={HALL.PORTRAIT_W}
            height={HALL.PORTRAIT_H}
            inView={p.inView === s.slug}
            hovered={p.hovered === s.slug}
            selected={p.selected === s.slug}
            spotlight={spots}
            standInLabel={p.standInLabel}
            onSelectPortrait={p.onSelect}
            onHoverPortrait={p.onHover}
          />
        )
      })}
      <PedestalBust position={[0, 0, HALL.BUST_Z]} scale={1.15} shadows={q.shadows} />
      {spots ? <BustLight shadows={q.shadows} /> : null}
      <Physics gravity={[0, 0, 0]}>
        <Walls />
        <FirstPerson
          inputRef={p.inputRef}
          start={p.start}
          enabled={p.enabled}
          reducedMotion={p.reducedMotion}
          apiRef={p.apiRef}
          onPose={p.onPose}
          onInView={p.onInView}
          onNearDoor={p.onNearDoor}
          onDoor={p.onDoor}
          onReady={p.onReady}
        />
      </Physics>
    </Canvas>
  )
}

/** Key light on the central bust (scene.html: from 7.5 m, 4 m in front, aimed at the head). */
function BustLight({ shadows }: { shadows: boolean }) {
  const target = useMemo(() => {
    const o = new Object3D()
    o.position.set(0, 4, HALL.BUST_Z)
    return o
  }, [])
  return (
    <>
      <primitive object={target} />
      <spotLight
        position={[0, HH - 0.5, HALL.BUST_Z + 4]}
        target={target}
        intensity={420}
        distance={16}
        angle={0.35}
        penumbra={0.6}
        decay={1.4}
        color="#fff0d8"
        castShadow={shadows}
        shadow-mapSize={[1024, 1024]}
      />
    </>
  )
}
