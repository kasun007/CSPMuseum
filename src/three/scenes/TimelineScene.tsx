'use client'

import { Line, OrbitControls } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Vector3, type Camera } from 'three'
import type { TimelineData } from '@/components/timeline/types'
import { Bust } from '../objects/Bust'
import { TextPlane } from '../objects/TextPlane'
import { C, LINK_STYLE } from '../palette'
import { QUALITY_SETTINGS, type Quality } from '../quality'
import { layoutTimeline, PLATFORM_D, PLATFORM_W, platformX } from './timelineLayout'

export type TimelineSceneProps = {
  data: TimelineData
  quality: Quality
  reducedMotion: boolean
  /** index of the focused period, or null for the overview */
  focus: number | null
  selected: string | null
  hovered: string | null
  onSelect: (slug: string) => void
  onHover: (slug: string | null) => void
  label: string
}

function CameraRig({ focus, count, reducedMotion }: { focus: number | null; count: number; reducedMotion: boolean }) {
  const { camera, controls } = useThree() as unknown as { camera: Camera; controls: { target: Vector3; update(): void } | null }
  const goal = useMemo(() => {
    if (focus === null) {
      const mid = platformX((count - 1) / 2)
      return { pos: new Vector3(mid, 42, 58), target: new Vector3(mid, 0, 0) }
    }
    const x = platformX(focus)
    return { pos: new Vector3(x, 5.2, 10.5), target: new Vector3(x, 0.6, 0) }
  }, [focus, count])
  const moving = useRef(true)
  useEffect(() => {
    moving.current = true
    if (reducedMotion && controls) {
      camera.position.copy(goal.pos)
      controls.target.copy(goal.target)
      controls.update()
      moving.current = false
    }
  }, [goal, reducedMotion, camera, controls])
  useFrame((_, dt) => {
    if (!moving.current || !controls) return
    const k = 1 - Math.pow(0.02, dt)
    camera.position.lerp(goal.pos, k)
    controls.target.lerp(goal.target, k)
    controls.update()
    if (camera.position.distanceTo(goal.pos) < 0.05) moving.current = false
  })
  return null
}

function Platform({ x, title, range, quality }: { x: number; title: string; range: string; quality: Quality }) {
  return (
    <group position={[x, 0, 0]}>
      <mesh receiveShadow position={[0, -0.15, 0]}>
        <boxGeometry args={[PLATFORM_W, 0.3, PLATFORM_D]} />
        <meshStandardMaterial color={C.marble} roughness={0.6} metalness={0.02} />
      </mesh>
      <mesh position={[0, 0.01, PLATFORM_D / 2 + 0.001]}>
        <boxGeometry args={[PLATFORM_W, 0.04, 0.02]} />
        <meshStandardMaterial color={C.accent} metalness={0.6} roughness={0.35} />
      </mesh>
      {quality !== 'light' ? (
        <mesh position={[0, -0.6, 0]}>
          <boxGeometry args={[PLATFORM_W * 0.9, 0.6, PLATFORM_D * 0.9]} />
          <meshStandardMaterial color={C.marbleShade} roughness={0.8} />
        </mesh>
      ) : null}
      <TextPlane
        position={[0, 0.02, PLATFORM_D / 2 + 0.9]}
        rotation={[-Math.PI / 2.6, 0, 0]}
        lines={[
          { text: title, size: 0.42, weight: 500, color: '#f6f5f1' },
          { text: range, size: 0.3, weight: 400, color: '#efe8da' },
        ]}
        padding={0.1}
      />
    </group>
  )
}

export default function TimelineScene(props: TimelineSceneProps) {
  const { data, quality, reducedMotion, focus, selected, hovered, onSelect, onHover, label } = props
  const q = QUALITY_SETTINGS[quality]
  const pos = useMemo(() => layoutTimeline(data.periods, data.nodes), [data])
  const goldLine = useMemo(() => data.periods.map((_, i) => [platformX(i), 0.02, 0] as [number, number, number]), [data.periods])
  const selLinks = useMemo(
    () => (selected ? data.links.filter((l) => l.from === selected || l.to === selected) : []),
    [selected, data.links],
  )

  return (
    <Canvas
      shadows={q.shadows}
      dpr={q.dpr}
      gl={{ antialias: q.antialias, powerPreference: quality === 'light' ? 'low-power' : 'high-performance' }}
      camera={{ fov: 50, position: [platformX(3), 42, 58], near: 0.1, far: 500 }}
      aria-label={label}
      role="img"
      onPointerMissed={() => onHover(null)}
    >
      <color attach="background" args={[C.night]} />
      {q.fog ? <fog attach="fog" args={[C.night, 40, 160]} /> : null}
      <ambientLight intensity={quality === 'light' ? 1.4 : 0.55} color="#c9d4e3" />
      <directionalLight
        position={[30, 40, 20]}
        intensity={quality === 'light' ? 0.8 : 1.6}
        color="#ffe9cc"
        castShadow={q.shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-80}
        shadow-camera-right={80}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
      />
      {quality === 'full' ? <hemisphereLight args={['#8aa0bd', '#0b1724', 0.4]} /> : null}

      <Line points={goldLine} color={C.accent} lineWidth={3} />
      {data.periods.map((p, i) => (
        <Platform key={p.slug} x={platformX(i)} title={p.title} range={p.rangeLabel} quality={quality} />
      ))}

      {data.nodes.map((n) => {
        const at = pos.get(n.slug)
        if (!at) return null
        const isSel = selected === n.slug
        const dim = selected && !isSel && !selLinks.some((l) => l.from === n.slug || l.to === n.slug)
        return (
          <group
            key={n.slug}
            position={at}
            onClick={(e) => {
              e.stopPropagation()
              onSelect(n.slug)
            }}
            onPointerOver={(e) => {
              e.stopPropagation()
              onHover(n.slug)
              document.body.style.cursor = 'pointer'
            }}
            onPointerOut={() => {
              onHover(null)
              document.body.style.cursor = ''
            }}
          >
            <Bust scale={0.9} highlight={isSel || hovered === n.slug} color={dim ? '#8f949b' : n.profiled ? C.marble : C.marbleShade} />
            {isSel ? (
              <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.42, 0.5, 32]} />
                <meshBasicMaterial color={C.accent} />
              </mesh>
            ) : null}
          </group>
        )
      })}

      {selLinks.map((l) => {
        const a = pos.get(l.from)
        const b = pos.get(l.to)
        if (!a || !b) return null
        const st = LINK_STYLE[l.kind]
        const lift = 1.4 + Math.min(6, Math.abs(a[0] - b[0]) * 0.12)
        const mid: [number, number, number] = [(a[0] + b[0]) / 2, lift, (a[2] + b[2]) / 2]
        const start: [number, number, number] = [a[0], 1.2, a[2]]
        const end: [number, number, number] = [b[0], 1.2, b[2]]
        return (
          <Line
            key={`${l.from}-${l.to}-${l.kind}`}
            points={[start, mid, end]}
            color={st.color}
            lineWidth={st.width}
            dashed={st.dashed}
            dashSize={st.dashSize}
            gapSize={st.gapSize}
          />
        )
      })}


      <OrbitControls
        makeDefault
        enableDamping={!reducedMotion}
        maxPolarAngle={Math.PI / 2.1}
        minDistance={4}
        maxDistance={140}
        autoRotate={false}
      />
      <CameraRig focus={focus} count={data.periods.length} reducedMotion={reducedMotion} />
    </Canvas>
  )
}
