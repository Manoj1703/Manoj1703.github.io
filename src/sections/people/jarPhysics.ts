/**
 * A very small 2D physics solver for the About "tool jar".
 *
 * Each chip is a capsule (a pill shape) made of two Verlet particles joined by a
 * fixed-length stick, with radius = half the chip height. That gives rotation for free:
 * the chip's angle is just the angle between its two particles.
 * Walls are line segments (the jar's sides, the shelf) plus the stage bounds.
 * Collisions are resolved by moving positions apart (position-based dynamics),
 * which is stable enough for a dozen-and-a-half bodies and needs no rigid-body maths.
 */

export type Vec = { x: number; y: number }
export type Seg = { a: Vec; b: Vec }

export type Chip = {
  a: Vec // particle at the left end of the pill's axis
  b: Vec // particle at the right end
  pa: Vec // previous positions (Verlet velocity = pos - prev)
  pb: Vec
  len: number // axis length = width - height
  r: number // radius = height / 2
  w: number
  h: number
  /** While set, the chip is tweened along a path instead of simulated (used to refill the jar). */
  fly: null | { t: number; dur: number; delay: number; from: [Vec, Vec]; to: [Vec, Vec] }
}

export type World = { w: number; h: number; walls: Seg[]; chips: Chip[]; gravity: number }

const WALL = 2 // half thickness of a wall line, px
const ITER = 6 // constraint iterations per step
const DAMP = 0.992

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

/** Closest points between segments p1q1 and p2q2 (Ericson, Real-Time Collision Detection 5.1.9). */
function closestSegSeg(p1: Vec, q1: Vec, p2: Vec, q2: Vec) {
  const d1x = q1.x - p1.x, d1y = q1.y - p1.y
  const d2x = q2.x - p2.x, d2y = q2.y - p2.y
  const rx = p1.x - p2.x, ry = p1.y - p2.y
  const a = d1x * d1x + d1y * d1y
  const e = d2x * d2x + d2y * d2y
  const f = d2x * rx + d2y * ry
  let s = 0, t = 0
  if (a > 1e-9 || e > 1e-9) {
    if (a <= 1e-9) {
      t = clamp01(f / e)
    } else {
      const c = d1x * rx + d1y * ry
      if (e <= 1e-9) {
        s = clamp01(-c / a)
      } else {
        const b = d1x * d2x + d1y * d2y
        const denom = a * e - b * b
        s = denom !== 0 ? clamp01((b * f - c * e) / denom) : 0
        t = (b * s + f) / e
        if (t < 0) { t = 0; s = clamp01(-c / a) } else if (t > 1) { t = 1; s = clamp01((b - c) / a) }
      }
    }
  }
  return {
    s, t,
    c1: { x: p1.x + d1x * s, y: p1.y + d1y * s },
    c2: { x: p2.x + d2x * t, y: p2.y + d2y * t },
  }
}

/** Move a capsule so that the point at axis parameter s moves by (dx, dy). */
function pushAt(c: Chip, s: number, dx: number, dy: number) {
  const k = 1 / ((1 - s) * (1 - s) + s * s)
  c.a.x += dx * (1 - s) * k; c.a.y += dy * (1 - s) * k
  c.b.x += dx * s * k; c.b.y += dy * s * k
}

export function makeChip(cx: number, cy: number, w: number, h: number, angle = 0): Chip {
  const r = h / 2
  const len = Math.max(0, w - h)
  const ux = Math.cos(angle) * len / 2, uy = Math.sin(angle) * len / 2
  const a = { x: cx - ux, y: cy - uy }, b = { x: cx + ux, y: cy + uy }
  return { a, b, pa: { ...a }, pb: { ...b }, len, r, w, h, fly: null }
}

export const chipCenter = (c: Chip) => ({ x: (c.a.x + c.b.x) / 2, y: (c.a.y + c.b.y) / 2 })
export const chipAngle = (c: Chip) => Math.atan2(c.b.y - c.a.y, c.b.x - c.a.x)

/** Start a tweened flight to a horizontal resting pose centred on (x, y). */
export function flyTo(c: Chip, x: number, y: number, delay: number, dur = 0.7) {
  const to: [Vec, Vec] = [{ x: x - c.len / 2, y }, { x: x + c.len / 2, y }]
  c.fly = { t: 0, dur, delay, from: [{ ...c.a }, { ...c.b }], to }
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)

/** Advance the world by dt seconds (call with a fixed dt for stable results). */
export function step(world: World, dt: number) {
  const g = world.gravity * dt * dt
  const { chips, walls, w, h } = world

  // 1. Integrate (or tween flying chips).
  for (const c of chips) {
    if (c.fly) {
      const f = c.fly
      f.t += dt
      const k = easeOut(clamp01((f.t - f.delay) / f.dur))
      c.a.x = f.from[0].x + (f.to[0].x - f.from[0].x) * k
      c.a.y = f.from[0].y + (f.to[0].y - f.from[0].y) * k - Math.sin(k * Math.PI) * 60
      c.b.x = f.from[1].x + (f.to[1].x - f.from[1].x) * k
      c.b.y = f.from[1].y + (f.to[1].y - f.from[1].y) * k - Math.sin(k * Math.PI) * 60
      c.pa = { ...c.a }; c.pb = { ...c.b }
      if (k >= 1) c.fly = null
      continue
    }
    for (const [p, q] of [[c.a, c.pa], [c.b, c.pb]] as const) {
      const vx = (p.x - q.x) * DAMP, vy = (p.y - q.y) * DAMP
      q.x = p.x; q.y = p.y
      p.x += vx; p.y += vy + g
    }
  }

  // 2. Satisfy constraints a few times.
  for (let it = 0; it < ITER; it++) {
    for (const c of chips) {
      if (c.fly) continue
      // Stick: keep the pill's length.
      const dx = c.b.x - c.a.x, dy = c.b.y - c.a.y
      const d = Math.hypot(dx, dy) || 1e-6
      const diff = (d - c.len) / d / 2
      c.a.x += dx * diff; c.a.y += dy * diff
      c.b.x -= dx * diff; c.b.y -= dy * diff

      // Stage bounds, with a little floor friction.
      for (const [p, q] of [[c.a, c.pa], [c.b, c.pb]] as const) {
        if (p.y > h - c.r) { p.y = h - c.r; q.x += (p.x - q.x) * 0.08 }
        if (p.x < c.r) p.x = c.r
        else if (p.x > w - c.r) p.x = w - c.r
      }

      // Walls (jar sides, shelf): capsule axis vs wall segment.
      for (const wl of walls) {
        const { s, c1, c2 } = closestSegSeg(c.a, c.b, wl.a, wl.b)
        let nx = c1.x - c2.x, ny = c1.y - c2.y
        let dist = Math.hypot(nx, ny)
        const min = c.r + WALL
        if (dist >= min) continue
        if (dist < 1e-6) {
          // Axis crosses the wall: push towards the side the chip's centre is on.
          const wx = wl.b.x - wl.a.x, wy = wl.b.y - wl.a.y
          const cc = chipCenter(c)
          const side = Math.sign((cc.x - wl.a.x) * -wy + (cc.y - wl.a.y) * wx) || 1
          const wlen = Math.hypot(wx, wy) || 1
          nx = (-wy / wlen) * side; ny = (wx / wlen) * side; dist = 0
        } else { nx /= dist; ny /= dist }
        pushAt(c, s, nx * (min - dist), ny * (min - dist))
      }
    }

    // Chip vs chip.
    for (let i = 0; i < chips.length; i++) {
      const c1 = chips[i]
      if (c1.fly) continue
      for (let j = i + 1; j < chips.length; j++) {
        const c2 = chips[j]
        if (c2.fly) continue
        const min = c1.r + c2.r
        // Cheap reject on centre distance.
        const m1 = chipCenter(c1), m2 = chipCenter(c2)
        const reach = min + (c1.len + c2.len) / 2
        if (Math.abs(m1.x - m2.x) > reach || Math.abs(m1.y - m2.y) > reach) continue
        const { s, t, c1: p1, c2: p2 } = closestSegSeg(c1.a, c1.b, c2.a, c2.b)
        let nx = p1.x - p2.x, ny = p1.y - p2.y
        const dist = Math.hypot(nx, ny)
        if (dist >= min) continue
        if (dist < 1e-6) { nx = 0; ny = -1 } else { nx /= dist; ny /= dist }
        const push = (min - dist) / 2
        pushAt(c1, s, nx * push, ny * push)
        pushAt(c2, t, -nx * push, -ny * push)
      }
    }
  }
}
