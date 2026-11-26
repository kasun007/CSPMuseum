'use client'

import type { ThreeElements } from '@react-three/fiber'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { BoxGeometry, EdgesGeometry, MeshStandardMaterial, type Group } from 'three'
import { useMuseumMaterials } from './materials'

/** Fully open: each leaf swung about 100° inward. */
export const DOOR_OPEN = (100 * Math.PI) / 180

export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

let shared: { leaf: MeshStandardMaterial; panel: MeshStandardMaterial } | null = null
const doorMaterials = () =>
  (shared ??= {
    // bronze-navy, close to --color-ink under the portico's key light
    leaf: new MeshStandardMaterial({ color: 0x0a1420, metalness: 0.2, roughness: 0.7 }),
    panel: new MeshStandardMaterial({ color: 0x14263a, metalness: 0.2, roughness: 0.65 }),
  })

/**
 * The museum's main doors, from design/walkthrough `makeDoors`: two leaves meeting in the
 * middle, each hinged on its outer edge (a pivot group at the jamb), with a thin gold frame,
 * two raised panels and a gold ring handle on both faces. The group origin is the threshold
 * centre; the leaves open toward −z (away from a visitor approaching from +z).
 * `openRef.current` (0 closed … 1 open) is read every frame.
 */
export function Doors({ width, height, openRef, ...group }: ThreeElements['group'] & { width: number; height: number; openRef: React.RefObject<number> }) {
  const m = useMuseumMaterials()
  const mats = doorMaterials()
  const left = useRef<Group>(null)
  const right = useRef<Group>(null)
  const s = height / 10.5
  const gap = 0.06
  const lw = (width - gap) / 2
  const th = 0.18
  const h = height - 0.1 * s
  const f = 0.07 * s
  const panelEdges = useMemo(() => new EdgesGeometry(new BoxGeometry(lw * 0.62, height * 0.34, th + 0.08)), [lw, height])
  useFrame(() => {
    const a = (openRef.current ?? 0) * DOOR_OPEN
    if (left.current) left.current.rotation.y = a
    if (right.current) right.current.rotation.y = -a
  })
  const leaf = (side: -1 | 1) => (
    <group position={[(-side * lw) / 2, height / 2 + 0.05 * s, 0]}>
      <mesh material={mats.leaf}>
        <boxGeometry args={[lw, h, th]} />
      </mesh>
      {/* thin gold frame */}
      {(
        [
          [0, h / 2 - f / 2, lw, f],
          [0, -h / 2 + f / 2, lw, f],
          [-lw / 2 + f / 2, 0, f, h],
          [lw / 2 - f / 2, 0, f, h],
        ] as const
      ).map(([x, y, w, hh], i) => (
        <mesh key={i} material={m.gold} position={[x, y, 0]}>
          <boxGeometry args={[w, hh, th + 0.04]} />
        </mesh>
      ))}
      {/* two raised panels */}
      {[height * 0.21, -height * 0.21].map((y) => (
        <group key={y} position={[0, y, 0]}>
          <mesh material={mats.panel}>
            <boxGeometry args={[lw * 0.62, height * 0.34, th + 0.07]} />
          </mesh>
          <lineSegments geometry={panelEdges}>
            <lineBasicMaterial color="#a8834a" transparent opacity={0.55} />
          </lineSegments>
        </group>
      ))}
      {/* ring handle near the meeting edge, both faces */}
      {[1, -1].map((face) => {
        const hx = -side * (lw / 2 - 0.32 * s)
        return (
          <group key={face}>
            <mesh material={m.gold} position={[hx, -0.02 * height, face * (th / 2 + 0.03)]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.07 * s, 0.07 * s, 0.06, 16]} />
            </mesh>
            <mesh material={m.gold} position={[hx, -0.02 * height - 0.2 * s, face * (th / 2 + 0.06)]}>
              <torusGeometry args={[0.2 * s, 0.035 * s, 10, 28]} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
  return (
    <group {...group}>
      <group ref={left} position={[-width / 2, 0, 0]}>
        {leaf(-1)}
      </group>
      <group ref={right} position={[width / 2, 0, 0]}>
        {leaf(1)}
      </group>
    </group>
  )
}
