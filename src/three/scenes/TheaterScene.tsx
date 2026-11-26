'use client'

import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useCallback, useEffect, useMemo, useRef } from 'react'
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
  Raycaster,
  SRGBColorSpace,
  Vector2,
  Vector3,
  type Group,
  type PointLight,
} from 'three'
import { useMuseumMaterials } from '../objects/materials'
import { createMotion, VisitorFigure, type Motion } from '../objects/VisitorFigure'
import type { QualitySettings } from '../quality'
import { AUDIENCE, BEST_SEAT, blocked, floorY, LANDING_Y, LANDING_Z, nearestSeat, pathToSeat, SEATS, TH, treadZ, walkwayZ } from './theaterLayout'

/*
 * The Video Theatre: a small cinema the visitor walks into. They come in through the lit door at
 * the back, walk down the centre aisle of a raked auditorium (navy velvet seats, a few other
 * visitors already seated), choose a seat and sit down; the view settles on the 16:9 screen and the
 * video plays. Playback itself is an HTML YouTube player laid exactly over the screen
 * (`onScreenRect`), because a cross-origin video cannot be a WebGL texture. House lights dim while
 * a film plays.
 */

export type ScreenRect = { left: number; top: number; width: number; height: number }
export type TheaterVideo = { id: string; title: string } | null
export type TheaterApi = {
  /** walk to a seat (default: the best free one) and sit down */
  sit: (seat?: number) => void
  stand: () => void
}

const HW = TH.HW
const SCREEN = TH.SCREEN
const VELVET = new MeshStandardMaterial({ color: 0x14263a, roughness: 1 })
const VELVET_DEEP = new MeshStandardMaterial({ color: 0x0e1a28, roughness: 1 })
const WOOD = new MeshStandardMaterial({ color: 0x2b1a10, roughness: 0.6 })
const FLOOR = new MeshStandardMaterial({ color: 0x1a1412, roughness: 0.95 })

/** Theatre chairs: cushion, back and armrests, one instanced mesh per part; seats carry their index for clicks. */
function Seats() {
  const parts = useRef<(InstancedMesh | null)[]>([])
  const box = useMemo(() => new BoxGeometry(1, 1, 1), [])
  const shapes = useMemo(
    () => [
      { mat: VELVET, pos: [0, 0.4, 0], scale: [0.54, 0.12, 0.5], rot: 0 }, // cushion
      { mat: VELVET, pos: [0, 0.78, 0.25], scale: [0.54, 0.66, 0.1], rot: -0.12 }, // back
      { mat: WOOD, pos: [-0.29, 0.58, 0.02], scale: [0.05, 0.06, 0.46], rot: 0 }, // armrests
      { mat: WOOD, pos: [0.29, 0.58, 0.02], scale: [0.05, 0.06, 0.46], rot: 0 },
      { mat: VELVET_DEEP, pos: [0, 0.17, 0.05], scale: [0.48, 0.34, 0.36], rot: 0 }, // base
    ],
    [],
  )
  useEffect(() => {
    const o = new Object3D()
    shapes.forEach((sh, p) => {
      const mesh = parts.current[p]
      if (!mesh) return
      SEATS.forEach((s, i) => {
        o.position.set(s.x + sh.pos[0], s.y + sh.pos[1], s.z + sh.pos[2])
        o.scale.set(sh.scale[0], sh.scale[1], sh.scale[2])
        o.rotation.set(sh.rot, 0, 0)
        o.updateMatrix()
        mesh.setMatrixAt(i, o.matrix)
      })
      mesh.instanceMatrix.needsUpdate = true
      mesh.computeBoundingSphere()
    })
  }, [shapes])
  return (
    <>
      {shapes.map((sh, p) => (
        <instancedMesh
          key={p}
          ref={(el) => {
            parts.current[p] = el
          }}
          args={[box, sh.mat, SEATS.length]}
          userData={{ seats: true }}
        />
      ))}
    </>
  )
}

/** A few other visitors, already seated (generic figures, not anyone in particular). */
function Audience() {
  return (
    <>
      {AUDIENCE.map((i) => (
        <SeatedFigure key={i} seat={i} />
      ))}
    </>
  )
}
function SeatedFigure({ seat }: { seat: number }) {
  const g = useRef<Group>(null)
  const motion = useRef<Motion>({ ...createMotion(), sit: 1 })
  const s = SEATS[seat]
  useEffect(() => {
    g.current?.position.set(s.x, s.y, s.z - 0.02)
  }, [s])
  return <VisitorFigure groupRef={g} motionRef={motion} />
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
    dim.current += ((playing ? 0.15 : 1) - dim.current) * Math.min(1, dt * 1.5)
    sconces.current.forEach((l) => {
      if (l) l.intensity = 60 * dim.current
    })
    if (glow.current) glow.current.emissiveIntensity = 0.9 * dim.current + 0.05
  })
  const sconceZ = [-4, -10, -16, -22]
  const doorW = 2
  const doorH = 3.2
  const wallH = 12
  return (
    <group>
      {/* floor by the stage, one tread per row (each row's legroom is on its own step), the entrance landing */}
      <mesh material={FLOOR} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -13]}>
        <planeGeometry args={[HW * 2, 28]} />
      </mesh>
      {Array.from({ length: TH.ROWS - 1 }, (_, i) => {
        const r = i + 1
        const h = r * TH.RISE
        return (
          <mesh key={r} material={FLOOR} position={[0, h / 2, treadZ(r)]}>
            <boxGeometry args={[HW * 2, h, TH.ROW_STEP]} />
          </mesh>
        )
      })}
      <mesh material={FLOOR} position={[0, LANDING_Y / 2, (LANDING_Z + TH.BACK_Z) / 2]}>
        <boxGeometry args={[HW * 2, LANDING_Y, TH.BACK_Z - LANDING_Z]} />
      </mesh>
      {/* aisle step lights on each riser */}
      {Array.from({ length: TH.ROWS }, (_, r) => (
        <mesh key={`a${r}`} position={[0, (r + 1) * TH.RISE - 0.04, (r === TH.ROWS - 1 ? LANDING_Z : treadZ(r + 1) - TH.ROW_STEP / 2) + 0.005]}>
          <boxGeometry args={[TH.AISLE * 1.6, 0.03, 0.02]} />
          <meshBasicMaterial color="#ffd9a0" toneMapped={false} />
        </mesh>
      ))}
      <Seats />
      <Audience />
      {/* side walls, ceiling */}
      {[-1, 1].map((s) => (
        <mesh key={s} material={m.wall} position={[s * HW, wallH / 2 - 1, -13]}>
          <boxGeometry args={[0.3, wallH, 28]} />
        </mesh>
      ))}
      <mesh position={[0, 10.5, -13]}>
        <boxGeometry args={[HW * 2, 0.3, 28]} />
        <meshStandardMaterial color="#0b1320" roughness={0.9} />
      </mesh>
      {/* back wall with the entrance door (lit, gold-framed) */}
      {[-1, 1].map((s) => (
        <mesh key={`bw${s}`} material={m.wall} position={[s * (doorW / 2 + (HW - doorW / 2) / 2), wallH / 2 - 1, TH.BACK_Z]}>
          <boxGeometry args={[HW - doorW / 2, wallH, 0.3]} />
        </mesh>
      ))}
      <mesh material={m.wall} position={[0, (LANDING_Y + doorH + wallH - 1) / 2, TH.BACK_Z]}>
        <boxGeometry args={[doorW, wallH - 1 - LANDING_Y - doorH, 0.3]} />
      </mesh>
      <mesh position={[0, LANDING_Y + doorH / 2, TH.BACK_Z + 0.6]}>
        <planeGeometry args={[doorW + 0.4, doorH + 0.4]} />
        <meshBasicMaterial color="#e9d2a6" toneMapped={false} side={DoubleSide} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={`df${s}`} material={m.gold} position={[s * (doorW / 2 + 0.06), LANDING_Y + doorH / 2, TH.BACK_Z - 0.16]}>
          <boxGeometry args={[0.12, doorH, 0.06]} />
        </mesh>
      ))}
      <mesh material={m.gold} position={[0, LANDING_Y + doorH + 0.06, TH.BACK_Z - 0.16]}>
        <boxGeometry args={[doorW + 0.24, 0.12, 0.06]} />
      </mesh>
      {!light ? <pointLight position={[0, LANDING_Y + 2.6, TH.BACK_Z - 1]} intensity={25} distance={7} decay={1.8} color="#ffd9a0" /> : null}
      {/* stage, gold edge, back wall */}
      <mesh material={WOOD} position={[0, 0.45, -24]}>
        <boxGeometry args={[HW * 2, 0.9, 4.8]} />
      </mesh>
      <mesh material={m.gold} position={[0, 0.9, TH.STAGE_FRONT]}>
        <boxGeometry args={[HW * 2, 0.06, 0.06]} />
      </mesh>
      <mesh material={m.wall} position={[0, wallH / 2 - 1, -26.4]}>
        <boxGeometry args={[HW * 2, wallH, 0.3]} />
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
          <mesh material={VELVET_DEEP} position={[s * 7.6, 5, -21.4]}>
            <boxGeometry args={[1.6, 10, 0.5]} />
          </mesh>
          <mesh material={m.gold} position={[s * 6.78, 5, -21.1]}>
            <boxGeometry args={[0.06, 10, 0.06]} />
          </mesh>
        </group>
      ))}
      <mesh material={VELVET_DEEP} position={[0, 9.4, -21.4]}>
        <boxGeometry args={[HW * 2, 1.6, 0.5]} />
      </mesh>
      <mesh material={m.gold} position={[0, 8.58, -21.1]}>
        <boxGeometry args={[13.6, 0.06, 0.06]} />
      </mesh>
      {/* folded curtains drawn back to the sides, and a valance */}
      {[-1, 1].map((s) => (
        <Curtain key={`c${s}`} width={1.6} height={8} folds={4} position={[s * 6.2, 4.9, -22.0]} />
      ))}
      <Curtain width={13.4} height={0.9} folds={14} position={[0, 8.1, -21.95]} />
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
          intensity={60}
          distance={16}
          decay={1.6}
          color="#ffd9a0"
        />
      ))}
      {/* the screen's own glow on the room */}
      <pointLight position={[0, SCREEN.y, SCREEN.z + 3]} intensity={playing ? 40 : 15} distance={24} decay={1.4} color="#c8d4e6" />
    </group>
  )
}

type Phase = 'walk' | 'toSeat' | 'sitting' | 'seated' | 'standing'

/**
 * The visitor: walks in through the door, W/S walk, A/D turn, drag to look; click a seat (or E
 * beside one, or "Take a seat") to walk there and sit. Seated, the view settles on the screen and
 * the screen's position on the page is reported for the YouTube player overlay.
 */
function Visitor({
  apiRef,
  eye,
  reducedMotion,
  onSeated,
  onScreenRect,
  onReady,
}: {
  apiRef: React.RefObject<TheaterApi | null>
  eye: boolean
  reducedMotion: boolean
  onSeated: (seat: number | null) => void
  onScreenRect: (r: ScreenRect | null) => void
  onReady: () => void
}) {
  const fig = useRef<Group>(null)
  const motion = useRef(createMotion())
  const { gl, camera, scene, size } = useThree()
  const st = useRef({
    phase: 'walk' as Phase,
    yaw: 0,
    pitch: 0,
    lookYaw: 0,
    keys: {} as Record<string, boolean>,
    path: [] as { x: number; z: number }[],
    seat: null as number | null,
    pending: null as number | null,
    t: 0,
    from: 0,
    ready: false,
    snap: true,
    intro: true,
    rect: '',
  })
  const look = useMemo(() => new Vector3(0, 3, -10), [])
  const corners = useMemo(() => [new Vector3(-SCREEN.w / 2, SCREEN.y + SCREEN.h / 2, SCREEN.z), new Vector3(SCREEN.w / 2, SCREEN.y - SCREEN.h / 2, SCREEN.z)], [])
  const cb = useRef({ onSeated, onScreenRect, onReady, reducedMotion, eye })
  useEffect(() => {
    cb.current = { onSeated, onScreenRect, onReady, reducedMotion, eye }
  })

  const goSit = useCallback((seat: number) => {
    const s = st.current
    const v = fig.current
    if (!v || AUDIENCE.includes(seat)) return
    if (s.phase === 'seated' || s.phase === 'sitting') {
      if (s.seat === seat) return
      s.pending = seat
      s.phase = 'standing'
      s.t = 1
      cb.current.onSeated(null)
      return
    }
    s.seat = seat
    s.intro = false
    if (cb.current.reducedMotion) {
      const se = SEATS[seat]
      v.position.set(se.x, se.y, walkwayZ(se.row))
      s.yaw = 0
      s.path = []
      s.phase = 'sitting'
      s.t = 1
      s.snap = true
      return
    }
    s.path = pathToSeat(v.position.x, v.position.z, seat)
    s.phase = 'toSeat'
  }, [])
  const stand = useCallback(() => {
    const s = st.current
    if (s.phase !== 'seated' && s.phase !== 'sitting') return
    s.pending = null
    s.phase = 'standing'
    cb.current.onSeated(null)
  }, [])

  useEffect(() => {
    apiRef.current = { sit: (seat) => goSit(seat ?? BEST_SEAT), stand }
  }, [apiRef, goSit, stand])

  /* keyboard: W A S D / arrows walk and turn; E sits in the nearest seat or stands up */
  useEffect(() => {
    const KEYS = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const t = e.target as HTMLElement | null
      if (t?.closest?.('input, textarea, select, [contenteditable]')) return
      const s = st.current
      if (k === 'e') {
        if (s.phase === 'seated' || s.phase === 'sitting') stand()
        else if (fig.current) {
          const near = nearestSeat(fig.current.position.x, fig.current.position.z, 1.4)
          if (near !== null) goSit(near)
        }
        return
      }
      if (!KEYS.includes(k)) return
      if (k.startsWith('arrow') && t && t !== document.body && t.tagName !== 'CANVAS') return
      if (k.startsWith('arrow')) e.preventDefault()
      if (s.phase === 'seated' || s.phase === 'sitting' || s.phase === 'standing') return
      s.keys[k] = true
      if (s.phase === 'toSeat') {
        s.phase = 'walk'
        s.path = []
      }
      s.intro = false
    }
    const up = (e: KeyboardEvent) => {
      st.current.keys[e.key.toLowerCase()] = false
    }
    const blur = () => {
      st.current.keys = {}
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
    }
  }, [goSit, stand])

  /* drag to look; click a seat to go and sit in it */
  useEffect(() => {
    const el = gl.domElement
    let drag: { x: number; y: number; moved: boolean } | null = null
    const ray = new Raycaster()
    const ndc = new Vector2()
    const down = (e: PointerEvent) => {
      drag = { x: e.clientX, y: e.clientY, moved: false }
    }
    const move = (e: PointerEvent) => {
      if (!drag) return
      const dx = e.clientX - drag.x
      const dy = e.clientY - drag.y
      if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true
      if (!drag.moved) return
      const s = st.current
      if (s.phase === 'walk' || s.phase === 'toSeat') s.yaw -= dx * 0.004
      else s.lookYaw = Math.max(-0.7, Math.min(0.7, s.lookYaw - dx * 0.003))
      s.pitch = Math.max(-0.4, Math.min(0.4, s.pitch - dy * 0.003))
      drag.x = e.clientX
      drag.y = e.clientY
    }
    const upFn = (e: PointerEvent) => {
      if (drag && !drag.moved && e.target === el) {
        const r = el.getBoundingClientRect()
        ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
        ray.setFromCamera(ndc, camera)
        const hit = ray.intersectObjects(scene.children, true).find((h) => h.object.userData.seats && h.instanceId !== undefined)
        if (hit && hit.instanceId !== undefined) goSit(hit.instanceId)
      }
      drag = null
    }
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', upFn)
    return () => {
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', upFn)
    }
  }, [gl, camera, scene, goSit])

  useFrame(({ camera: cam }, rawDt) => {
    const v = fig.current
    if (!v) return
    const s = st.current
    const dt = Math.min(rawDt, 0.05)
    const reduced = cb.current.reducedMotion
    if (!s.ready) {
      s.ready = true
      // start just outside the door and walk in (or start inside, with reduced motion)
      if (reduced) {
        v.position.set(TH.ENTRY.x, LANDING_Y, TH.ENTRY.z)
        s.intro = false
      } else {
        v.position.set(0, LANDING_Y, TH.BACK_Z + 1.2)
        s.path = [{ x: TH.ENTRY.x, z: TH.ENTRY.z - 0.6 }]
      }
      cb.current.onReady()
    }
    const a = v.position
    let moving = false
    const SPEED = 2.2

    const turnTo = (want: number, rate = 6) => {
      const d = ((want - s.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI
      s.yaw += d * Math.min(1, dt * rate)
      return Math.abs(d)
    }

    if ((s.intro || s.phase === 'toSeat') && s.path.length) {
      const g = s.path[0]
      const dx = g.x - a.x
      const dz = g.z - a.z
      const d = Math.hypot(dx, dz)
      const step = SPEED * dt
      if (d <= step) {
        a.x = g.x
        a.z = g.z
        s.path.shift()
      } else {
        a.x += (dx / d) * step
        a.z += (dz / d) * step
        turnTo(Math.atan2(-dx, -dz))
        moving = true
      }
      if (!s.path.length && s.intro) s.intro = false
    } else if (s.phase === 'toSeat') {
      // in front of the seat: face the screen, then sit back into it
      if (turnTo(0, 8) < 0.03) {
        s.yaw = 0
        s.phase = 'sitting'
        s.t = 0
      }
    } else if (s.phase === 'walk') {
      const k = s.keys
      const f = (k.w || k.arrowup ? 1 : 0) - (k.s || k.arrowdown ? 1 : 0)
      const t = (k.a || k.arrowleft ? 1 : 0) - (k.d || k.arrowright ? 1 : 0)
      s.yaw += t * dt * 1.8
      if (f) {
        const nx = a.x - Math.sin(s.yaw) * f * SPEED * dt
        const nz = a.z - Math.cos(s.yaw) * f * SPEED * dt
        if (!blocked(nx, a.z)) a.x = nx
        if (!blocked(a.x, nz)) a.z = nz
        moving = true
      }
    }

    if (s.phase === 'sitting' || s.phase === 'standing') {
      const se = SEATS[s.seat ?? BEST_SEAT]
      s.t = reduced ? (s.phase === 'sitting' ? 1 : 0) : Math.max(0, Math.min(1, s.t + (s.phase === 'sitting' ? dt : -dt) / 0.9))
      const e = s.t * s.t * (3 - 2 * s.t)
      a.x = se.x
      a.z = walkwayZ(se.row) + (se.z - 0.02 - walkwayZ(se.row)) * e
      motion.current.sit = e
      if (s.phase === 'sitting' && s.t >= 1) {
        s.phase = 'seated'
        cb.current.onSeated(s.seat)
      }
      if (s.phase === 'standing' && s.t <= 0) {
        s.phase = 'walk'
        s.lookYaw = 0
        if (s.pending !== null) {
          const p = s.pending
          s.pending = null
          goSit(p)
        }
      }
    }

    // feet on the floor (smoothly up and down the steps); seated: on the seat's row
    const seatedish = s.phase === 'sitting' || s.phase === 'seated' || s.phase === 'standing'
    const gy = seatedish ? SEATS[s.seat ?? BEST_SEAT].y : a.z > TH.BACK_Z - 0.3 ? LANDING_Y : floorY(a.z)
    a.y += (gy - a.y) * (reduced || s.snap ? 1 : Math.min(1, dt * 12))
    v.rotation.y = s.yaw
    motion.current.moving = moving
    motion.current.rate = 1
    v.visible = !(cb.current.eye && motion.current.sit > 0.5)

    // camera: behind the visitor while walking; seated, a view over their shoulder (or their own eyes) to the screen
    let cp: Vector3
    let lt: Vector3
    if (seatedish) {
      const se = SEATS[s.seat ?? BEST_SEAT]
      s.lookYaw *= Math.pow(0.6, dt)
      if (cb.current.eye) {
        // their own eyes
        cp = new Vector3(se.x, se.y + 1.17, se.z - 0.08)
        lt = new Vector3(Math.sin(s.lookYaw) * 22, SCREEN.y - 0.5 + s.pitch * 12, SCREEN.z)
      } else {
        // just behind and above their head, angled a little down: the visitor in the seat and the screen beyond
        cp = new Vector3(se.x, se.y + 1.85, se.z + 1.6)
        lt = new Vector3(Math.sin(s.lookYaw) * 22, cp.y - 1.2 + s.pitch * 12, SCREEN.z)
      }
    } else {
      const fx = -Math.sin(s.yaw)
      const fz = -Math.cos(s.yaw)
      cp = new Vector3(Math.max(-HW + 0.6, Math.min(HW - 0.6, a.x - fx * 3.2)), a.y + 2.2, Math.min(TH.BACK_Z - 0.35, a.z - fz * 3.2))
      lt = new Vector3(a.x + fx * 3, a.y + 1.5 + s.pitch * 4, a.z + fz * 3)
    }
    const k = s.snap || reduced ? 1 : Math.min(1, dt * 3)
    cam.position.lerp(cp, k)
    look.lerp(lt, s.snap || reduced ? 1 : Math.min(1, dt * 4))
    cam.lookAt(look)
    cam.updateMatrixWorld()
    s.snap = false

    // where the screen is on the page, once seated and the view has settled (for the YouTube player)
    let key = ''
    let rect: ScreenRect | null = null
    if (s.phase === 'seated' && cam.position.distanceTo(cp) < 0.05) {
      const p = corners[0].clone().project(cam)
      const q = corners[1].clone().project(cam)
      rect = {
        left: Math.round(((p.x + 1) / 2) * size.width),
        top: Math.round(((1 - p.y) / 2) * size.height),
        width: Math.round(((q.x - p.x) / 2) * size.width),
        height: Math.round(((p.y - q.y) / 2) * size.height),
      }
      key = `${rect.left},${rect.top},${rect.width},${rect.height}`
    }
    if (key !== s.rect) {
      s.rect = key
      cb.current.onScreenRect(rect)
    }
  })
  return <VisitorFigure groupRef={fig} motionRef={motion} />
}

export function TheaterScene({
  video,
  playing,
  idleTitle,
  settings,
  reducedMotion,
  eye,
  ariaLabel,
  apiRef,
  onSeated,
  onScreenRect,
  onReady,
}: {
  video: TheaterVideo
  playing: boolean
  idleTitle: string
  settings: QualitySettings
  reducedMotion: boolean
  eye: boolean
  ariaLabel: string
  apiRef: React.RefObject<TheaterApi | null>
  onSeated: (seat: number | null) => void
  onScreenRect: (r: ScreenRect | null) => void
  onReady: () => void
}) {
  return (
    <Canvas
      dpr={settings.dpr}
      gl={{ antialias: settings.antialias, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.1 }}
      camera={{ fov: 55, near: 0.1, far: 120, position: [0, LANDING_Y + 2.2, TH.BACK_Z - 0.4] }}
      onCreated={({ scene }) => {
        scene.background = new Color('#05070b')
        scene.fog = new FogExp2(0x05070b, 0.012)
      }}
      aria-label={ariaLabel}
      role="img"
      tabIndex={0}
      data-museum-stage="true"
    >
      <hemisphereLight args={[0x8090b0, 0x0b0d12, playing ? 0.3 : 0.9]} />
      <Hall video={video} idleTitle={idleTitle} playing={playing} settings={settings} />
      <Visitor apiRef={apiRef} eye={eye} reducedMotion={reducedMotion} onSeated={onSeated} onScreenRect={onScreenRect} onReady={onReady} />
    </Canvas>
  )
}
