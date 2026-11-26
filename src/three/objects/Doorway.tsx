'use client'

import type { ThreeElements } from '@react-three/fiber'
import { C } from '../palette'
import { useMuseumMaterials } from './materials'
import { TextPlane } from './TextPlane'

/**
 * Lit doorway in an end wall with the next hall's name above it (scene.html: 3.6 × 5.6 m
 * opening in a 4.2 × 6 m gold frame, sign at 6.6 m). The group origin is the wall face.
 */
export function Doorway({ width = 3.6, height = 5.6, label, glow = true, ...props }: ThreeElements['group'] & { width?: number; height?: number; label: string; glow?: boolean }) {
  const m = useMuseumMaterials()
  return (
    <group {...props}>
      {/* warm light beyond the opening (set back so the visitor can walk into it) */}
      <mesh position={[0, height / 2, -1.2]}>
        <planeGeometry args={[width + 0.4, height + 0.4]} />
        <meshBasicMaterial color="#e9d2a6" toneMapped={false} />
      </mesh>
      {/* gold frame: jambs and lintel around the opening */}
      {[-1, 1].map((s) => (
        <mesh key={s} material={m.gold} position={[(s * (width + 0.3)) / 2, (height + 0.4) / 2, 0.15]}>
          <boxGeometry args={[0.3, height + 0.4, 0.3]} />
        </mesh>
      ))}
      <mesh material={m.gold} position={[0, height + 0.2, 0.15]}>
        <boxGeometry args={[width + 0.6, 0.4, 0.3]} />
      </mesh>
      <TextPlane position={[0, height + 1, 0.3]} lines={[{ text: label, size: 0.4, weight: 400, color: C.tint }]} height={0.9} padding={0.1} resolution={160} />
      {glow ? <pointLight position={[0, height - 1, 1]} intensity={30} distance={9} decay={1.8} color="#ffc886" /> : null}
    </group>
  )
}
