'use client'

import type { ThreeElements } from '@react-three/fiber'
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
