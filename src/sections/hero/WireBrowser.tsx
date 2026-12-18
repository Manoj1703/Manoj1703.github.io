import { useId, type CSSProperties, type ReactNode } from 'react'
import { projects } from '../../content'

/**
 * The browser window that "The Build" assembles (Act 2, Blueprint) and then skins (Act 3, Skin).
 *
 * It is one SVG (viewBox 1200×760) drawn in 1px non-scaling strokes. Every region is a
 * `<g data-piece="…">` so the Blueprint timeline can scatter and re-assemble it, and
 * every wire element has a skinned twin:
 *   - `[data-wire]`  thin grey placeholder (text bar, image box, button outline)
 *   - `[data-skin]`  the finished element (real text, illustration, filled button)
 *   - `data-x`       the element's left edge as a 0–1 fraction, so the Skin timeline can
 *                    sweep left to right
 *   - `[data-solid]` a filled block shown while a piece is still a loose "part"
 *
 * The finished site is the Brew & Co. concept project, so its colours come from that
 * project's tint (content.ts), set as local CSS variables on the SVG root.
 */

export const VB = { w: 1200, h: 760 }

/** Regions (in viewBox units) used by Blueprint for HUD callouts and pieces. */
export const REGIONS = {
  nav: { x: 0, y: 44, w: 1200, h: 68 },
  cta: { x: 48, y: 360, w: 170, h: 52 },
  heroImg: { x: 640, y: 140, w: 512, h: 300 },
  cards: { x: 48, y: 500, w: 1104, h: 190 },
} as const

const cafe = projects.find((p) => p.slug === 'brew-and-co') ?? projects[0]

// Local palette for the mock client site. It is a picture of someone else's website,
// so it keeps its own colours in both themes; everything derives from the project tint.
const cafeVars = {
  '--cafe-tint': cafe.tint,
  '--cafe-paper': `color-mix(in srgb, ${cafe.tint} 8%, #fbf8f3)`,
  '--cafe-ink': `color-mix(in srgb, ${cafe.tint} 18%, #17110b)`,
  '--cafe-soft': `color-mix(in srgb, ${cafe.tint} 32%, #fbf8f3)`,
} as CSSProperties

const NS = { vectorEffect: 'non-scaling-stroke' } as const
const fx = (x: number) => (x / VB.w).toFixed(3)

/** Thin outline used for every wireframe element. */
function W({ children }: { children: ReactNode }) {
  return <g className="fill-none stroke-fg" strokeOpacity={0.55} strokeWidth={1}>{children}</g>
}

/** A grey text placeholder bar. */
function Bar({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return <rect data-wire data-x={fx(x)} x={x} y={y} width={w} height={h} rx={h / 2} {...NS} />
}

/** Empty image box with the classic diagonal cross. */
function ImgBox({ x, y, w, h, r = 8 }: { x: number; y: number; w: number; h: number; r?: number }) {
  return (
    <g data-wire data-x={fx(x)}>
      <rect x={x} y={y} width={w} height={h} rx={r} {...NS} />
      <path d={`M${x} ${y}L${x + w} ${y + h}M${x + w} ${y}L${x} ${y + h}`} strokeOpacity={0.35} {...NS} />
    </g>
  )
}

/** Filled backing shown while a piece is still a loose 3D-style part (Blueprint only). */
function Solid({ x, y, w, h, r = 8, tone }: { x: number; y: number; w: number; h: number; r?: number; tone: 'accent' | 'fg' | 'card' }) {
  const cls = tone === 'accent' ? 'fill-accent' : tone === 'fg' ? 'fill-fg' : 'fill-card stroke-line'
  return <rect data-solid x={x} y={y} width={w} height={h} rx={r} className={cls} opacity={0} />
}

export function WireBrowser({ skin = false, solids = false, grid = false, className = '', title }: {
  /** Render the finished (skinned) twins on top of the wireframe. */
  skin?: boolean
  /** Render filled "part" backings for the Blueprint assembly. */
  solids?: boolean
  /** Render the 12-column grid overlay (hidden until animated). */
  grid?: boolean
  className?: string
  title?: string
}) {
  const uid = useId().replace(/:/g, '')
  const clip = (n: string) => `${uid}-${n}`
  const sk = skin ? { 'data-skin': true } : null

  return (
    <svg
      viewBox={`0 0 ${VB.w} ${VB.h}`}
      className={`block h-auto w-full overflow-visible ${className}`}
      style={cafeVars}
      role="img"
      aria-label={title ?? (skin ? `Concept website for ${cafe.title}, a café: menu, bakery and table booking.` : 'Wireframe of a website in a browser window')}
    >
      <defs>
        <clipPath id={clip('frame')}><rect x="0" y="0" width={VB.w} height={VB.h} rx="14" /></clipPath>
        <clipPath id={clip('hero')}><rect x="640" y="140" width="512" height="300" rx="10" /></clipPath>
        {[0, 1, 2].map((i) => (
          <clipPath key={i} id={clip(`card${i}`)}><rect x={48 + i * 370} y="500" width="364" height="120" rx="8" /></clipPath>
        ))}
        {/* Left-to-right colour wash for the Skin act: the rect width is scrubbed 0 → 1200. */}
        <clipPath id={clip('wash')}><rect data-sweep x="0" y="0" width={skin ? 0 : VB.w} height={VB.h} /></clipPath>
      </defs>

      {/* ---------- Page background (skin wash) ---------- */}
      {skin && (
        <g clipPath={`url(#${clip('frame')})`}>
          <g clipPath={`url(#${clip('wash')})`}>
            <rect x="0" y="0" width={VB.w} height={VB.h} style={{ fill: 'var(--cafe-paper)' }} />
            <rect x="0" y="0" width={VB.w} height="44" style={{ fill: 'color-mix(in srgb, var(--cafe-ink) 8%, var(--cafe-paper))' }} />
          </g>
        </g>
      )}

      {/* ---------- Browser chrome ---------- */}
      <g data-piece="chrome">
        {solids && <Solid x={0} y={0} w={1200} h={44} r={14} tone="card" />}
        <W>
          <rect x="0.5" y="0.5" width={VB.w - 1} height={VB.h - 1} rx="14" {...NS} data-frame />
          <path d="M0 44H1200" {...NS} />
          {[24, 44, 64].map((cx) => <circle key={cx} cx={cx} cy="22" r="5" {...NS} />)}
          <rect data-wire data-x="0.35" x="420" y="12" width="360" height="20" rx="10" {...NS} />
        </W>
        {skin && (
          <g {...sk} data-x="0.35">
            {[['#ff5f57', 24], ['#febc2e', 44], ['#28c840', 64]].map(([c, cx]) => <circle key={cx} cx={cx} cy="22" r="5" fill={c as string} />)}
            <rect x="420" y="12" width="360" height="20" rx="10" style={{ fill: 'var(--cafe-paper)' }} />
            <text x="600" y="26.5" textAnchor="middle" className="font-mono" fontSize="11" style={{ fill: 'var(--cafe-ink)' }}>{cafe.url}</text>
          </g>
        )}
      </g>

      {/* ---------- Navigation ---------- */}
      <g data-piece="nav">
        {solids && <Solid x={24} y={56} w={1152} h={46} r={23} tone="fg" />}
        <W>
          <path d="M0 112H1200" {...NS} />
          <Bar x={48} y={70} w={120} h={16} />
          {[640, 730, 820, 910].map((x) => <Bar key={x} x={x} y={74} w={60} h={8} />)}
          <rect data-wire data-x={fx(1030)} x="1030" y="62" width="122" height="36" rx="18" {...NS} />
        </W>
        {skin && (
          <g style={{ fill: 'var(--cafe-ink)' }}>
            <text {...sk} data-x={fx(48)} x="48" y="87" fontSize="22" fontWeight="700" letterSpacing="-0.5" className="font-body">{cafe.title}</text>
            {['Menu', 'Book', 'Visit', 'Story'].map((t, i) => (
              <text key={t} {...sk} data-x={fx(640 + i * 90)} x={640 + i * 90} y="83" fontSize="15" className="font-body">{t}</text>
            ))}
            <g {...sk} data-x={fx(1030)}>
              <rect x="1030" y="62" width="122" height="36" rx="18" style={{ fill: 'var(--cafe-ink)' }} />
              <text x="1091" y="85" textAnchor="middle" fontSize="14" fontWeight="600" className="font-body" style={{ fill: 'var(--cafe-paper)' }}>Order ahead</text>
            </g>
          </g>
        )}
      </g>

      {/* ---------- Hero copy ---------- */}
      <g data-piece="heroText">
        {solids && <Solid x={40} y={160} w={540} h={180} r={12} tone="accent" />}
        <W>
          <Bar x={48} y={170} w={520} h={44} />
          <Bar x={48} y={230} w={420} h={44} />
          <Bar x={48} y={300} w={440} h={10} />
          <Bar x={48} y={320} w={360} h={10} />
        </W>
        {skin && (
          <g className="font-body" style={{ fill: 'var(--cafe-ink)' }}>
            <text {...sk} data-x={fx(48)} x="46" y="210" fontSize="54" fontWeight="650" letterSpacing="-2">Coffee worth</text>
            <text {...sk} data-x={fx(60)} x="46" y="270" fontSize="54" fontWeight="650" letterSpacing="-2">the walk over.</text>
            <text {...sk} data-x={fx(70)} x="48" y="310" fontSize="15" opacity="0.72">Small-batch roasts and fresh bakes,</text>
            <text {...sk} data-x={fx(80)} x="48" y="330" fontSize="15" opacity="0.72">open from 7am every day.</text>
          </g>
        )}
      </g>

      {/* ---------- Call to action ---------- */}
      <g data-piece="cta">
        {solids && <Solid x={48} y={360} w={300} h={52} r={26} tone="accent" />}
        <W>
          <rect data-wire data-x={fx(48)} x="48" y="360" width="170" height="52" rx="26" {...NS} data-cta />
          <Bar x={240} y={382} w={100} h={8} />
        </W>
        {skin && (
          <g className="font-body">
            <g {...sk} data-x={fx(48)}>
              <rect x="48" y="360" width="170" height="52" rx="26" style={{ fill: 'var(--cafe-tint)' }} />
              <text x="133" y="391" textAnchor="middle" fontSize="16" fontWeight="600" fill="#17110b">Book a table</text>
            </g>
            <text {...sk} data-x={fx(240)} x="240" y="391" fontSize="15" fontWeight="500" style={{ fill: 'var(--cafe-ink)' }}>See the menu →</text>
          </g>
        )}
      </g>

      {/* ---------- Hero image ---------- */}
      <g data-piece="heroImg">
        {solids && <Solid x={640} y={140} w={512} h={300} r={10} tone="fg" />}
        <W><ImgBox x={640} y={140} w={512} h={300} r={10} /></W>
        {skin && (
          <g {...sk} data-img data-x={fx(640)} clipPath={`url(#${clip('hero')})`}>
            <rect x="640" y="140" width="512" height="300" style={{ fill: 'var(--cafe-soft)' }} />
            <circle cx="1040" cy="210" r="46" className="fill-warm" opacity="0.85" />
            <rect x="640" y="380" width="512" height="60" style={{ fill: 'color-mix(in srgb, var(--cafe-tint) 70%, #17110b)' }} />
            {/* Steam */}
            <g fill="none" strokeWidth="7" strokeLinecap="round" style={{ stroke: 'var(--cafe-paper)' }}>
              <path d="M866 270c-14-16 14-26 0-44" />
              <path d="M896 262c-14-16 14-26 0-44" />
              <path d="M926 270c-14-16 14-26 0-44" />
            </g>
            {/* Cup and saucer */}
            <ellipse cx="896" cy="384" rx="104" ry="12" style={{ fill: 'var(--cafe-ink)' }} />
            <path d="M826 288H966V326Q966 378 896 378Q826 378 826 326Z" style={{ fill: 'var(--cafe-ink)' }} />
            <circle cx="974" cy="318" r="19" fill="none" strokeWidth="8" style={{ stroke: 'var(--cafe-ink)' }} />
            <rect x="826" y="288" width="140" height="10" style={{ fill: 'var(--cafe-tint)' }} />
          </g>
        )}
      </g>

      {/* ---------- Three feature cards ---------- */}
      {[0, 1, 2].map((i) => {
        const x = 48 + i * 370
        const copy = [
          ['Espresso bar', 'Single origin, roasted weekly'],
          ['Bakery', 'Baked in-house every morning'],
          ['Book a table', 'Pick a time, confirmed on WhatsApp'],
        ][i]
        return (
          <g key={i} data-piece={`card${i}`}>
            {solids && <Solid x={x} y={500} w={364} h={190} r={10} tone={i === 1 ? 'accent' : i === 0 ? 'fg' : 'card'} />}
            <W>
              <ImgBox x={x} y={500} w={364} h={120} />
              <Bar x={x} y={640} w={180} h={12} />
              <Bar x={x} y={662} w={260} h={8} />
            </W>
            {skin && (
              <>
                <g {...sk} data-img data-x={fx(x)} clipPath={`url(#${clip(`card${i}`)})`}>
                  <CardArt i={i} x={x} />
                </g>
                <text {...sk} data-x={fx(x)} x={x} y="654" fontSize="17" fontWeight="600" className="font-body" style={{ fill: 'var(--cafe-ink)' }}>{copy[0]}</text>
                <text {...sk} data-x={fx(x + 10)} x={x} y="674" fontSize="13" opacity="0.7" className="font-body" style={{ fill: 'var(--cafe-ink)' }}>{copy[1]}</text>
              </>
            )}
          </g>
        )
      })}

      {/* ---------- Footer ---------- */}
      <g data-piece="footer">
        {solids && <Solid x={24} y={716} w={1152} h={30} r={15} tone="card" />}
        <W>
          <path d="M48 712H1152" {...NS} />
          <Bar x={48} y={730} w={140} h={8} />
          <Bar x={1012} y={730} w={140} h={8} />
        </W>
        {skin && (
          <g className="font-body" fontSize="12" style={{ fill: 'var(--cafe-ink)' }} opacity="0.75">
            <text {...sk} data-x={fx(48)} x="48" y="738">© {cafe.title} · {cafe.kind}</text>
            <text {...sk} data-x={fx(1012)} x="1152" y="738" textAnchor="end">Open 7am – 9pm</text>
          </g>
        )}
      </g>

      {/* ---------- 12-column grid overlay (Blueprint "GRID" callout) ---------- */}
      {grid && (
        <g data-grid opacity="0" className="fill-accent" clipPath={`url(#${clip('frame')})`}>
          {Array.from({ length: 12 }, (_, c) => {
            // 1104 content width, 24 gutters → 72 per column.
            const cx = 48 + c * (72 + 24)
            return <rect key={c} x={cx} y="44" width="72" height={VB.h - 44} opacity="0.12" />
          })}
        </g>
      )}
    </svg>
  )
}

/** Generated illustrations for the three cards (no photos). */
function CardArt({ i, x }: { i: number; x: number }) {
  if (i === 0) {
    // Espresso bar: dark ground, two roasted beans.
    return (
      <>
        <rect x={x} y="500" width="364" height="120" style={{ fill: 'var(--cafe-ink)' }} />
        {[[x + 150, 560, -30], [x + 218, 556, 24]].map(([cx, cy, r], k) => (
          <g key={k} transform={`rotate(${r} ${cx} ${cy})`}>
            <ellipse cx={cx} cy={cy} rx="30" ry="40" style={{ fill: 'var(--cafe-tint)' }} />
            <path d={`M${cx} ${cy - 34}C${cx - 12} ${cy - 10} ${cx + 12} ${cy + 10} ${cx} ${cy + 34}`} fill="none" strokeWidth="5" style={{ stroke: 'var(--cafe-ink)' }} />
          </g>
        ))}
      </>
    )
  }
  if (i === 1) {
    // Bakery: warm ground, a scored loaf.
    return (
      <>
        <rect x={x} y="500" width="364" height="120" className="fill-warm" />
        <path d={`M${x + 102} 600Q${x + 102} 528 ${x + 182} 528Q${x + 262} 528 ${x + 262} 600Z`} style={{ fill: 'var(--cafe-paper)' }} />
        {[0, 1, 2].map((k) => (
          <path key={k} d={`M${x + 140 + k * 28} 586L${x + 158 + k * 28} 548`} strokeWidth="5" strokeLinecap="round" style={{ stroke: 'var(--cafe-tint)' }} />
        ))}
        <rect x={x + 82} y="598" width="200" height="8" rx="4" style={{ fill: 'var(--cafe-ink)' }} />
      </>
    )
  }
  // Booking: soft ground, a week of days with one picked.
  return (
    <>
      <rect x={x} y="500" width="364" height="120" style={{ fill: 'var(--cafe-soft)' }} />
      {Array.from({ length: 14 }, (_, k) => {
        const cx = x + 70 + (k % 7) * 34
        const cy = 532 + Math.floor(k / 7) * 34
        const on = k === 10
        return <rect key={k} x={cx} y={cy} width="24" height="24" rx="6" style={{ fill: on ? 'var(--cafe-ink)' : 'var(--cafe-paper)' }} />
      })}
    </>
  )
}
