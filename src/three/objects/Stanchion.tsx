'use client'

import { useMuseumMaterials } from './materials'

/** A line of tapered brass posts along z at fixed x (scene.html: 1.2 m posts every 7.5 m). */
export function StanchionRow({ x, from, to, step = 7.5 }: { x: number; from: number; to: number; step?: number }) {
  const m = useMuseumMaterials()
  const posts: number[] = []
  for (let z = from; z >= to; z -= step) posts.push(z)
  return (
    <group>
      {posts.map((z) => (
        <mesh key={z} material={m.gold} position={[x, 0.6, z]}>
          <cylinderGeometry args={[0.06, 0.1, 1.2, 10]} />
        </mesh>
      ))}
    </group>
  )
}
