'use client'

import { useRef } from 'react'
import type { MoveInput } from '@/three/controls/FirstPerson'
import styles from './museum.module.css'

/** On-screen joystick for touch devices: writes walk intent into the shared input. */
export function Joystick({ inputRef, label }: { inputRef: React.RefObject<MoveInput>; label: string }) {
  const base = useRef<HTMLDivElement>(null)
  const knob = useRef<HTMLDivElement>(null)
  const id = useRef<number | null>(null)

  const move = (e: React.PointerEvent) => {
    if (id.current !== e.pointerId || !base.current) return
    const r = base.current.getBoundingClientRect()
    const R = r.width / 2
    let dx = e.clientX - (r.left + R)
    let dy = e.clientY - (r.top + R)
    const d = Math.hypot(dx, dy)
    if (d > R) {
      dx = (dx / d) * R
      dy = (dy / d) * R
    }
    inputRef.current.right = dx / R
    inputRef.current.forward = -dy / R
    if (knob.current) knob.current.style.transform = `translate(${dx}px, ${dy}px)`
  }
  const end = () => {
    id.current = null
    inputRef.current.right = 0
    inputRef.current.forward = 0
    if (knob.current) knob.current.style.transform = ''
  }
  return (
    <div
      ref={base}
      className={styles.joystick}
      role="presentation"
      aria-label={label}
      onPointerDown={(e) => {
        id.current = e.pointerId
        e.currentTarget.setPointerCapture(e.pointerId)
        move(e)
      }}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <div ref={knob} className={styles.knob} />
    </div>
  )
}
