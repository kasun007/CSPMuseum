'use client'

import type { ThreeElements } from '@react-three/fiber'
import { useMemo } from 'react'
import { CylinderGeometry } from 'three'
import { useMuseumMaterials } from './materials'
import { useGLTFIfPresent } from './useModel'

/**
 * Fluted portico column with square capital and base (scene.html `entrance()`:
 * radius .82/.95, 13 m, 20 flutes). The group origin is the top of the stylobate.
 * Uses /models/column.glb if present.
 */
export function Column({ height = 13, radius = 0.95, flutes = 20, shadows = false, segments = 80, ...props }: ThreeElements['group'] & { height?: number; radius?: number; flutes?: number; shadows?: boolean; segments?: number }) {
  const model = useGLTFIfPresent('column')
  const m = useMuseumMaterials()
  const shaft = useMemo(() => {
    const g = new CylinderGeometry(radius * 0.863, radius, height, segments, 1)
    const p = g.attributes.position
    for (let k = 0; k < p.count; k++) {
      const a = Math.atan2(p.getZ(k), p.getX(k))
      const r = 1 - 0.035 * Math.max(0, Math.cos(a * flutes))
      p.setX(k, p.getX(k) * r)
      p.setZ(k, p.getZ(k) * r)
    }
    g.computeVertexNormals()
    return g
  }, [height, radius, flutes, segments])
  if (model) return <primitive object={model.clone()} {...props} />
  const cap = radius * 2.42
  return (
    <group {...props}>
      <mesh geometry={shaft} material={m.marble} position={[0, height / 2, 0]} castShadow={shadows} receiveShadow={shadows} />
      <mesh material={m.marble} position={[0, height + 0.3, 0]}>
        <boxGeometry args={[cap, 0.6, cap]} />
      </mesh>
      <mesh material={m.marble} position={[0, 0.25, 0]}>
        <boxGeometry args={[cap * 0.96, 0.5, cap * 0.96]} />
      </mesh>
    </group>
  )
}
