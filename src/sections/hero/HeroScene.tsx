import { useEffect, useMemo, useRef, type MutableRefObject } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { BallCollider, ConvexHullCollider, CuboidCollider, Physics, RigidBody, useRapier, type RapierRigidBody } from '@react-three/rapier'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { useStore } from '../../lib/store'
import { HALF, makeParts, type Part, type Tone } from './parts'

/**
 * Act 1 "Raw parts": ~40 glossy website parts in a Rapier physics box.
 * Parts fall in, a soft force field pushes them away from the cursor, and any part can be
 * grabbed and thrown (desktop) or flicked with a tap (touch). On touch screens gravity
 * leans with the finger and with scroll speed. Loaded lazily by Hero.tsx.
 */

type Pointer = { x: number; y: number; inside: boolean; down: boolean; touch: boolean }
type Drag = { body: RapierRigidBody } | null
type Mats = Record<Tone, THREE.MeshPhysicalMaterial>

// ---------- Shared geometry (cached so 40 parts reuse a handful of buffers) ----------

const geoCache = new Map<string, THREE.BufferGeometry>()
function rbox(w: number, h: number, d: number, r: number) {
  const key = `${w}|${h}|${d}|${r}`
  let g = geoCache.get(key)
  if (!g) { g = new RoundedBoxGeometry(w, h, d, 4, r); geoCache.set(key, g) }
  return g
}

let cursorGeo: THREE.ExtrudeGeometry | null = null
/** Classic pointer arrow, extruded with a soft bevel and centred on its origin. */
function arrow() {
  if (cursorGeo) return cursorGeo
  const s = new THREE.Shape()
  const pts: [number, number][] = [[0, 0], [0, -1.55], [0.4, -1.18], [0.68, -1.8], [0.93, -1.69], [0.66, -1.08], [1.15, -1.08]]
  s.moveTo(...pts[0])
  pts.slice(1).forEach((p) => s.lineTo(...p))
  s.closePath()
  cursorGeo = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 3 })
  cursorGeo.center()
  return cursorGeo
}

/** Colours come from the theme tokens: --accent plus the darker / lighter of --bg and --fg. */
function readColors(mode: string) {
  const css = getComputedStyle(document.documentElement)
  const v = (n: string) => css.getPropertyValue(n).trim() || '#888'
  const bg = v('--bg'), fg = v('--fg')
  const dark = new THREE.Color(mode === 'paper' ? fg : bg).lerp(new THREE.Color(mode === 'paper' ? bg : fg), 0.08)
  const light = new THREE.Color(mode === 'paper' ? bg : fg)
  return { accent: new THREE.Color(v('--accent')), dark, light }
}

function useMaterials(): Mats {
  const mode = useStore((s) => s.mode)
  const invalidate = useThree((s) => s.invalidate)
  const mats = useMemo<Mats>(() => {
    const make = () => new THREE.MeshPhysicalMaterial({ roughness: 0.28, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08 })
    return { accent: make(), dark: make(), light: make() }
  }, [])
  useEffect(() => {
    const c = readColors(mode)
    mats.accent.color.copy(c.accent)
    mats.dark.color.copy(c.dark)
    mats.light.color.copy(c.light)
    invalidate()
  }, [mode, mats, invalidate])
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats])
  return mats
}

const contrast = (t: Tone): Tone => (t === 'light' ? 'dark' : 'light')

// ---------- One part: its look and its collider ----------

function PartMesh({ part, mats }: { part: Part; mats: Mats }) {
  const m = mats[part.tone]
  const c = mats[contrast(part.tone)]
  switch (part.kind) {
    case 'button':
      return (
        <>
          <mesh geometry={rbox(1.9, 0.62, 0.34, 0.3)} material={m} />
          <mesh geometry={rbox(0.8, 0.1, 0.04, 0.05)} material={c} position={[0, 0, 0.17]} />
        </>
      )
    case 'toggle':
      return (
        <>
          <mesh geometry={rbox(1.2, 0.6, 0.36, 0.29)} material={m} />
          <mesh geometry={rbox(0.5, 0.5, 0.5, 0.24)} material={c} position={[0.3, 0, 0.06]} />
        </>
      )
    case 'window':
      return (
        <>
          <mesh geometry={rbox(2.4, 1.6, 0.2, 0.08)} material={m} />
          <mesh geometry={rbox(2.24, 0.16, 0.04, 0.03)} material={c} position={[0, 0.64, 0.1]} />
          <mesh geometry={rbox(0.95, 0.5, 0.04, 0.04)} material={mats.accent} position={[-0.55, 0.12, 0.1]} />
          <mesh geometry={rbox(0.8, 0.08, 0.04, 0.03)} material={c} position={[0.5, 0.26, 0.1]} />
          <mesh geometry={rbox(0.6, 0.08, 0.04, 0.03)} material={c} position={[0.4, 0.08, 0.1]} />
          {[-0.72, 0, 0.72].map((x) => <mesh key={x} geometry={rbox(0.62, 0.36, 0.04, 0.04)} material={c} position={[x, -0.42, 0.1]} />)}
        </>
      )
    case 'card':
      return (
        <>
          <mesh geometry={rbox(1.3, 1.6, 0.16, 0.07)} material={m} />
          <mesh geometry={rbox(1.1, 0.9, 0.04, 0.04)} material={part.tone === 'accent' ? c : mats.accent} position={[0, 0.25, 0.08]} />
          <mesh geometry={rbox(0.7, 0.09, 0.04, 0.04)} material={c} position={[-0.15, -0.42, 0.08]} />
          <mesh geometry={rbox(0.9, 0.07, 0.04, 0.03)} material={c} position={[-0.05, -0.58, 0.08]} />
        </>
      )
    case 'phone':
      return (
        <>
          <mesh geometry={rbox(0.86, 1.7, 0.18, 0.14)} material={m} />
          <mesh geometry={rbox(0.72, 1.46, 0.04, 0.08)} material={mats.accent} position={[0, 0, 0.09]} />
          <mesh geometry={rbox(0.24, 0.06, 0.03, 0.03)} material={m} position={[0, 0.64, 0.115]} />
        </>
      )
    case 'cursor':
      return <mesh geometry={arrow()} material={m} />
  }
}

function PartBody({ part, spawn, mats, register, onGrab }: {
  part: Part
  spawn: [number, number, number]
  mats: Mats
  register: (i: number, b: RapierRigidBody | null) => void
  onGrab: (b: RapierRigidBody, e: ThreeEvent<PointerEvent>) => void
}) {
  const ref = useRef<RapierRigidBody>(null)
  useEffect(() => { register(part.id, ref.current); return () => register(part.id, null) }, [part.id, register])
  const hull = useMemo(() => {
    if (part.kind !== 'cursor') return null
    const pos = arrow().attributes.position.array as ArrayLike<number>
    return Float32Array.from(pos, (v) => v * part.s)
  }, [part])
  const half = part.kind === 'cursor' ? null : HALF[part.kind].map((v) => v * part.s) as [number, number, number]
  return (
    <RigidBody
      ref={ref}
      colliders={false}
      position={spawn}
      rotation={part.rot}
      restitution={0.25}
      friction={0.6}
      linearDamping={0.35}
      angularDamping={0.45}
      ccd
    >
      {half ? <CuboidCollider args={half} /> : <ConvexHullCollider args={[hull!]} />}
      <group scale={part.s} onPointerDown={(e) => { e.stopPropagation(); if (ref.current) onGrab(ref.current, e) }}>
        <PartMesh part={part} mats={mats} />
      </group>
    </RigidBody>
  )
}

// ---------- The box the parts live in ----------

function Walls() {
  const { width: w, height: h } = useThree((s) => s.viewport)
  const tall = h + 30 // walls rise far above the card so parts can spawn and be thrown high
  return (
    <RigidBody type="fixed" colliders={false}>
      <CuboidCollider args={[w, 0.5, 4]} position={[0, -h / 2 - 0.5, 0]} />
      <CuboidCollider args={[w, 0.5, 4]} position={[0, h / 2 + 30, 0]} />
      <CuboidCollider args={[0.5, tall, 4]} position={[-w / 2 - 0.5, 0, 0]} />
      <CuboidCollider args={[0.5, tall, 4]} position={[w / 2 + 0.5, 0, 0]} />
      {/* A shallow glass box (inner depth 2.6) keeps parts stacking up, facing the camera. */}
      <CuboidCollider args={[w, tall, 0.5]} position={[0, 0, -1.8]} />
      <CuboidCollider args={[w, tall, 0.5]} position={[0, 0, 1.8]} />
    </RigidBody>
  )
}

// ---------- Interaction: force field, kinematic pusher, drag, tilt ----------

const tmp = new THREE.Vector3()

function Interaction({ pointer, drag, bodies, mobile, active }: {
  active: boolean
  pointer: MutableRefObject<Pointer>
  drag: MutableRefObject<Drag>
  bodies: MutableRefObject<(RapierRigidBody | null)[]>
  mobile: boolean
}) {
  const pusher = useRef<RapierRigidBody>(null)
  const { world } = useRapier()
  const wasInside = useRef(false)
  const grav = useRef({ x: 0, y: -9.81, woke: 0 })
  const lastScroll = useRef(typeof window !== 'undefined' ? window.scrollY : 0)
  const invalidate = useThree((s) => s.invalidate)

  // Wake the on-demand render loop for input that can move parts while they sleep.
  useEffect(() => {
    if (!active) return
    const move = () => { if (pointer.current.inside || drag.current) invalidate() }
    const scroll = () => invalidate()
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerdown', move, { passive: true })
    if (mobile) window.addEventListener('scroll', scroll, { passive: true })
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', move)
      window.removeEventListener('scroll', scroll)
    }
  }, [pointer, drag, mobile, invalidate, active])

  // Back on screen: one frame restarts the loop (Rapier keeps it going if parts were mid-fall).
  useEffect(() => { if (active) invalidate() }, [active, invalidate])

  useFrame((state, dt) => {
    const { width: w, height: h } = state.viewport
    const p = pointer.current
    const px = (p.x * w) / 2, py = (p.y * h) / 2
    const held = drag.current?.body

    // Kinematic sphere that follows the mouse: hard push for parts it touches.
    const k = pusher.current
    if (k) {
      const on = p.inside && !held && !p.touch
      if (on && !wasInside.current) k.setTranslation({ x: px, y: py, z: 0 }, true)
      if (on) k.setNextKinematicTranslation({ x: px, y: py, z: 0 })
      else if (wasInside.current) k.setTranslation({ x: 0, y: -60, z: 0 }, true)
      wasInside.current = on
    }

    // Soft radial force field around the cursor (Lusion-style), skipped while dragging.
    if (p.inside && !held && !p.touch) {
      const R = 2.6
      for (const b of bodies.current) {
        if (!b) continue
        const t = b.translation()
        const dx = t.x - px, dy = t.y - py
        const d = Math.hypot(dx, dy)
        if (d < R && d > 0.001) {
          const f = (1 - d / R) * 0.9 * b.mass() * dt * 6
          b.applyImpulse({ x: (dx / d) * f, y: (dy / d) * f, z: 0 }, true)
        }
      }
    }

    // Drag: steer the held part's velocity toward the pointer; release keeps it = a throw.
    if (held) {
      const t = held.translation()
      tmp.set(px - t.x, py - t.y, 0.6 - t.z).multiplyScalar(14)
      if (tmp.length() > 38) tmp.setLength(38)
      held.setLinvel(tmp, true)
      const av = held.angvel()
      held.setAngvel({ x: av.x * 0.9, y: av.y * 0.9, z: av.z * 0.9 }, true)
    }

    // Touch screens: gravity leans with the finger and lifts with scroll speed.
    if (mobile) {
      const sy = window.scrollY
      const dv = sy - lastScroll.current
      lastScroll.current = sy
      const tx = p.inside && p.down ? p.x * 5 : 0
      const ty = -9.81 + Math.max(-6, Math.min(16, dv * 1.4))
      const g = grav.current
      g.x += (tx - g.x) * 0.08
      g.y += (ty - g.y) * 0.12
      world.gravity = { x: g.x, y: g.y, z: 0 }
      // Sleeping bodies ignore gravity changes, so wake them when it shifts noticeably.
      if (Math.abs(g.x - g.woke) > 0.4 || g.y > -8) {
        g.woke = g.x
        bodies.current.forEach((b) => b?.wakeUp())
      }
    }
  })

  return (
    <RigidBody ref={pusher} type="kinematicPosition" colliders={false} position={[0, -60, 0]}>
      <BallCollider args={[0.55]} />
    </RigidBody>
  )
}

// ---------- Scene ----------

function Scene({ mobile, active, pointer, drag, onReady }: { mobile: boolean; active: boolean; pointer: MutableRefObject<Pointer>; drag: MutableRefObject<Drag>; onReady?: () => void }) {
  const mats = useMaterials()
  // Physics (WASM) suspends until loaded, so mounting here means the parts are really live.
  useEffect(() => { onReady?.() }, [onReady])
  const { width: w, height: h } = useThree((s) => s.viewport)
  const parts = useMemo(() => makeParts(mobile ? 18 : 40, mobile ? 0.72 : 1.2), [mobile])
  const bodies = useRef<(RapierRigidBody | null)[]>([])
  const register = useMemo(() => (i: number, b: RapierRigidBody | null) => { bodies.current[i] = b }, [])

  // Spawn positions are fixed at mount (based on the size then) so resizes don't respawn.
  const spawns = useMemo(
    () => parts.map((p, i): [number, number, number] => [
      (p.fx - 0.5) * Math.max(1, w - 2 * p.s),
      h / 2 + 2 + (i / parts.length) * 22 + p.fy * 1.5,
      p.z,
    ]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [parts],
  )

  const onGrab = (b: RapierRigidBody, e: ThreeEvent<PointerEvent>) => {
    if (e.pointerType === 'touch') {
      // Touch: a tap flicks the part upward instead of a drag (vertical drags scroll the page).
      b.applyImpulse({ x: (Math.random() - 0.5) * 4 * b.mass(), y: 9 * b.mass(), z: 0 }, true)
      b.applyTorqueImpulse({ x: Math.random() - 0.5, y: Math.random() - 0.5, z: Math.random() - 0.5 }, true)
      return
    }
    drag.current = { body: b }
    b.wakeUp()
  }

  return (
    <>
      <ambientLight intensity={0.35} />
      <directionalLight position={[4, 8, 6]} intensity={1.1} />
      {/* Studio lighting from Lightformers only: no HDR files to fetch. Rendered once. */}
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={3} position={[0, 6, 2]} rotation-x={Math.PI / 2} scale={[14, 4, 1]} />
        <Lightformer form="rect" intensity={2} position={[-7, 1, 3]} rotation-y={Math.PI / 2} scale={[6, 10, 1]} />
        <Lightformer form="rect" intensity={1.5} position={[7, -1, 3]} rotation-y={-Math.PI / 2} scale={[6, 10, 1]} />
        <Lightformer form="ring" intensity={2} position={[0, 0, 9]} scale={5} />
      </Environment>
      <Walls />
      <Interaction pointer={pointer} drag={drag} bodies={bodies} mobile={mobile} active={active} />
      {parts.map((p, i) => (
        <PartBody key={p.id} part={p} spawn={spawns[i]} mats={mats} register={register} onGrab={onGrab} />
      ))}
    </>
  )
}

export default function HeroScene({ active, mobile, onReady }: { active: boolean; mobile: boolean; onReady?: () => void }) {
  const host = useRef<HTMLDivElement>(null)
  const pointer = useRef<Pointer>({ x: 0, y: 0, inside: false, down: false, touch: false })
  const drag = useRef<Drag>(null)

  // Track the pointer ourselves (window listeners) so dragging keeps working when the
  // cursor leaves the canvas, and so the pointer is known in normalised card coordinates.
  useEffect(() => {
    const el = host.current
    if (!el) return
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const p = pointer.current
      p.x = ((e.clientX - r.left) / r.width) * 2 - 1
      p.y = -(((e.clientY - r.top) / r.height) * 2 - 1)
      p.inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
      p.touch = e.pointerType === 'touch'
    }
    const down = (e: PointerEvent) => { move(e); pointer.current.down = true }
    const up = () => { pointer.current.down = false; drag.current = null }
    const leave = () => { pointer.current.inside = false }
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerdown', down, { passive: true })
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    document.documentElement.addEventListener('pointerleave', leave)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      document.documentElement.removeEventListener('pointerleave', leave)
    }
  }, [])

  return (
    <div ref={host} className="absolute inset-0" style={{ touchAction: 'pan-y' }}>
      <Canvas
        dpr={[1, mobile ? 1.5 : 1.75]}
        camera={{ position: [0, 0, 18], fov: 35 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        // Draw only when something changes: Rapier requests frames while any body is awake,
        // Interaction requests them for pointer and scroll input. A settled pile costs nothing.
        // Always 'demand' (never 'never'): a frame requested during a switch from 'never' is dropped,
        // which left the pile frozen. Off screen, the paused physics simply stops requesting frames.
        frameloop="demand"
        aria-hidden
      >
        <Physics gravity={[0, -9.81, 0]} paused={!active} timeStep={1 / 60}>
          <Scene mobile={mobile} active={active} pointer={pointer} drag={drag} onReady={onReady} />
        </Physics>
      </Canvas>
    </div>
  )
}
