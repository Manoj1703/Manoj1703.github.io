/**
 * The "raw parts" of Act 1: a deterministic list of website pieces shared by the 3D scene
 * and its SVG fallback, so both show the same pile.
 */

export type PartKind = 'button' | 'toggle' | 'window' | 'card' | 'phone' | 'cursor'
export type Tone = 'accent' | 'dark' | 'light'

export type Part = {
  id: number
  kind: PartKind
  tone: Tone
  /** Uniform scale. */
  s: number
  /** Spawn offsets as 0–1 fractions, mapped to the card's world size by the scene. */
  fx: number
  fy: number
  z: number
  rot: [number, number, number]
}

// Small seeded PRNG so the pile is identical on every visit (and in the fallback).
function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
}

// Mix of kinds for the full pile (40). Order is interleaved so any prefix is a good mix.
const KINDS: PartKind[] = ['button', 'cursor', 'window', 'toggle', 'card', 'phone', 'cursor', 'button', 'toggle', 'card']
const TONES: Tone[] = ['accent', 'light', 'dark', 'accent', 'light', 'accent', 'dark', 'light']

/** `scale` shrinks every part (phones use smaller parts in a narrower box). */
export function makeParts(count: number, scale = 1): Part[] {
  const r = rng(1703)
  return Array.from({ length: count }, (_, id) => {
    const kind = KINDS[id % KINDS.length]
    // Windows and phones read best in light / dark; cursors mostly light.
    let tone = TONES[(id * 3 + 1) % TONES.length]
    if (kind === 'window') tone = id % 20 === 2 ? 'dark' : 'light'
    if (kind === 'phone') tone = 'dark'
    return {
      id,
      kind,
      tone,
      s: (1.15 + r() * 0.45) * scale,
      fx: r(),
      fy: r(),
      z: (r() - 0.5) * 0.8,
      // Mostly facing the camera, any spin in the screen plane.
      rot: [(r() - 0.5) * 1.0, (r() - 0.5) * 1.0, r() * Math.PI * 2],
    }
  })
}

/** Approximate half-extents of each kind at scale 1 (used for colliders). */
export const HALF: Record<Exclude<PartKind, 'cursor'>, [number, number, number]> = {
  button: [0.95, 0.31, 0.17],
  toggle: [0.6, 0.3, 0.2],
  window: [1.2, 0.8, 0.1],
  card: [0.65, 0.8, 0.08],
  phone: [0.43, 0.85, 0.09],
}
