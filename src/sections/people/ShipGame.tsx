import { useEffect, useRef, useState } from 'react'
import { reducedMotion } from '../../lib/motion'
import { sfx } from '../../lib/sound'
import { useStore } from '../../lib/store'
import { Pill } from '../../ui/Buttons'
import { drawBug, drawBuddy, readPalette, type Palette } from './gameArt'

type Status = 'idle' | 'running' | 'paused' | 'over'

const BEST_KEY = 'mk-ship-best'
const GRAVITY = 2600 // px/s²
const JUMP_V = -720 // px/s
const START_SPEED = 340 // px/s
const MAX_SPEED = 900
const RAMP = 14 // px/s gained per second of running
const R = 17 // buddy radius
const BUG_W = 30
const BUG_H = 16

const readBest = () => { try { return Number(localStorage.getItem(BEST_KEY)) || 0 } catch { return 0 } }
const saveBest = (n: number) => { try { localStorage.setItem(BEST_KEY, String(n)) } catch { /* storage blocked */ } }

type Bug = { x: number; phase: number; passed: boolean }
type Particle = { x: number; y: number; vx: number; vy: number; life: number; kind: 'dust' | 'spark' }

/**
 * Footer easter egg, "Press Space to ship": a knitted buddy runs along a line and jumps
 * over beetles. Space / Arrow Up / tap / click to jump. Space is only captured while the
 * canvas is focused, or while a run is in progress and the game is on screen.
 * The loop pauses whenever the strip is off screen or the tab is hidden.
 */
export function ShipGame() {
  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [score, setScore] = useState(0)
  const [best, setBest] = useState(0)
  const mode = useStore((s) => s.mode)
  const control = useRef<{ act: () => void; palette: () => void } | null>(null)

  useEffect(() => { setBest(readBest()) }, [])

  useEffect(() => {
    const cv = canvas.current, wr = wrap.current
    if (!cv || !wr) return
    const ctx = cv.getContext('2d')
    if (!ctx) return
    const still = reducedMotion()

    // ---- mutable game state (kept out of React for the 60fps loop) ----
    const g = {
      status: 'idle' as Status, w: 0, h: 0, dpr: 1, ground: 0, x: 80,
      y: 0, vy: 0, air: false, squash: 0, run: 0, t: 0, elapsed: 0,
      speed: START_SPEED, nextGap: 400, bugs: [] as Bug[], parts: [] as Particle[],
      offset: 0, score: 0, best: readBest(), shake: 0, visible: false,
    }
    let pal: Palette = readPalette()
    let raf = 0
    let last = 0

    const setStat = (s: Status) => { g.status = s; setStatus(s) }

    const resize = () => {
      const r = wr.getBoundingClientRect()
      g.dpr = Math.min(window.devicePixelRatio || 1, 1.75)
      g.w = r.width; g.h = r.height
      cv.width = Math.round(r.width * g.dpr)
      cv.height = Math.round(r.height * g.dpr)
      g.ground = g.h - 34
      g.x = Math.max(56, Math.min(140, g.w * 0.12))
      if (!g.air) g.y = g.ground - R
      draw()
    }

    const reset = () => {
      g.bugs = []; g.parts = []; g.score = 0; g.elapsed = 0; g.speed = START_SPEED
      g.nextGap = g.w * 0.6; g.y = g.ground - R; g.vy = 0; g.air = false; g.shake = 0
      setScore(0)
    }

    const jump = () => {
      if (g.air) return
      g.vy = JUMP_V; g.air = true
      sfx.jump()
    }

    /** One input: start, jump, resume or restart depending on state. */
    const act = () => {
      if (g.status === 'idle' || g.status === 'over') { reset(); setStat('running'); jump(); play() }
      else if (g.status === 'paused') { setStat('running'); play() }
      else jump()
    }

    const crash = () => {
      setStat('over')
      sfx.hit()
      g.shake = still ? 0 : 0.35
      if (g.score > g.best) { g.best = g.score; saveBest(g.score); setBest(g.score) }
    }

    const spawnParticles = (x: number, y: number, kind: Particle['kind'], n: number) => {
      if (still) return
      for (let i = 0; i < n; i++) {
        g.parts.push({ x, y, vx: (Math.random() - (kind === 'dust' ? 0.8 : 0.5)) * 120, vy: -Math.random() * (kind === 'dust' ? 60 : 160), life: 1, kind })
      }
    }

    const update = (dt: number) => {
      g.t += dt
      if (g.shake > 0) g.shake = Math.max(0, g.shake - dt)
      g.parts = g.parts.filter((p) => (p.life -= dt * 2) > 0)
      for (const p of g.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt }
      if (g.status !== 'running') { g.squash = Math.max(0, g.squash - dt * 4); return }

      g.elapsed += dt
      g.speed = Math.min(MAX_SPEED, START_SPEED + g.elapsed * RAMP)
      const dx = g.speed * dt
      g.offset = (g.offset + dx) % 48
      g.run += dt * (g.speed / 22)

      // Buddy vertical motion.
      if (g.air) {
        g.vy += GRAVITY * dt
        g.y += g.vy * dt
        if (g.y >= g.ground - R) {
          g.y = g.ground - R; g.vy = 0; g.air = false; g.squash = 1
          spawnParticles(g.x - 6, g.ground, 'dust', 4)
        }
      }
      g.squash = Math.max(0, g.squash - dt * 5)

      // Bugs: move, score, collide.
      for (const b of g.bugs) {
        b.x -= dx
        b.phase += dt * 14
        if (!b.passed && b.x + BUG_W / 2 < g.x - R) {
          b.passed = true
          g.score++
          setScore(g.score)
          spawnParticles(g.x, g.y - R, 'spark', 6)
        }
        // Circle (buddy, slightly forgiving) vs rectangle (bug).
        const rx = b.x - BUG_W / 2 + 4, ry = g.ground - BUG_H, rw = BUG_W - 8, rh = BUG_H
        const cx = Math.max(rx, Math.min(g.x, rx + rw)), cy = Math.max(ry, Math.min(g.y, ry + rh))
        if (Math.hypot(g.x - cx, g.y - cy) < R * 0.82) { crash(); break }
      }
      g.bugs = g.bugs.filter((b) => b.x > -40)

      // Spawning: gaps scale with speed so every pattern stays jumpable.
      g.nextGap -= dx
      if (g.nextGap <= 0) {
        g.bugs.push({ x: g.w + 30, phase: Math.random() * 6, passed: false })
        if (g.speed > 480 && Math.random() < 0.25) g.bugs.push({ x: g.w + 30 + BUG_W + 6, phase: Math.random() * 6, passed: false })
        g.nextGap = Math.max(260, g.speed * (0.75 + Math.random() * 0.9))
      }
    }

    function draw() {
      const { w, h, dpr } = g
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx!.clearRect(0, 0, w, h)
      if (g.shake > 0) ctx!.translate((Math.random() - 0.5) * 8 * g.shake, (Math.random() - 0.5) * 6 * g.shake)

      // Ground line with moving ticks.
      ctx!.strokeStyle = pal.fg
      ctx!.globalAlpha = 0.5
      ctx!.lineWidth = 1
      ctx!.beginPath(); ctx!.moveTo(0, g.ground + 0.5); ctx!.lineTo(w, g.ground + 0.5); ctx!.stroke()
      ctx!.globalAlpha = 0.35
      ctx!.beginPath()
      for (let x = -g.offset; x < w; x += 48) { ctx!.moveTo(x, g.ground + 4); ctx!.lineTo(x, g.ground + 10) }
      // distant dashes for a little parallax
      for (let x = -(g.offset * 0.35) % 96; x < w; x += 96) { ctx!.moveTo(x, g.ground + 20); ctx!.lineTo(x + 18, g.ground + 20) }
      ctx!.stroke()
      ctx!.globalAlpha = 1

      for (const b of g.bugs) drawBug(ctx!, b.x, g.ground, b.phase, pal)

      // Idle bob (not in reduced motion).
      const bob = g.status === 'idle' && !still ? Math.sin(g.t * 3) * 1.5 : 0
      drawBuddy(ctx!, {
        x: g.x, y: g.y + bob, r: R, t: g.t, run: g.run, air: g.air, squash: g.squash,
        flutter: !still && g.status === 'running', hurt: g.status === 'over',
      }, pal, g.ground)

      for (const p of g.parts) {
        ctx!.globalAlpha = Math.max(0, p.life)
        if (p.kind === 'dust') { ctx!.fillStyle = pal.muted; ctx!.beginPath(); ctx!.arc(p.x, p.y, 2, 0, Math.PI * 2); ctx!.fill() }
        else {
          ctx!.strokeStyle = pal.signal; ctx!.lineWidth = 1.5; ctx!.beginPath()
          ctx!.moveTo(p.x - 3, p.y); ctx!.lineTo(p.x + 3, p.y); ctx!.moveTo(p.x, p.y - 3); ctx!.lineTo(p.x, p.y + 3); ctx!.stroke()
        }
      }
      ctx!.globalAlpha = 1
    }

    const loop = (now: number) => {
      raf = 0
      const dt = Math.min(0.05, (now - (last || now)) / 1000)
      last = now
      update(dt)
      draw()
      // Keep looping while visible; in reduced motion, idle/over screens are static.
      const animating = g.status === 'running' || (!still && (g.status === 'idle' || g.shake > 0 || g.parts.length > 0 || g.squash > 0))
      if (g.visible && animating && document.visibilityState === 'visible') raf = requestAnimationFrame(loop)
    }
    function play() { if (!raf && g.visible) { last = 0; raf = requestAnimationFrame(loop) } }
    const stop = () => { cancelAnimationFrame(raf); raf = 0 }

    const pauseIfRunning = () => { if (g.status === 'running') setStat('paused'); stop(); draw() }

    const io = new IntersectionObserver(([e]) => {
      g.visible = e.isIntersecting
      if (g.visible) play(); else pauseIfRunning()
    })
    io.observe(wr)
    const onVis = () => { if (document.visibilityState !== 'visible') pauseIfRunning(); else play() }
    document.addEventListener('visibilitychange', onVis)
    const ro = new ResizeObserver(resize)
    ro.observe(wr)
    resize()

    // Keyboard: only take Space / Arrow Up when the canvas has focus, or a run is live on screen.
    const onKey = (e: KeyboardEvent) => {
      if (!(e.code === 'Space' || e.key === ' ' || e.key === 'ArrowUp')) return
      const focused = document.activeElement === cv
      if (!focused) {
        const t = e.target as HTMLElement | null
        if (t && t !== document.body && t.closest('input, textarea, select, button, a, [contenteditable="true"]')) return
        if (!(g.status === 'running' && g.visible)) return
      }
      e.preventDefault()
      if (e.repeat) return
      act()
    }
    window.addEventListener('keydown', onKey)

    control.current = { act, palette: () => { pal = readPalette(); draw() } }

    return () => {
      stop(); io.disconnect(); ro.disconnect()
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('keydown', onKey)
      control.current = null
    }
  }, [])

  // Re-read colours when the theme switches (and again after its 0.6s transition).
  useEffect(() => {
    control.current?.palette()
    const id = setTimeout(() => control.current?.palette(), 650)
    return () => clearTimeout(id)
  }, [mode])

  return (
    <div ref={wrap} className="relative h-[180px] w-full select-none border-y border-line" style={{ touchAction: 'manipulation' }}>
      <canvas
        ref={canvas}
        tabIndex={0}
        role="img"
        aria-label={`Mini-game: Press Space to ship. Space, Arrow Up, tap or click makes the buddy jump over bugs. ${status === 'over' ? `Shipped ${score} features.` : ''} Best score ${best}.`}
        className="absolute inset-0 h-full w-full cursor-pointer focus-visible:outline-offset-[-4px]"
        data-cursor="PLAY"
        onPointerDown={(e) => { if (e.button === 0) { e.currentTarget.focus({ preventScroll: true }); control.current?.act() } }}
      />

      {/* HUD: live score and best, real text. */}
      <div className="hud pointer-events-none absolute right-[5vw] top-4 flex gap-6 text-muted" aria-hidden={status !== 'running'}>
        <span>Shipped <span className="text-fg">{String(score).padStart(2, '0')}</span></span>
        <span>Best <span className="text-fg">{String(best).padStart(2, '0')}</span></span>
      </div>
      <p className="hud pointer-events-none absolute left-[5vw] top-4 text-muted">14 / Easter egg</p>

      {(status === 'idle' || status === 'paused') && (
        <p className="hud pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-fg">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-[color:color-mix(in_srgb,var(--bg)_80%,transparent)] px-4 py-2 backdrop-blur">
            {status === 'paused' && <span className="text-warm">Paused ·</span>}
            Press <kbd className="rounded border border-[color:color-mix(in_srgb,var(--fg)_40%,transparent)] px-1.5 py-0.5 text-[10px]">Space</kbd>
            {status === 'paused' ? 'to keep shipping' : 'to ship'}
            <span className="text-muted">/ or tap</span>
          </span>
        </p>
      )}

      {status === 'over' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[color:color-mix(in_srgb,var(--bg)_60%,transparent)] backdrop-blur-[2px]" onPointerDown={(e) => e.stopPropagation()}>
          <p className="display text-center text-[clamp(28px,4vw,56px)]">Shipped {score} feature{score === 1 ? '' : 's'}</p>
          <div className="flex items-center gap-4">
            <span className="hud text-muted">{score > 0 && score >= best ? 'New best!' : `Best ${best}`}</span>
            <Pill onClick={() => { control.current?.act(); canvas.current?.focus({ preventScroll: true }) }}>Ship again</Pill>
          </div>
        </div>
      )}

      <p className="sr-only" aria-live="polite">{status === 'over' ? `Game over. Shipped ${score} features. Best ${best}.` : ''}</p>
    </div>
  )
}
