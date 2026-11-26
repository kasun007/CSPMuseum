'use client'

import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import {
  ACESFilmicToneMapping,
  BoxGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  FogExp2,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  SRGBColorSpace,
  Vector3,
  type PointLight,
} from 'three'
import { useMuseumMaterials } from '../objects/materials'
import type { QualitySettings } from '../quality'

/*
 * The Video Hall: a small theatre. Raked rows of navy velvet seats with a centre aisle, a stage
 * with a gold edge, a gold-trimmed proscenium, folded navy curtains and a 16:9 screen. The screen
 * shows the selected video's thumbnail and title; playback itself is an HTML YouTube player laid
 * exactly over the screen (`onScreenRect`), because a cross-origin video cannot be a WebGL texture.
 * House lights dim while a film plays.
 */

export type ScreenRect = { left: number; top: number; width: number; height: number }
export type TheaterVideo = { id: string; title: string } | null

const HW = 9
const SCREEN = { w: 12, h: 6.75, y: 5.1, z: -25.6 }
const ROWS = 8
const ROW_STEP = 1.15
const RISE = 0.3
const FRONT_Z = -12
/** the visitor's seat: centre aisle, fourth row from the front */
const SEAT = new Vector3(0, 3 * RISE + 1.25, FRONT_Z + 3 * ROW_STEP + 0.4)
const DOOR = new Vector3(0, 7 * RISE + 1.7, -1.2)
const VELVET = new MeshStandardMaterial({ color: 0x14263a, roughness: 1 })
const VELVET_DEEP = new MeshStandardMaterial({ color: 0x0e1a28, roughness: 1 })

function Seats() {
  const cushions = useRef<InstancedMesh>(null)
  const backs = useRef<InstancedMesh>(null)
  const seats = useMemo(() => {
    const out: { x: number; y: number; z: number }[] = []
    for (let r = 0; r < ROWS; r++)
      for (const side of [-1, 1])
        for (let k = 0; k < 6; k++) out.push({ x: side * (1.2 + k * 0.62), y: r * RISE, z: FRONT_Z + r * ROW_STEP })
    return out
  }, [])
  useEffect(() => {
    const o = new Object3D()
    seats.forEach((s, i) => {
      o.position.set(s.x, s.y + 0.42, s.z)
      o.scale.set(0.54, 0.14, 0.5)
      o.updateMatrix()
      cushions.current?.setMatrixAt(i, o.matrix)
      o.position.set(s.x, s.y + 0.82, s.z + 0.24)
      o.scale.set(0.54, 0.72, 0.1)
      o.rotation.x = -0.12
      o.updateMatrix()
      backs.current?.setMatrixAt(i, o.matrix)
      o.rotation.x = 0
    })
    if (cushions.current) cushions.current.instanceMatrix.needsUpdate = true
    if (backs.current) backs.current.instanceMatrix.needsUpdate = true
  }, [seats])
  const box = useMemo(() => new BoxGeometry(1, 1, 1), [])
  return (
    <>
      <instancedMesh ref={cushions} args={[box, VELVET, seats.length]} />
      <instancedMesh ref={backs} args={[box, VELVET, seats.length]} />
    </>
  )
}

/** A curtain with folds: a plane whose vertices ripple in z. */
function Curtain({ width, height, folds, ...props }: { width: number; height: number; folds: number } & { position: [number, number, number] }) {
  const geo = useMemo(() => {
    const g = new PlaneGeometry(width, height, folds * 8, 1)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / width) * folds * Math.PI * 2) * 0.18)
    g.computeVertexNormals()
    return g
  }, [width, height, folds])
  return (
    <mesh geometry={geo} {...props}>
      <meshStandardMaterial color="#1b2f47" roughness={0.95} side={DoubleSide} />
    </mesh>
  )
}

/** The screen's picture: the video thumbnail (YouTube allows cross-origin use) under a title band, or a title card. */
function useScreenTexture(video: TheaterVideo, idleTitle: string) {
  const { canvas, tex, refresh } = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 1280
    c.height = 720
    const t = new CanvasTexture(c)
    t.colorSpace = SRGBColorSpace
    /** upload the redrawn canvas to the GPU */
    const refresh = () => {
      t.needsUpdate = true
    }
    return { canvas: c, tex: t, refresh }
  }, [])
  useEffect(() => {
    let alive = true
    const g = canvas.getContext('2d')!
    const family = getComputedStyle(document.documentElement).getPropertyValue('--font-sans').trim() || 'sans-serif'
    const draw = (img: HTMLImageElement | null) => {
      if (!alive) return
      g.fillStyle = '#0b1220'
      g.fillRect(0, 0, 1280, 720)
      if (img) {
        const s = Math.max(1280 / img.width, 720 / img.height)
        g.drawImage(img, (1280 - img.width * s) / 2, (720 - img.height * s) / 2, img.width * s, img.height * s)
        const band = g.createLinearGradient(0, 470, 0, 720)
        band.addColorStop(0, 'rgba(7,10,16,0)')
        band.addColorStop(1, 'rgba(7,10,16,.92)')
        g.fillStyle = band
        g.fillRect(0, 470, 1280, 250)
      } else {
        const r = g.createRadialGradient(640, 300, 40, 640, 360, 720)
        r.addColorStop(0, '#22384f')
        r.addColorStop(1, '#070a10')
        g.fillStyle = r
        g.fillRect(0, 0, 1280, 720)
      }
      g.fillStyle = img ? '#f6f5f1' : '#a8834a'
      g.textAlign = img ? 'left' : 'center'
      g.font = `500 ${img ? 40 : 72}px ${family}`
      const text = video?.title ?? idleTitle
      const words = text.split(' ')
      const lines: string[] = []
      let line = ''
      for (const w of words) {
        const t = line ? `${line} ${w}` : w
        if (g.measureText(t).width > 1160 && line) {
          lines.push(line)
          line = w
        } else line = t
      }
      if (line) lines.push(line)
      const shown = lines.slice(0, 2)
      shown.forEach((l, i) => g.fillText(l, img ? 60 : 640, img ? 640 - (shown.length - 1 - i) * 50 : 380 + i * 84))
      refresh()
    }
    if (!video) {
      draw(null)
      return () => {
        alive = false
      }
    }
    draw(null)
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => draw(img)
    img.onerror = () => draw(null)
    img.src = `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`
    return () => {
      alive = false
    }
  }, [video, idleTitle, canvas, refresh])
  useEffect(() => () => tex.dispose(), [tex])
  return tex
}

function Hall({ video, idleTitle, playing, settings }: { video: TheaterVideo; idleTitle: string; playing: boolean; settings: QualitySettings }) {
  const m = useMuseumMaterials()
  const screen = useScreenTexture(video, idleTitle)
  const sconces = useRef<(PointLight | null)[]>([])
  const glow = useRef<MeshStandardMaterial>(null)
  const dim = useRef(1)
  const light = settings.quality === 'light'
  useFrame((_, dt) => {
    dim.current += ((playing ? 0.18 : 1) - dim.current) * Math.min(1, dt * 1.5)
    sconces.current.forEach((l) => {
      if (l) l.intensity = 18 * dim.current
    })
    if (glow.current) glow.current.emissiveIntensity = 0.9 * dim.current + 0.05
  })
  const sconceZ = [-4, -10, -16, -22]
  return (
    <group>
      {/* raked floor: one step per row, then the flat front by the stage */}
      {Array.from({ length: ROWS }, (_, r) => (
        <mesh key={r} position={[0, r * RISE - 0.15 + RISE / 2, FRONT_Z + r * ROW_STEP]}>
          <boxGeometry args={[HW * 2, r * RISE + 0.3, ROW_STEP]} />
          <meshStandardMaterial color="#1a1412" roughness={0.95} />
        </mesh>
      ))}
      <mesh position={[0, 7 * RISE + 0.5, -2.2]}>
        <boxGeometry args={[HW * 2, 7 * RISE + 1, 4.4]} />
        <meshStandardMaterial color="#1a1412" roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, -19]}>
        <planeGeometry args={[HW * 2, 14]} />
        <meshStandardMaterial color="#1a1412" roughness={0.95} />
      </mesh>
      {/* aisle step lights */}
      {Array.from({ length: ROWS }, (_, r) => (
        <mesh key={`a${r}`} position={[0, r * RISE + 0.02, FRONT_Z + r * ROW_STEP + ROW_STEP / 2 - 0.02]}>
          <boxGeometry args={[1.2, 0.03, 0.04]} />
          <meshBasicMaterial color="#ffd9a0" toneMapped={false} />
        </mesh>
      ))}
      <Seats />
      {/* walls, ceiling */}
      {[-1, 1].map((s) => (
        <mesh key={s} material={m.wall} position={[s * HW, 5, -13]}>
          <boxGeometry args={[0.3, 12, 28]} />
        </mesh>
      ))}
      <mesh material={m.wall} position={[0, 5, 0.8]}>
        <boxGeometry args={[HW * 2, 12, 0.3]} />
      </mesh>
      <mesh position={[0, 10.5, -13]}>
        <boxGeometry args={[HW * 2, 0.3, 28]} />
        <meshStandardMaterial color="#0b1320" roughness={0.9} />
      </mesh>
      {/* stage, gold edge, back wall */}
      <mesh position={[0, 0.45, -24]}>
        <boxGeometry args={[HW * 2, 0.9, 4.4]} />
        <meshStandardMaterial color="#2b1a10" roughness={0.6} />
      </mesh>
      <mesh material={m.gold} position={[0, 0.9, -21.8]}>
        <boxGeometry args={[HW * 2, 0.06, 0.06]} />
      </mesh>
      <mesh material={m.wall} position={[0, 5, -26.4]}>
        <boxGeometry args={[HW * 2, 12, 0.3]} />
      </mesh>
      {/* the screen with a dark border */}
      <mesh position={[0, SCREEN.y, SCREEN.z - 0.05]}>
        <planeGeometry args={[SCREEN.w + 0.4, SCREEN.h + 0.4]} />
        <meshBasicMaterial color="#05070b" />
      </mesh>
      <mesh position={[0, SCREEN.y, SCREEN.z]}>
        <planeGeometry args={[SCREEN.w, SCREEN.h]} />
        <meshBasicMaterial map={screen} toneMapped={false} />
      </mesh>
      {/* proscenium: navy frame with gold trim */}
      {[-1, 1].map((s) => (
        <group key={`p${s}`}>
          <mesh material={VELVET_DEEP} position={[s * 7.6, 5, -21.6]}>
            <boxGeometry args={[1.6, 10, 0.5]} />
          </mesh>
          <mesh material={m.gold} position={[s * 6.78, 5, -21.3]}>
            <boxGeometry args={[0.06, 10, 0.06]} />
          </mesh>
        </group>
      ))}
      <mesh material={VELVET_DEEP} position={[0, 9.4, -21.6]}>
        <boxGeometry args={[HW * 2, 1.6, 0.5]} />
      </mesh>
      <mesh material={m.gold} position={[0, 8.58, -21.3]}>
        <boxGeometry args={[13.6, 0.06, 0.06]} />
      </mesh>
      {/* folded curtains drawn back to the sides, and a valance */}
      {[-1, 1].map((s) => (
        <Curtain key={`c${s}`} width={1.6} height={8} folds={4} position={[s * 6.2, 4.9, -22.2]} />
      ))}
      <Curtain width={13.4} height={0.9} folds={14} position={[0, 8.1, -22.15]} />
      {/* wall sconces: dim while a film plays */}
      {sconceZ.flatMap((z) =>
        [-1, 1].map((s) => (
          <group key={`${s}${z}`} position={[s * (HW - 0.2), 5.2, z]}>
            <mesh material={m.gold}>
              <cylinderGeometry args={[0.12, 0.06, 0.4, 12]} />
            </mesh>
            <mesh position={[0, 0.28, 0]}>
              <sphereGeometry args={[0.14, 12, 10]} />
              <meshStandardMaterial ref={s === -1 && z === -4 ? glow : undefined} color="#ffe0b0" emissive="#ffcf8a" emissiveIntensity={0.9} />
            </mesh>
          </group>
        )),
      )}
      {(light ? [-10] : sconceZ).map((z, i) => (
        <pointLight
          key={z}
          ref={(el) => {
            sconces.current[i] = el
          }}
          position={[0, 7, z]}
          intensity={18}
          distance={14}
          decay={1.6}
          color="#ffd9a0"
        />
      ))}
      {/* the screen's own glow on the room */}
      <pointLight position={[0, SCREEN.y, SCREEN.z + 3]} intensity={playing ? 26 : 10} distance={22} decay={1.4} color="#c8d4e6" />
    </group>
  )
}

/** Glide from the door to the seat (cut with reduced motion); drag to look; report the screen's position on the page. */
function Viewer({ reducedMotion, onScreenRect, onReady }: { reducedMotion: boolean; onScreenRect: (r: ScreenRect) => void; onReady: () => void }) {
  const { gl, size } = useThree()
  const t = useRef(reducedMotion ? 1 : 0)
  const look = useRef({ yaw: 0, pitch: 0 })
  const last = useRef('')
  const ready = useRef(false)
  const corners = useMemo(
    () => [new Vector3(-SCREEN.w / 2, SCREEN.y + SCREEN.h / 2, SCREEN.z), new Vector3(SCREEN.w / 2, SCREEN.y - SCREEN.h / 2, SCREEN.z)],
    [],
  )
  const cb = useRef({ onScreenRect, onReady })
  useEffect(() => {
    cb.current = { onScreenRect, onReady }
  })
  useEffect(() => {
    const el = gl.domElement
    let drag: { x: number; y: number } | null = null
    const down = (e: PointerEvent) => {
      drag = { x: e.clientX, y: e.clientY }
    }
    const move = (e: PointerEvent) => {
      if (!drag) return
      look.current.yaw = Math.max(-0.6, Math.min(0.6, look.current.yaw - (e.clientX - drag.x) * 0.003))
      look.current.pitch = Math.max(-0.3, Math.min(0.3, look.current.pitch - (e.clientY - drag.y) * 0.003))
      drag = { x: e.clientX, y: e.clientY }
    }
    const up = () => {
      drag = null
    }
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    return () => {
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
  }, [gl])
  useFrame(({ camera }, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    t.current = Math.min(1, t.current + dt / 2.6)
    const e = t.current < 0.5 ? 4 * t.current ** 3 : 1 - (-2 * t.current + 2) ** 3 / 2
    camera.position.lerpVectors(DOOR, SEAT, e)
    // the view eases back to the screen when not dragging
    look.current.yaw *= Math.pow(0.5, dt)
    look.current.pitch *= Math.pow(0.5, dt)
    const target = new Vector3(Math.sin(look.current.yaw) * 20, SCREEN.y - 0.4 + look.current.pitch * 20, SCREEN.z)
    camera.lookAt(target)
    camera.updateMatrixWorld()
    if (!ready.current && t.current >= 1) {
      ready.current = true
      cb.current.onReady()
    }
    // where the screen is on the page (for the YouTube player overlay)
    const a = corners[0].clone().project(camera)
    const b = corners[1].clone().project(camera)
    const r = {
      left: Math.round(((a.x + 1) / 2) * size.width),
      top: Math.round(((1 - a.y) / 2) * size.height),
      width: Math.round(((b.x - a.x) / 2) * size.width),
      height: Math.round(((a.y - b.y) / 2) * size.height),
    }
    const key = `${r.left},${r.top},${r.width},${r.height}`
    if (key !== last.current) {
      last.current = key
      cb.current.onScreenRect(r)
    }
  })
  return null
}

export function TheaterScene({
  video,
  playing,
  idleTitle,
  settings,
  reducedMotion,
  ariaLabel,
  onScreenRect,
  onReady,
}: {
  video: TheaterVideo
  playing: boolean
  idleTitle: string
  settings: QualitySettings
  reducedMotion: boolean
  ariaLabel: string
  onScreenRect: (r: ScreenRect) => void
  onReady: () => void
}) {
  return (
    <Canvas
      dpr={settings.dpr}
      gl={{ antialias: settings.antialias, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.1 }}
      camera={{ fov: 50, near: 0.1, far: 120, position: [DOOR.x, DOOR.y, DOOR.z] }}
      onCreated={({ scene }) => {
        scene.background = new Color('#05070b')
        scene.fog = new FogExp2(0x05070b, 0.012)
      }}
      aria-label={ariaLabel}
      role="img"
    >
      <hemisphereLight args={[0x8090b0, 0x0b0d12, playing ? 0.25 : 0.7]} />
      <Hall video={video} idleTitle={idleTitle} playing={playing} settings={settings} />
      <Viewer reducedMotion={reducedMotion} onScreenRect={onScreenRect} onReady={onReady} />
    </Canvas>
  )
}

