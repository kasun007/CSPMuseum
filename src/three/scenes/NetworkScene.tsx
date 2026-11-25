'use client'

import { Line, OrbitControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { useMemo } from 'react'
import type { NetEdge, NetNode } from '@/lib/network'
import { TextPlane } from '../objects/TextPlane'
import { C, LINK_STYLE } from '../palette'
import { QUALITY_SETTINGS, type Quality } from '../quality'

const X = 120
const ROW = 2.4

export type NetworkSceneProps = {
  nodes: NetNode[]
  clusters: number
  edges: NetEdge[]
  selected: string | null
  connected: Set<string>
  quality: Quality
  reducedMotion: boolean
  onSelect: (slug: string) => void
  label: string
}

export default function NetworkScene({ nodes, clusters, edges, selected, connected, quality, reducedMotion, onSelect, label }: NetworkSceneProps) {
  const q = QUALITY_SETTINGS[quality]
  const pos = useMemo(() => {
    const m = new Map<string, [number, number, number]>()
    /* clusters spread over six lanes (y) and depth layers (z), so time stays on x */
    nodes.forEach((n) => m.set(n.slug, [n.x * X - X / 2, ((n.row % 6) - 2.5) * ROW * 2.2, -Math.floor(n.row / 6) * 7 + 10]))
    return m
  }, [nodes, clusters])
  return (
    <Canvas dpr={q.dpr} gl={{ antialias: q.antialias }} camera={{ fov: 50, position: [0, 4, 80] }} aria-label={label} role="img">
      <color attach="background" args={[C.night]} />
      <ambientLight intensity={0.8} />
      <directionalLight position={[20, 30, 40]} intensity={1.2} />
      {edges.map((e) => {
        const a = pos.get(e.from)
        const b = pos.get(e.to)
        if (!a || !b) return null
        const st = LINK_STYLE[e.kind]
        return (
          <Line
            key={`${e.from}-${e.to}-${e.kind}`}
            points={[a, b]}
            color={st.color}
            lineWidth={selected ? st.width + 0.5 : st.width * 0.7}
            dashed={st.dashed}
            dashSize={st.dashSize * 2}
            gapSize={st.gapSize * 2}
            transparent
            opacity={e.kind === 'movement' ? 0.35 : 0.9}
          />
        )
      })}
      {nodes.map((n) => {
        const p = pos.get(n.slug)!
        const isSel = n.slug === selected
        const dim = selected !== null && !isSel && !connected.has(n.slug)
        return (
          <group key={n.slug} position={p}>
            <mesh
              onClick={(e) => {
                e.stopPropagation()
                onSelect(n.slug)
              }}
              onPointerOver={() => (document.body.style.cursor = 'pointer')}
              onPointerOut={() => (document.body.style.cursor = '')}
            >
              <sphereGeometry args={[isSel ? 1.1 : 0.7, 20, 14]} />
              <meshStandardMaterial
                color={isSel ? C.accent : dim ? C.muted : n.profiled ? C.marble : C.marbleShade}
                emissive={isSel ? C.accent : '#000'}
                emissiveIntensity={isSel ? 0.4 : 0}
                roughness={0.5}
              />
            </mesh>
            {!dim ? (
              <TextPlane position={[0, -1.6, 0]} lines={[{ text: n.name.split(' ').slice(-1)[0], size: 1.1, color: isSel ? C.accent : C.paper }]} padding={0.05} resolution={96} />
            ) : null}
          </group>
        )
      })}
      <OrbitControls makeDefault enableDamping={!reducedMotion} minDistance={10} maxDistance={180} />
    </Canvas>
  )
}
