'use client'

import { useFrame, useThree } from '@react-three/fiber'
import { CapsuleCollider, RigidBody, useRapier, type RapierRigidBody } from '@react-three/rapier'
import { useEffect, useMemo, useRef } from 'react'
import { Raycaster, Vector2, Vector3, type Object3D } from 'three'
import { HALL } from '../scenes/hallLayout'

/** Movement intent shared by keyboard, touch joystick and the DOM HUD. */
export type MoveInput = {
  forward: number
  right: number
  /** accumulated look deltas in radians, consumed each frame */
  lookX: number
  lookY: number
  run: boolean
  /** true if the last pointer gesture was a drag (so it should not count as a click) */
  dragged: boolean
}

export const createInput = (): MoveInput => ({ forward: 0, right: 0, lookX: 0, lookY: 0, run: false, dragged: false })

export type Pose = { x: number; z: number; yaw: number }

/** Imperative API for tours, hotspots and "Explore this philosopher". */
export type CameraApi = {
  getPose: () => Pose
  /** glide (eased) or cut to a pose; resolves when there */
  goTo: (pose: Pose, opts?: { duration?: number; cut?: boolean }) => Promise<void>
  /** move part of the way toward a point while turning to face it */
  approach: (x: number, z: number, opts?: { duration?: number; cut?: boolean; distance?: number }) => Promise<void>
}

type Props = {
  inputRef: React.RefObject<MoveInput>
  start: Pose
  enabled: boolean
  reducedMotion: boolean
  apiRef: React.RefObject<CameraApi | null>
  onPose?: (pose: Pose) => void
  onInView?: (slug: string | null) => void
  onNearDoor?: () => void
  onDoor?: () => void
  /** called once the body exists and input listeners are attached */
  onReady?: () => void
}

const SPEED = 3.0
const RUN = 5.2
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

function angleLerp(a: number, b: number, t: number) {
  let d = b - a
  while (d > Math.PI) d -= Math.PI * 2
  while (d < -Math.PI) d += Math.PI * 2
  return a + d * t
}

export function FirstPerson({ inputRef, start, enabled, reducedMotion, apiRef, onPose, onInView, onNearDoor, onDoor, onReady }: Props) {
  const { gl } = useThree()
  const { world } = useRapier()
  const body = useRef<RapierRigidBody>(null)
  const yaw = useRef(start.yaw)
  const pitch = useRef(0)
  const vel = useRef(new Vector3())
  const glide = useRef<null | { from: Pose; to: Pose; t: number; dur: number; done: () => void }>(null)
  const frame = useRef(0)
  const lastInView = useRef<string | null>(null)
  const near = useRef(false)
  const atDoor = useRef(false)
  const lastPose = useRef('')
  const ray = useMemo(() => new Raycaster(undefined, undefined, 0.1, 14), [])
  const centre = useMemo(() => new Vector2(0, 0), [])
  const controllerRef = useRef<ReturnType<typeof world.createCharacterController> | null>(null)
  // created in an effect (not useMemo) so Strict Mode's mount–unmount–mount gets a live controller
  useEffect(() => {
    const c = world.createCharacterController(0.02)
    c.setSlideEnabled(true)
    controllerRef.current = c
    return () => {
      controllerRef.current = null
      world.removeCharacterController(c)
    }
  }, [world])

  /* keyboard */
  useEffect(() => {
    const keys = new Set<string>()
    const update = () => {
      const i = inputRef.current
      i.forward = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0)
      i.right = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0)
      i.run = keys.has('ShiftLeft') || keys.has('ShiftRight')
    }
    const typing = (e: KeyboardEvent) => (e.target as HTMLElement | null)?.closest?.('input, textarea, select, [contenteditable]')
    const down = (e: KeyboardEvent) => {
      if (typing(e) || e.metaKey || e.ctrlKey || e.altKey) return
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'].includes(e.code)) {
        // arrow keys only drive the walk when focus is on the canvas/body, so lists and pills keep their own arrows
        const t = e.target as HTMLElement
        if (e.code.startsWith('Arrow') && t && t !== document.body && t.tagName !== 'CANVAS' && !t.dataset.museumStage) return
        keys.add(e.code)
        update()
        if (e.code.startsWith('Arrow')) e.preventDefault()
      }
    }
    const up = (e: KeyboardEvent) => {
      keys.delete(e.code)
      update()
    }
    const blur = () => {
      keys.clear()
      update()
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
    }
  }, [inputRef])

  /* mouse / touch drag to look; double-click for pointer lock */
  useEffect(() => {
    const el = gl.domElement
    let dragging = false
    let moved = 0
    let lx = 0
    let ly = 0
    const down = (e: PointerEvent) => {
      if (e.pointerType === 'touch' && (e.target as HTMLElement) !== el) return
      dragging = true
      moved = 0
      lx = e.clientX
      ly = e.clientY
      inputRef.current.dragged = false
    }
    const move = (e: PointerEvent) => {
      if (document.pointerLockElement === el) {
        inputRef.current.lookX += e.movementX * 0.0022
        inputRef.current.lookY += e.movementY * 0.0022
        return
      }
      if (!dragging) return
      const dx = e.clientX - lx
      const dy = e.clientY - ly
      lx = e.clientX
      ly = e.clientY
      moved += Math.abs(dx) + Math.abs(dy)
      if (moved > 6) inputRef.current.dragged = true
      inputRef.current.lookX += dx * 0.004
      inputRef.current.lookY += dy * 0.004
    }
    const upFn = () => {
      dragging = false
    }
    const dbl = () => {
      if (document.pointerLockElement !== el) el.requestPointerLock?.()
    }
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', upFn)
    el.addEventListener('dblclick', dbl)
    return () => {
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', upFn)
      el.removeEventListener('dblclick', dbl)
    }
  }, [gl, inputRef])

  /* imperative API */
  useEffect(() => {
    const getPose = (): Pose => {
      const p = body.current?.translation()
      return { x: p?.x ?? start.x, z: p?.z ?? start.z, yaw: yaw.current }
    }
    const goTo: CameraApi['goTo'] = (to, opts = {}) =>
      new Promise((resolve) => {
        if (opts.cut || reducedMotion) {
          body.current?.setNextKinematicTranslation({ x: to.x, y: 0.9, z: to.z })
          body.current?.setTranslation({ x: to.x, y: 0.9, z: to.z }, true)
          yaw.current = to.yaw
          pitch.current = 0
          vel.current.set(0, 0, 0)
          resolve()
          return
        }
        glide.current = { from: getPose(), to, t: 0, dur: opts.duration ?? 2.5, done: resolve }
      })
    apiRef.current = {
      getPose,
      goTo,
      approach: (x, z, opts = {}) => {
        const p = getPose()
        const d = Math.hypot(x - p.x, z - p.z)
        const dist = opts.distance ?? Math.max(0, d - 2.2)
        const k = d > 0 ? dist / d : 0
        const targetYaw = Math.atan2(-(x - p.x), -(z - p.z))
        const nx = Math.max(-HALL.ROPE_X + 0.4, Math.min(HALL.ROPE_X - 0.4, p.x + (x - p.x) * k))
        return goTo({ x: nx, z: p.z + (z - p.z) * k, yaw: targetYaw }, opts)
      },
    }
  }, [apiRef, reducedMotion, start.x, start.z])

  const readySent = useRef(false)
  useFrame(({ camera, scene }, rawDt) => {
    if (!readySent.current && body.current) {
      readySent.current = true
      onReady?.()
    }
    const dt = Math.min(rawDt, 0.05)
    const rb = body.current
    if (!rb) return
    const i = inputRef.current
    const pos = rb.translation()

    if (glide.current) {
      const g = glide.current
      g.t = Math.min(1, g.t + dt / g.dur)
      const e = ease(g.t)
      const x = g.from.x + (g.to.x - g.from.x) * e
      const z = g.from.z + (g.to.z - g.from.z) * e
      rb.setNextKinematicTranslation({ x, y: 0.9, z })
      yaw.current = angleLerp(g.from.yaw, g.to.yaw, e)
      pitch.current *= 0.9
      if (g.t >= 1) {
        glide.current = null
        g.done()
      }
    } else if (enabled) {
      yaw.current -= i.lookX
      pitch.current = Math.max(-0.9, Math.min(0.9, pitch.current - i.lookY))
      const fwd = new Vector3(-Math.sin(yaw.current), 0, -Math.cos(yaw.current))
      const right = new Vector3(Math.cos(yaw.current), 0, -Math.sin(yaw.current))
      const want = fwd.multiplyScalar(i.forward).add(right.multiplyScalar(i.right))
      if (want.lengthSq() > 1) want.normalize()
      want.multiplyScalar(i.run ? RUN : SPEED)
      // smooth acceleration (no glide when reduced motion: snappier response)
      vel.current.lerp(want, 1 - Math.pow(reducedMotion ? 0.0001 : 0.002, dt))
      const delta = { x: vel.current.x * dt, y: 0, z: vel.current.z * dt }
      const col = rb.collider(0)
      const controller = controllerRef.current
      if (col && controller) {
        controller.computeColliderMovement(col, delta)
        const m = controller.computedMovement()
        rb.setNextKinematicTranslation({ x: pos.x + m.x, y: 0.9, z: pos.z + m.z })
      }
    }
    i.lookX = 0
    i.lookY = 0

    camera.position.set(pos.x, HALL.EYE, pos.z)
    camera.rotation.order = 'YXZ'
    camera.rotation.set(pitch.current, yaw.current, 0)

    // reticle: which portrait is under the centre of the view?
    if (++frame.current % 6 === 0) {
      ray.setFromCamera(centre, camera)
      const hit = ray.intersectObjects(scene.children, true).find((h) => findPortrait(h.object))
      const slug = hit ? findPortrait(hit.object) : null
      if (slug !== lastInView.current) {
        lastInView.current = slug
        onInView?.(slug)
      }
      const key = `${pos.x.toFixed(1)},${pos.z.toFixed(1)},${yaw.current.toFixed(2)}`
      if (key !== lastPose.current) {
        lastPose.current = key
        onPose?.({ x: pos.x, z: pos.z, yaw: yaw.current })
      }
      if (!near.current && pos.z < -HALL.LENGTH * 0.66) {
        near.current = true
        onNearDoor?.()
      }
      if (!atDoor.current && pos.z < -HALL.LENGTH + 0.6) {
        atDoor.current = true
        onDoor?.()
      }
    }
  })

  return (
    <RigidBody ref={body} type="kinematicPosition" colliders={false} position={[start.x, 0.9, start.z]} enabledRotations={[false, false, false]}>
      <CapsuleCollider args={[0.5, 0.3]} />
    </RigidBody>
  )
}

function findPortrait(o: Object3D | null): string | null {
  while (o) {
    if (typeof o.userData?.portrait === 'string') return o.userData.portrait
    o = o.parent
  }
  return null
}
