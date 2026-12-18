/**
 * Canvas drawing for the footer mini-game: a round knitted buddy with a scarf, and beetles.
 * Pure functions of (ctx, position, time, palette) so the game loop stays readable.
 */

export type Palette = {
  fg: string; bg: string; line: string; muted: string; accent: string; warm: string; signal: string
  body: string; bodyLight: string // buddy yarn colours, derived from --warm
}

/** Read the theme tokens from CSS variables and derive the buddy's yarn red from --warm. */
export function readPalette(): Palette {
  const cs = getComputedStyle(document.documentElement)
  const v = (n: string, f: string) => cs.getPropertyValue(n).trim() || f
  const warm = v('--warm', '#ff5a36')
  const [r, g, b] = hexToRgb(warm)
  return {
    fg: v('--fg', '#f2f0eb'), bg: v('--bg', '#0b0d12'), line: v('--line', '#2a3140'), muted: v('--muted', '#9aa0ab'),
    accent: v('--accent', '#3d5afe'), warm, signal: v('--signal', '#c6ff3d'),
    body: `rgb(${Math.round(r * 0.8)}, ${Math.round(g * 0.28)}, ${Math.round(b * 0.6)})`,
    bodyLight: `rgba(255, ${Math.round(g * 1.6)}, ${Math.round(b * 1.4)}, 0.35)`,
  }
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h.slice(0, 6)
  const n = parseInt(full, 16)
  if (Number.isNaN(n)) return [255, 90, 54]
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export type BuddyPose = {
  x: number // centre x
  y: number // centre y
  r: number // radius
  t: number // time, seconds
  run: number // running phase (radians), drives the feet
  air: boolean // in the air
  squash: number // 0..1 landing squash
  flutter: boolean // animate the scarf tail
  hurt: boolean
}

/** The buddy: a round knitted ball with stitch texture, little feet, dot eyes and a scarf. */
export function drawBuddy(ctx: CanvasRenderingContext2D, p: BuddyPose, pal: Palette, groundY: number) {
  const { x, y, r, t } = p

  // Ground shadow shrinks as the buddy rises.
  const lift = Math.max(0, groundY - (y + r))
  const sh = Math.max(0.35, 1 - lift / 120)
  ctx.fillStyle = pal.line
  ctx.globalAlpha = 0.9
  ctx.beginPath()
  ctx.ellipse(x, groundY + 1, r * 0.9 * sh, 3 * sh, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1

  // Feet: two stubby ovals that alternate while running, tucked while airborne.
  ctx.fillStyle = pal.body
  for (const side of [-1, 1]) {
    const swing = p.air ? 0 : Math.sin(p.run + (side > 0 ? 0 : Math.PI)) * 4
    const fy = y + r - 1 + (p.air ? -3 : Math.max(0, -Math.cos(p.run + (side > 0 ? 0 : Math.PI))) * -2)
    ctx.beginPath()
    ctx.ellipse(x + side * r * 0.42 + swing, fy + 2, 5, 3.4, 0, 0, Math.PI * 2)
    ctx.fill()
  }

  // Squash and stretch around the bottom of the body.
  const sx = p.air ? 0.94 : 1 + p.squash * 0.12
  const sy = p.air ? 1.07 : 1 - p.squash * 0.12
  ctx.save()
  ctx.translate(x, y + r)
  ctx.scale(sx, sy)
  ctx.translate(-x, -(y + r))

  // Body.
  ctx.fillStyle = p.hurt ? pal.muted : pal.body
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()

  // Knit texture: rows of little "v" stitches, clipped to the body.
  ctx.save()
  ctx.beginPath()
  ctx.arc(x, y, r - 0.5, 0, Math.PI * 2)
  ctx.clip()
  ctx.strokeStyle = pal.bodyLight
  ctx.lineWidth = 1
  ctx.lineCap = 'round'
  for (let row = 0, yy = y - r + 3; yy < y + r; yy += 5, row++) {
    for (let xx = x - r + (row % 2 ? 2.5 : 0); xx < x + r; xx += 5) {
      ctx.beginPath()
      ctx.moveTo(xx - 1.8, yy - 1.4)
      ctx.lineTo(xx, yy + 1.4)
      ctx.lineTo(xx + 1.8, yy - 1.4)
      ctx.stroke()
    }
  }
  // soft top highlight
  ctx.fillStyle = 'rgba(255,255,255,0.12)'
  ctx.beginPath()
  ctx.ellipse(x - r * 0.35, y - r * 0.45, r * 0.4, r * 0.25, -0.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // Bobble on top.
  ctx.fillStyle = pal.body
  ctx.beginPath()
  ctx.arc(x - 1, y - r - 2.5, 4, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = pal.bodyLight
  ctx.beginPath()
  ctx.arc(x - 1, y - r - 2.5, 2, 0, Math.PI * 2)
  ctx.stroke()

  // Face (looking right, the way it runs): dot eyes that blink, blush.
  const blink = !p.hurt && (t % 3.4) < 0.12
  ctx.fillStyle = '#1a1214'
  for (const ex of [x + r * 0.22, x + r * 0.62]) {
    ctx.beginPath()
    if (p.hurt) {
      ctx.strokeStyle = '#1a1214'
      ctx.lineWidth = 1.4
      ctx.moveTo(ex - 2, y - r * 0.28 - 2); ctx.lineTo(ex + 2, y - r * 0.28 + 2)
      ctx.moveTo(ex + 2, y - r * 0.28 - 2); ctx.lineTo(ex - 2, y - r * 0.28 + 2)
      ctx.stroke()
    } else {
      ctx.ellipse(ex, y - r * 0.28, 2, blink ? 0.4 : 2.4, 0, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  if (!blink && !p.hurt) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)'
    for (const ex of [x + r * 0.22, x + r * 0.62]) { ctx.beginPath(); ctx.arc(ex + 0.7, y - r * 0.28 - 0.9, 0.7, 0, Math.PI * 2); ctx.fill() }
  }
  ctx.fillStyle = 'rgba(255,180,190,0.55)'
  ctx.beginPath(); ctx.ellipse(x + r * 0.05, y - r * 0.02, 2.6, 1.6, 0, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.ellipse(x + r * 0.82, y - r * 0.02, 2.2, 1.5, 0, 0, Math.PI * 2); ctx.fill()

  // Scarf: a band round the middle and a tail streaming behind.
  const sy0 = y + r * 0.3
  ctx.strokeStyle = pal.warm
  ctx.lineCap = 'round'
  ctx.lineWidth = 5.5
  ctx.beginPath()
  ctx.ellipse(x, sy0, r * 0.97, 3.2, 0, 0.05 * Math.PI, 0.95 * Math.PI)
  ctx.stroke()
  // knit ridges on the band
  ctx.strokeStyle = 'rgba(0,0,0,0.22)'
  ctx.lineWidth = 1
  for (const k of [-0.6, -0.2, 0.2, 0.6]) {
    const bx = x + k * r
    ctx.beginPath(); ctx.moveTo(bx - 1.5, sy0 + 1); ctx.lineTo(bx + 1.5, sy0 + 5); ctx.stroke()
  }
  // tail
  const wave = p.flutter ? t * 16 : 0
  const speedLift = p.air ? -4 : 0
  ctx.strokeStyle = pal.warm
  ctx.lineWidth = 5
  ctx.beginPath()
  const tx0 = x - r * 0.85, ty0 = sy0 + 2
  ctx.moveTo(tx0, ty0)
  ctx.bezierCurveTo(
    tx0 - 8, ty0 + Math.sin(wave) * 3 + speedLift,
    tx0 - 14, ty0 - 2 + Math.sin(wave + 1.4) * 4 + speedLift,
    tx0 - 20, ty0 + 1 + Math.sin(wave + 2.6) * 5 + speedLift * 1.5,
  )
  ctx.stroke()
  // fringe
  const fx = tx0 - 20, fy = ty0 + 1 + Math.sin(wave + 2.6) * 5 + speedLift * 1.5
  ctx.lineWidth = 1.2
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath(); ctx.moveTo(fx, fy + i * 1.6); ctx.lineTo(fx - 4, fy + i * 2.4 + Math.sin(wave + i) * 1.2); ctx.stroke()
  }

  ctx.restore()
}

/** A little beetle walking left along the ground (head on the left). */
export function drawBug(ctx: CanvasRenderingContext2D, x: number, groundY: number, phase: number, pal: Palette) {
  const by = groundY - 9
  // legs (three visible, scuttling)
  ctx.strokeStyle = pal.muted
  ctx.lineWidth = 1.4
  ctx.lineCap = 'round'
  for (let k = -1; k <= 1; k++) {
    const lx = x + k * 7
    const swing = Math.sin(phase * 2 + k * 2.1) * 3
    ctx.beginPath()
    ctx.moveTo(lx, by + 4)
    ctx.lineTo(lx - 2 + swing * 0.5, by + 7)
    ctx.lineTo(lx - 3 + swing, groundY)
    ctx.stroke()
  }
  // antennae
  ctx.beginPath()
  ctx.moveTo(x - 15, by - 1)
  ctx.quadraticCurveTo(x - 20, by - 9, x - 24, by - 8 + Math.sin(phase * 1.5) * 1.5)
  ctx.moveTo(x - 14, by - 2)
  ctx.quadraticCurveTo(x - 16, by - 11, x - 19, by - 12 + Math.cos(phase * 1.5) * 1.5)
  ctx.stroke()
  // head
  ctx.fillStyle = pal.fg
  ctx.beginPath()
  ctx.arc(x - 13, by + 1, 4.6, 0, Math.PI * 2)
  ctx.fill()
  // shell
  ctx.fillStyle = pal.accent
  ctx.beginPath()
  ctx.ellipse(x, by, 13, 8.5, 0, Math.PI, 0)
  ctx.lineTo(x + 13, by + 4)
  ctx.lineTo(x - 13, by + 4)
  ctx.closePath()
  ctx.fill()
  // shell seam and spots
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(x - 9, by - 4)
  ctx.quadraticCurveTo(x, by - 9, x + 11, by - 2)
  ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,0.35)'
  ctx.beginPath(); ctx.arc(x - 2, by - 1, 1.8, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.arc(x + 5, by - 4, 1.4, 0, Math.PI * 2); ctx.fill()
  // eye
  ctx.fillStyle = pal.bg
  ctx.beginPath(); ctx.arc(x - 15, by, 1.1, 0, Math.PI * 2); ctx.fill()
}
