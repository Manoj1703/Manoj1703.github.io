import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Float, Lightformer, RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import type { Service } from '../../content'

/**
 * The glossy object in the middle of the Services section: a cube, torus or
 * sphere per package. All three meshes stay mounted and share one material;
 * switching scales the old one out and spins the new one in, while the colour
 * eases to the new package's object colour. Lighting comes from an in-memory
 * Lightformer environment, so no HDR or other asset is downloaded.
 *
 * Lazy-loaded (default export) so three.js never blocks first paint.
 */
type Props = {
  shape: Service['shape']
  color: string
  ring: string // colour of the thin orbit ring (package ink)
  active: boolean // on screen; rendering stops when false
  reduced: boolean // prefers-reduced-motion: no spin, float or pointer follow
}

const SHAPES: Service['shape'][] = ['cube', 'torus', 'sphere']

export default function FlavourObject({ shape, color, ring, active, reduced }: Props) {
  return (
    <Canvas
      className="!pointer-events-none"
      dpr={[1, 1.75]}
      frameloop={active && !reduced ? 'always' : 'demand'}
      camera={{ position: [0, 0, 5.3], fov: 32 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
      aria-hidden
    >
      <Scene shape={shape} color={color} ring={ring} reduced={reduced} />
      <Environment resolution={256} frames={1}>
        {/* Soft studio: a big top softbox, two strip lights and a warm kicker. */}
        <Lightformer form="rect" intensity={4} position={[0, 4, 2]} scale={[8, 3, 1]} />
        <Lightformer form="rect" intensity={2.2} position={[-4, 1, 1]} rotation-y={Math.PI / 2} scale={[6, 0.6, 1]} />
        <Lightformer form="rect" intensity={2.2} position={[4, -1, 1]} rotation-y={-Math.PI / 2} scale={[6, 0.6, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[0, -4, 1]} rotation-x={-Math.PI / 2} scale={[8, 2, 1]} />
        <Lightformer form="ring" intensity={1.4} color="#ffd9c9" position={[2, 2, 4]} scale={1.5} />
      </Environment>
      <ambientLight intensity={0.25} />
    </Canvas>
  )
}

function Scene({ shape, color, ring, reduced }: Omit<Props, 'active'>) {
  const group = useRef<THREE.Group>(null)
  const meshes = useRef<(THREE.Object3D | null)[]>([])
  const orbit = useRef<THREE.Mesh>(null)
  const pointer = useRef({ x: 0, y: 0 })
  const invalidate = useThree((s) => s.invalidate)

  // One shared glossy material: clear-coated, low roughness.
  const material = useMemo(
    () => new THREE.MeshPhysicalMaterial({ color, roughness: 0.18, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.06 }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )
  const ringMat = useMemo(() => new THREE.MeshBasicMaterial({ color: ring, transparent: true, opacity: 0.45 }), [])  // eslint-disable-line react-hooks/exhaustive-deps
  const target = useMemo(() => new THREE.Color(), [])
  const ringTarget = useMemo(() => new THREE.Color(), [])
  useEffect(() => () => { material.dispose(); ringMat.dispose() }, [material, ringMat])

  // Follow the pointer anywhere in the window (the canvas itself ignores events).
  useEffect(() => {
    if (reduced) return
    const move = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [reduced])

  // Reduced motion: jump straight to the final state and render once.
  useEffect(() => {
    if (!reduced) return
    material.color.set(color)
    ringMat.color.set(ring)
    meshes.current.forEach((m, i) => m?.scale.setScalar(SHAPES[i] === shape ? 1 : 0))
    invalidate()
  }, [reduced, shape, color, ring, material, ringMat, invalidate])

  useFrame((_, dt) => {
    if (reduced) return
    const d = Math.min(dt, 1 / 30)
    // Ease ~0.6s to the new colour and shape (exponential approach).
    const k = 1 - Math.exp(-d * 9)
    material.color.lerp(target.set(color), k)
    ringMat.color.lerp(ringTarget.set(ring), k)
    meshes.current.forEach((m, i) => {
      if (!m) return
      const on = SHAPES[i] === shape
      const s = THREE.MathUtils.lerp(m.scale.x, on ? 1 : 0, k)
      m.scale.setScalar(s < 0.001 ? 0 : s)
      m.visible = s > 0.001
      // The incoming shape spins faster while it grows in.
      m.rotation.y += d * (0.35 + (on ? (1 - s) * 6 : 0))
      m.rotation.x += d * 0.12
    })
    if (group.current) {
      group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, pointer.current.x * 0.35, k * 0.5)
      group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, pointer.current.y * 0.25, k * 0.5)
    }
    if (orbit.current) orbit.current.rotation.z += d * 0.25
  })

  const setMesh = (i: number) => (m: THREE.Object3D | null) => {
    meshes.current[i] = m
    if (m && !m.userData.init) { m.userData.init = true; m.scale.setScalar(SHAPES[i] === shape ? 1 : 0) }
  }

  return (
    <group ref={group}>
      <Float speed={reduced ? 0 : 1.6} rotationIntensity={reduced ? 0 : 0.4} floatIntensity={reduced ? 0 : 0.6}>
        <RoundedBox ref={setMesh(0)} args={[1.55, 1.55, 1.55]} radius={0.2} smoothness={6} material={material} rotation={[0.5, 0.6, 0]} />
        <mesh ref={setMesh(1)} material={material} rotation={[0.9, 0.3, 0]}>
          <torusGeometry args={[0.92, 0.38, 64, 180]} />
        </mesh>
        <mesh ref={setMesh(2)} material={material}>
          <sphereGeometry args={[1.08, 96, 96]} />
        </mesh>
      </Float>
      {/* Thin HUD orbit ring around every shape. */}
      <mesh ref={orbit} material={ringMat} rotation={[1.2, 0.2, 0]}>
        <torusGeometry args={[1.85, 0.006, 8, 200]} />
      </mesh>
    </group>
  )
}
