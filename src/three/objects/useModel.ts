'use client'

import { useEffect, useState } from 'react'
import type { Object3D } from 'three'

/**
 * Optional glTF override: if /models/<name>.glb exists (made in Blender, Meshopt/Draco + KTX2),
 * it replaces the primitive version. Otherwise returns null and the primitive is used.
 * The list of available models is read once from /models/manifest.json.
 */
let manifest: Promise<string[]> | null = null
const cache = new Map<string, Promise<Object3D | null>>()

function loadManifest() {
  manifest ??= fetch('/models/manifest.json')
    .then((r) => (r.ok ? (r.json() as Promise<string[]>) : []))
    .catch(() => [])
  return manifest
}

async function load(name: string): Promise<Object3D | null> {
  const names = await loadManifest()
  if (!names.includes(name)) return null
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
    import('three/examples/jsm/loaders/GLTFLoader.js'),
    import('three/examples/jsm/libs/meshopt_decoder.module.js'),
  ])
  const loader = new GLTFLoader()
  loader.setMeshoptDecoder(MeshoptDecoder)
  const gltf = await loader.loadAsync(`/models/${name}.glb`)
  return gltf.scene
}

export function useGLTFIfPresent(name: string): Object3D | null {
  const [obj, setObj] = useState<Object3D | null>(null)
  useEffect(() => {
    let alive = true
    if (!cache.has(name)) cache.set(name, load(name).catch(() => null))
    cache.get(name)!.then((o) => alive && setObj(o))
    return () => {
      alive = false
    }
  }, [name])
  return obj
}
