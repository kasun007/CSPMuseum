'use client'

import type { ThreeElements } from '@react-three/fiber'
import { useMemo } from 'react'
import { Vector2 } from 'three'
import { useMuseumMaterials } from './materials'
import { useGLTFIfPresent } from './useModel'

type Props = ThreeElements['group'] & { highlight?: boolean; color?: string }

/** Stand-in marble bust (plinth, shoulders, neck, head). Uses /models/bust.glb if present. */
export function Bust({ highlight = false, color = '#e9e6df', ...props }: Props) {
  const model = useGLTFIfPresent('bust')
  const emissive = highlight ? '#a8834a' : '#000000'
  if (model) return <primitive object={model.clone()} {...props} />
  return (
    <group {...props}>
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.5, 0.5, 0.5]} />
        <meshStandardMaterial color={color} roughness={0.55} emissive={emissive} emissiveIntensity={highlight ? 0.25 : 0} />
      </mesh>
      <mesh position={[0, 0.62, 0]} castShadow>
        <boxGeometry args={[0.38, 0.06, 0.38]} />
        <meshStandardMaterial color={color} roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.82, 0]} scale={[1, 0.55, 0.62]} castShadow>
        <sphereGeometry args={[0.26, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={color} roughness={0.5} emissive={emissive} emissiveIntensity={highlight ? 0.3 : 0} />
      </mesh>
      <mesh position={[0, 0.94, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.065, 0.16, 12]} />
        <meshStandardMaterial color={color} roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.1, 0]} scale={[0.9, 1.15, 0.95]} castShadow>
        <sphereGeometry args={[0.12, 24, 18]} />
        <meshStandardMaterial color={color} roughness={0.45} emissive={emissive} emissiveIntensity={highlight ? 0.35 : 0} />
      </mesh>
    </group>
  )
}

const PROFILE: [number, number][] = [
  [0, 0],
  [0.5, 0],
  [0.55, 0.05],
  [0.44, 0.12],
  [0.6, 0.28],
  [0.8, 0.48],
  [0.76, 0.62],
  [0.52, 0.72],
  [0.26, 0.8],
  [0, 0.82],
]

/**
 * Marble bust on a tall pedestal, from scene.html `bust3D()` (about 4.4 m at scale 1,
 * matching the 8 m hall). A stand-in form: no likeness of any person.
 */
export function PedestalBust({ shadows = false, ...props }: ThreeElements['group'] & { shadows?: boolean }) {
  const m = useMuseumMaterials()
  const profile = useMemo(() => PROFILE.map(([x, y]) => new Vector2(x, y)), [])
  const parts: { geo: React.ReactNode; y: number; s?: [number, number, number]; z?: number }[] = [
    { geo: <boxGeometry args={[1.1, 2.6, 1.1]} />, y: 1.3 },
    { geo: <boxGeometry args={[1.3, 0.16, 1.3]} />, y: 2.68 },
    { geo: <latheGeometry args={[profile, 32]} />, y: 2.76, s: [1.2, 1, 0.62] },
    { geo: <cylinderGeometry args={[0.14, 0.17, 0.34, 16]} />, y: 3.68 },
    { geo: <sphereGeometry args={[0.31, 32, 24]} />, y: 4.06, s: [0.92, 1.12, 1], z: 0.02 },
    { geo: <sphereGeometry args={[0.2, 20, 14]} />, y: 3.8, s: [1, 1.1, 0.8], z: 0.12 },
  ]
  return (
    <group {...props}>
      {parts.map((p, i) => (
        <mesh key={i} material={m.marble} position={[0, p.y, p.z ?? 0]} scale={p.s ?? [1, 1, 1]} castShadow={shadows} receiveShadow={shadows}>
          {p.geo}
        </mesh>
      ))}
    </group>
  )
}
