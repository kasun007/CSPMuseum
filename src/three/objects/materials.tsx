'use client'

import { useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import { marbleTexture } from './marble'

/**
 * Shared materials from the design reference (scene.html):
 * MARBLE (veined, roughness .35), GOLD (metal .95, warm emissive), NAVY (walls).
 * Created once and shared so a hall does not allocate a material per mesh.
 */
let shared: { marble: MeshStandardMaterial; gold: MeshStandardMaterial; goldLit: MeshStandardMaterial; navy: MeshStandardMaterial; wall: MeshStandardMaterial } | null = null

export function useMuseumMaterials() {
  return useMemo(() => {
    shared ??= {
      marble: new MeshStandardMaterial({ map: marbleTexture(), roughness: 0.35, metalness: 0 }),
      gold: new MeshStandardMaterial({ color: 0xa8834a, roughness: 0.3, metalness: 0.95, emissive: 0x2a1d08, emissiveIntensity: 0.6 }),
      /* in view / hovered / selected: the warmer emissive of the entrance inscription */
      goldLit: new MeshStandardMaterial({ color: 0xa8834a, roughness: 0.3, metalness: 0.95, emissive: 0x5a4318, emissiveIntensity: 1.2 }),
      navy: new MeshStandardMaterial({ color: 0x14263a, roughness: 0.85, metalness: 0.05 }),
      wall: new MeshStandardMaterial({ color: 0x182c42, roughness: 0.9 }),
    }
    return shared
  }, [])
}
