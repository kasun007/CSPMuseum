'use client'

import { useCallback, useSyncExternalStore } from 'react'

/**
 * Visitor preferences kept in localStorage: reduced motion (site toggle, on top of the
 * device setting) and lightweight mode (forces the "light" 3D tier / 2D views).
 */

export type MotionSetting = 'system' | 'on' | 'off'

const KEYS = {
  motion: 'csp:reduced-motion',
  lightweight: 'csp:lightweight',
} as const

const listeners = new Set<() => void>()
function emit() {
  listeners.forEach((l) => l())
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  const mq = typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null
  mq?.addEventListener('change', cb)
  const onStorage = (e: StorageEvent) => {
    if (e.key && (Object.values(KEYS) as string[]).includes(e.key)) cb()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(cb)
    mq?.removeEventListener('change', cb)
    window.removeEventListener('storage', onStorage)
  }
}

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, value)
  } catch {
    /* storage unavailable (private mode) — keep in memory only */
  }
  emit()
}

export function getMotionSetting(): MotionSetting {
  const v = read(KEYS.motion)
  return v === 'on' || v === 'off' ? v : 'system'
}

export function systemPrefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function isReducedMotion(): boolean {
  const s = getMotionSetting()
  return s === 'on' || (s === 'system' && systemPrefersReducedMotion())
}

export function isLightweight(): boolean {
  return read(KEYS.lightweight) === 'on'
}

export function setMotionSetting(v: MotionSetting) {
  write(KEYS.motion, v === 'system' ? null : v)
  document.documentElement.dataset.reducedMotion = String(isReducedMotion())
}

export function setLightweight(on: boolean) {
  write(KEYS.lightweight, on ? 'on' : null)
}

/** True when motion should be cut: device setting or the site's own toggle. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, isReducedMotion, () => false)
}

export function useMotionSetting(): [MotionSetting, (v: MotionSetting) => void] {
  const v = useSyncExternalStore(subscribe, getMotionSetting, () => 'system' as MotionSetting)
  return [v, setMotionSetting]
}

export function useLightweight(): [boolean, (on: boolean) => void] {
  const v = useSyncExternalStore(subscribe, isLightweight, () => false)
  const set = useCallback((on: boolean) => setLightweight(on), [])
  return [v, set]
}

/** Inline script for <head>: applies the stored motion preference before first paint. */
export const motionBootScript = `try{var s=localStorage.getItem('${KEYS.motion}');var m=matchMedia('(prefers-reduced-motion: reduce)').matches;document.documentElement.dataset.reducedMotion=String(s==='on'||(s!=='off'&&m))}catch(e){}`
