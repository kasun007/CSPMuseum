'use client'

import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { MeshStandardMaterial, type Group } from 'three'
import { useMuseumMaterials } from './materials'

/**
 * Walk state written by the controller each frame and read by the figure's animation.
 * `sit` (0–1) blends into a seated pose: hips lowered onto a 0.45 m seat, knees bent, hands on the lap.
 */
export type Motion = { moving: boolean; rate: number; baseY: number; sit: number }
export const createMotion = (): Motion => ({ moving: false, rate: 1, baseY: 0, sit: 0 })

/** hips drop by this much when fully seated (0.86 m standing → 0.46 m) */
export const SEAT_DROP = 0.4

function Limb({ r1, r2, len, material, children, ...props }: { r1: number; r2: number; len: number; material: MeshStandardMaterial; children?: React.ReactNode } & { position: [number, number, number]; ref?: React.Ref<Group> }) {
  return (
    <group {...props}>
      <mesh material={material} position={[0, -len / 2, 0]}>
        <cylinderGeometry args={[r1, r2, len, 14]} />
      </mesh>
      {children}
    </group>
  )
}

/**
 * The visitor, from the walkthrough design (`avatar`): a generic figure in a navy coat with a
 * gold scarf — not a likeness of anyone. Legs and arms swing while walking; a small bob.
 * The parent positions and rotates `groupRef`; `motionRef` drives the walk cycle.
 */
export function VisitorFigure({ groupRef, motionRef, visible = true }: { groupRef: React.RefObject<Group | null>; motionRef: React.RefObject<Motion>; visible?: boolean }) {
  const { gold } = useMuseumMaterials()
  const mats = useMemo(
    () => ({
      coat: new MeshStandardMaterial({ color: 0x22384f, roughness: 0.7 }),
      trousers: new MeshStandardMaterial({ color: 0x101c2b, roughness: 0.8 }),
      skin: new MeshStandardMaterial({ color: 0xd9c3a5, roughness: 0.6 }),
      hair: new MeshStandardMaterial({ color: 0x1d1a17, roughness: 0.9 }),
      shoe: new MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.5 }),
    }),
    [],
  )
  const legL = useRef<Group>(null)
  const legR = useRef<Group>(null)
  const kneeL = useRef<Group>(null)
  const kneeR = useRef<Group>(null)
  const armL = useRef<Group>(null)
  const armR = useRef<Group>(null)
  const body = useRef<Group>(null)
  const phase = useRef(0)
  const m = useRef(0)

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const mo = motionRef.current
    m.current += ((mo.moving ? 1 : 0) - m.current) * Math.min(1, dt * 6)
    phase.current += dt * mo.rate * 7.2
    const sit = mo.sit ?? 0
    const s = Math.sin(phase.current) * m.current * (1 - sit)
    // thighs swing while walking and come forward (+x rotation faces −z) to sit; shins hang back down
    if (legL.current) legL.current.rotation.x = s * 0.55 + sit * (Math.PI / 2)
    if (legR.current) legR.current.rotation.x = -s * 0.55 + sit * (Math.PI / 2)
    if (kneeL.current) kneeL.current.rotation.x = Math.max(0, -s) * 0.4 - sit * (Math.PI / 2)
    if (kneeR.current) kneeR.current.rotation.x = Math.max(0, s) * 0.4 - sit * (Math.PI / 2)
    if (armL.current) armL.current.rotation.x = -s * 0.45 + sit * 0.75
    if (armR.current) armR.current.rotation.x = s * 0.45 + sit * 0.75
    if (body.current) body.current.position.y = mo.baseY - sit * SEAT_DROP + Math.abs(Math.cos(phase.current)) * 0.035 * m.current * (1 - sit)
  })

  return (
    <group ref={groupRef} visible={visible}>
      <group ref={body}>
        <mesh material={mats.coat} position={[0, 1.2, 0]}>
          <cylinderGeometry args={[0.2, 0.17, 0.62, 16]} />
        </mesh>
        <mesh material={mats.coat} position={[0, 0.82, 0]}>
          <cylinderGeometry args={[0.17, 0.2, 0.22, 16]} />
        </mesh>
        <mesh material={mats.coat} position={[0, 1.5, 0]} scale={[1.2, 0.45, 0.8]}>
          <sphereGeometry args={[0.2, 16, 10]} />
        </mesh>
        <mesh material={gold} position={[0, 1.55, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.1, 0.035, 8, 20]} />
        </mesh>
        <mesh material={mats.skin} position={[0, 1.58, 0]}>
          <cylinderGeometry args={[0.055, 0.06, 0.1, 10]} />
        </mesh>
        <mesh material={mats.skin} position={[0, 1.71, 0]} scale={[1, 1.15, 1.05]}>
          <sphereGeometry args={[0.115, 20, 16]} />
        </mesh>
        <mesh material={mats.hair} position={[0, 1.73, 0.01]} scale={[1.02, 1.05, 1.08]}>
          <sphereGeometry args={[0.12, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
        {[
          [legL, kneeL, -0.1],
          [legR, kneeR, 0.1],
        ].map(([leg, knee, x], i) => (
          <Limb key={i} ref={leg as React.RefObject<Group>} r1={0.07} r2={0.062} len={0.42} material={mats.trousers} position={[x as number, 0.86, 0]}>
            <Limb ref={knee as React.RefObject<Group>} r1={0.062} r2={0.055} len={0.42} material={mats.trousers} position={[0, -0.42, 0]}>
              <mesh material={mats.shoe} position={[0, -0.42, -0.05]}>
                <boxGeometry args={[0.1, 0.07, 0.24]} />
              </mesh>
            </Limb>
          </Limb>
        ))}
        <Limb ref={armL} r1={0.05} r2={0.04} len={0.62} material={mats.coat} position={[-0.26, 1.48, 0]}>
          <mesh material={mats.skin} position={[0, -0.66, 0]}>
            <sphereGeometry args={[0.045, 10, 8]} />
          </mesh>
        </Limb>
        <Limb ref={armR} r1={0.05} r2={0.04} len={0.62} material={mats.coat} position={[0.26, 1.48, 0]}>
          <mesh material={mats.skin} position={[0, -0.66, 0]}>
            <sphereGeometry args={[0.045, 10, 8]} />
          </mesh>
        </Limb>
      </group>
    </group>
  )
}
