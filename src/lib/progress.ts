'use client'

import { useSyncExternalStore } from 'react'
import type { ProgressMap } from './progress-keys'

export type { ProgressMap }

/**
 * Study progress, kept in localStorage. Keys are "philosopher:<slug>" or "module:<slug>".
 * When the visitor signs in, src/lib/progress-sync.ts mirrors it to Supabase.
 */
const KEY = 'csp:progress'
const listeners = new Set<() => void>()
let cache: ProgressMap | null = null
const EMPTY: ProgressMap = {}

function readStorage(): ProgressMap {
  try {
    const raw = window.localStorage.getItem(KEY)
    const v = raw ? (JSON.parse(raw) as unknown) : {}
    return v && typeof v === 'object' ? (v as ProgressMap) : {}
  } catch {
    return {}
  }
}

export function getProgress(): ProgressMap {
  if (typeof window === 'undefined') return EMPTY
  cache ??= readStorage()
  return cache
}

function save(next: ProgressMap) {
  cache = next
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* storage unavailable */
  }
  listeners.forEach((l) => l())
}

export function setComplete(key: string, done: boolean) {
  const next = { ...getProgress() }
  if (done) next[key] = new Date().toISOString()
  else delete next[key]
  save(next)
}

/** Merge rows from the server (sign-in sync) into local progress. */
export function mergeProgress(rows: ProgressMap) {
  save({ ...getProgress(), ...rows })
}

export function clearProgress() {
  save({})
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null
      cb()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(cb)
    window.removeEventListener('storage', onStorage)
  }
}

export function useProgress(): ProgressMap {
  return useSyncExternalStore(subscribe, getProgress, () => EMPTY)
}
