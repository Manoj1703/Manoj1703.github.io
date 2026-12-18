import { memo, useId, type ReactNode, type SVGProps } from 'react'
import type { Project } from '../../content'

/**
 * Generated website mock-ups for the concept projects (there are no real screenshots yet).
 *
 * Every mock is a single SVG on a 1200×750 (16:10) canvas, so it scales crisply into any
 * browser frame. `variant="new"` draws the modern rebuild; `variant="old"` draws the
 * "before" state, which is honest to each brief:
 *   - Brew & Co.   (Upgrade)  → a dated 2010s café template
 *   - Studio Mira  (Launch)   → no site: bookings happen in social DMs
 *   - Northline    (Launch)   → no site: a parked domain page
 * Unknown slugs fall back to a generic tinted layout, so real projects render before
 * bespoke art exists.
 *
 * Colours inside the mock depict the client's own site (fixed, derived from project.tint),
 * so they intentionally do not follow the portfolio's Blueprint/Paper theme.
 */

export type MockVariant = 'old' | 'new'

const W = 1200
const H = 750
const DISPLAY = "'Clash Display','Archivo Variable',system-ui,sans-serif"
const SANS = "'General Sans','Inter Variable',system-ui,sans-serif"
const SERIF = "'Times New Roman',Times,Georgia,serif"
const ARIAL = 'Arial,Helvetica,sans-serif'
const COURIER = "'Courier New',Courier,monospace"
const COMIC = "'Comic Sans MS','Chalkboard SE','Comic Neue',cursive"

/** What the "before" side shows for each project, plus the URL it would sit at. */
export function beforeMeta(p: Project): { label: string; url: string } {
  switch (p.slug) {
    case 'brew-and-co': return { label: 'Before · 2014 template', url: `http://www.${p.url}/index.html` }
    case 'studio-mira': return { label: 'Before · Booking by DM', url: `messages / @${p.url}` }
    case 'northline-tiles': return { label: 'Before · No website', url: `http://${p.url}/parked` }
    default: return { label: 'Before', url: `http://www.${p.url}` }
  }
}

/** Mix two #rrggbb colours (t = 0 → a, 1 → b). */
function mix(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16)
  const ch = (s: number) => {
    const x = (pa >> s) & 255, y = (pb >> s) & 255
    return Math.round(x + (y - x) * t)
  }
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`
}

type TProps = Omit<SVGProps<SVGTextElement>, 'fontSize' | 'fontFamily'> & { s: number; f?: string; w?: number | string; fit?: number; children: ReactNode }
/** SVG text shorthand. `fit` pins the rendered width so layouts hold with any fallback font. */
function T({ s, f = SANS, w, fit, children, ...rest }: TProps) {
  return (
    <text fontSize={s} fontFamily={f} fontWeight={w} {...(fit ? { textLength: fit, lengthAdjust: 'spacingAndGlyphs' } : {})} {...rest}>
      {children}
    </text>
  )
}

/** Rounded pill button. */
function Btn({ x, y, w, h = 48, label, fill, ink, stroke, s = 13 }: { x: number; y: number; w: number; h?: number; label: string; fill: string; ink: string; stroke?: string; s?: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={fill} stroke={stroke} strokeWidth={stroke ? 1.5 : 0} />
      <T x={x + w / 2} y={y + h / 2 + s * 0.36} s={s} w={600} fill={ink} textAnchor="middle" letterSpacing={1}>{label}</T>
    </g>
  )
}

type SceneProps = { p: Project; id: (n: string) => string }

/* ------------------------------------------------------------------ */
/* Brew & Co. — café                                                    */
/* ------------------------------------------------------------------ */

function BrewNew({ p, id }: SceneProps) {
  const t = p.tint
  const bg = '#17100C', cream = '#F3E7D3', card = '#211710'
  const menu = [['Flat white', '₹180'], ['Avocado toast', '₹320'], ['Cold brew', '₹220']]
  return (
    <>
      <defs>
        <radialGradient id={id('hero')} cx="35%" cy="25%" r="90%">
          <stop offset="0" stopColor={mix(t, '#FFE7C2', 0.35)} />
          <stop offset="0.45" stopColor={t} />
          <stop offset="1" stopColor="#2A190F" />
        </radialGradient>
        <linearGradient id={id('cup')} x1="0" x2="1">
          <stop offset="0" stopColor={cream} />
          <stop offset="1" stopColor="#D9C6A8" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={bg} />
      {/* Nav */}
      <T x={48} y={46} s={22} f={DISPLAY} w={700} fill={cream} letterSpacing={1}>BREW &amp; CO.</T>
      {['MENU', 'VISIT', 'STORY'].map((l, i) => <T key={l} x={600 + i * 110} y={44} s={13} fill={cream} opacity={0.65} letterSpacing={2}>{l}</T>)}
      <Btn x={1010} y={20} w={142} h={38} s={12} label="BOOK A TABLE" fill={t} ink={bg} />
      <line x1={48} x2={1152} y1={78} y2={78} stroke={cream} strokeOpacity={0.12} />
      {/* Hero copy */}
      <T x={48} y={128} s={13} fill={t} letterSpacing={3}>SPECIALTY COFFEE · ALL-DAY BRUNCH</T>
      <T x={44} y={226} s={86} f={DISPLAY} w={700} fill={cream} fit={620}>SLOW COFFEE,</T>
      <T x={44} y={312} s={86} f={DISPLAY} w={700} fill={cream} fit={290}>FAST</T>
      <T x={44} y={398} s={86} f={DISPLAY} w={700} fill={t} fit={560}>MORNINGS.</T>
      <T x={48} y={452} s={18} fill={cream} opacity={0.7}>Real menu, real-time tables. Book in three taps</T>
      <T x={48} y={478} s={18} fill={cream} opacity={0.7}>and we will have your seat ready.</T>
      <Btn x={48} y={510} w={180} h={52} label="BOOK A TABLE" fill={t} ink={bg} />
      <Btn x={242} y={510} w={150} h={52} label="SEE MENU" fill="none" stroke={cream} ink={cream} />
      {/* Hero image: cup on a warm gradient */}
      <rect x={720} y={104} width={432} height={458} rx={22} fill={`url(#${id('hero')})`} />
      <circle cx={1060} cy={190} r={120} fill="#FFF3DA" opacity={0.12} />
      <ellipse cx={936} cy={470} rx={156} ry={26} fill="#120B07" opacity={0.35} />
      <ellipse cx={936} cy={458} rx={150} ry={24} fill={cream} />
      <ellipse cx={936} cy={452} rx={96} ry={12} fill="#D9C6A8" />
      <path d="M846 330 H1026 C1026 404 990 448 936 448 C882 448 846 404 846 330 Z" fill={`url(#${id('cup')})`} />
      <circle cx={1036} cy={370} r={26} fill="none" stroke={cream} strokeWidth={12} />
      <ellipse cx={936} cy={332} rx={90} ry={12} fill="#4A2C18" />
      <path d="M916 332 q20 -12 40 0 q-20 10 -40 0z" fill={mix(t, '#FFFFFF', 0.55)} />
      {[896, 936, 976].map((x, i) => (
        <path key={x} d={`M${x} ${300 - i * 6} c-16 -20 16 -36 0 -58 s16 -36 0 -56`} fill="none" stroke={cream} strokeOpacity={0.5} strokeWidth={4} strokeLinecap="round" />
      ))}
      <rect x={744} y={128} width={204} height={32} rx={16} fill="#000" opacity={0.35} />
      <circle cx={762} cy={144} r={5} fill="#9BE37A" />
      <T x={776} y={149} s={12} fill={cream} letterSpacing={1.5}>OPEN TODAY · 7–20H</T>
      {/* Menu cards */}
      {menu.map(([name, price], i) => {
        const x = 48 + i * 376
        return (
          <g key={name}>
            <rect x={x} y={604} width={352} height={112} rx={16} fill={card} stroke={cream} strokeOpacity={0.1} />
            <circle cx={x + 44} cy={660} r={22} fill={mix(t, bg, i * 0.25)} />
            <T x={x + 82} y={652} s={20} w={600} fill={cream}>{name}</T>
            <rect x={x + 82} y={666} width={150 - i * 20} height={8} rx={4} fill={cream} opacity={0.15} />
            <T x={x + 328} y={652} s={18} fill={t} textAnchor="end">{price}</T>
          </g>
        )
      })}
    </>
  )
}

function BrewOld({ p, id }: SceneProps) {
  const maroon = '#6E1A1A'
  const specials = [['Item', 'Price', 'Avl.'], ['Cappucino', 'Rs.120', 'Yes'], ['Cold Coffee', 'Rs.140', 'Yes'], ['Veg Sandwich', 'Rs.90', 'No'], ['Choco Cake', 'Rs.110', 'Yes'], ['Masala Tea', 'Rs.40', 'Yes']]
  return (
    <>
      <defs>
        <pattern id={id('stripe')} width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="28" height="28" fill="#FFD400" />
          <rect width="14" height="28" fill="#111" />
        </pattern>
        <pattern id={id('paper')} width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill="#F4EBD0" />
          <circle cx="1" cy="1" r="0.8" fill="#E2D4AE" />
        </pattern>
      </defs>
      <rect width={W} height={H} fill={`url(#${id('paper')})`} />
      {/* Banner */}
      <rect width={W} height={96} fill={maroon} />
      <rect x={8} y={8} width={W - 16} height={80} fill="none" stroke="#FFD94A" strokeDasharray="6 4" />
      <T x={W / 2} y={56} s={40} f={SERIF} w={700} fill="#FFD94A" textAnchor="middle" fontStyle="italic" stroke="#000" strokeWidth={0.8}>~*~ Welcome to Brew &amp; Co. Cafe ~*~</T>
      <T x={W / 2} y={80} s={14} f={SERIF} fill="#FFF" textAnchor="middle">Est. 2009 · Coffee · Snacks · Cakes · Birthday Parties · Catering</T>
      {/* "Marquee" */}
      <rect y={96} width={W} height={28} fill="#000080" />
      <T x={14} y={116} s={15} f={ARIAL} w={700} fill="#FFFF00">*** NEW!! Now serving COLD COFFEE *** Call us for table booking!!! *** Download our MENU (PDF) *** Thank You for Visiting ***</T>
      {/* Nav */}
      <rect y={124} width={W} height={32} fill="#D8C9A0" />
      <T x={20} y={146} s={16} f={SERIF} fill="#0000EE" textDecoration="underline">Home</T>
      {['About Us', 'Menu (PDF)', 'Gallery', 'Contact Us', 'Guestbook'].map((l, i) => (
        <T key={l} x={74 + i * 118} y={146} s={16} f={SERIF} fill={i === 1 ? '#551A8B' : '#0000EE'} textDecoration="underline">| {l}</T>
      ))}
      {/* Left bevelled sidebar */}
      <rect x={14} y={170} width={206} height={446} fill="#C0C0C0" />
      <path d="M14 616 V170 H220" fill="none" stroke="#FFF" strokeWidth={3} />
      <path d="M220 170 V616 H14" fill="none" stroke="#6B6B6B" strokeWidth={3} />
      <rect x={20} y={176} width={194} height={24} fill="#000080" />
      <T x={28} y={193} s={14} f={ARIAL} w={700} fill="#FFF">Quick Links</T>
      {['» Our Menu', '» Special Offers', '» Party Booking', '» Photo Gallery', '» Location Map', '» Feedback'].map((l, i) => (
        <T key={l} x={28} y={226 + i * 26} s={14} f={SERIF} fill="#0000EE" textDecoration="underline">{l}</T>
      ))}
      <T x={28} y={402} s={12} f={ARIAL} fill="#000">You are visitor no.</T>
      <rect x={28} y={410} width={150} height={32} fill="#000" />
      <T x={38} y={433} s={22} f={COURIER} w={700} fill="#00FF00" letterSpacing={2}>0042137</T>
      <T x={28} y={472} s={12} f={ARIAL} fill="#000">Last updated: 03/11/2014</T>
      <rect x={28} y={490} width={178} height={110} fill="#FFF" stroke="#808080" />
      <T x={36} y={512} s={13} f={SERIF} w={700} fill={maroon}>Timings:</T>
      <T x={36} y={534} s={12} f={SERIF} fill="#000">Mon-Sat 8am - 9pm</T>
      <T x={36} y={552} s={12} f={SERIF} fill="#000">Sunday 9am - 10pm</T>
      <T x={36} y={576} s={12} f={SERIF} fill="#FF0000">(Closed on holidays)</T>
      {/* Centre column */}
      <T x={246} y={198} s={28} f={SERIF} w={700} fill={maroon} textDecoration="underline">About Our Cafe</T>
      {['Brew & Co. Cafe is the BEST cafe in town!! We serve hot and cold', 'beverages, snacks, cakes and much more. Please call us to book a', 'table. Our menu is available as PDF download. Thank You!!'].map((l, i) => (
        <T key={i} x={246} y={226 + i * 18} s={13} f={SERIF} fill="#222">{l}</T>
      ))}
      {/* Broken photo, slightly off the grid */}
      <g transform="rotate(-1.2 380 380)">
        <rect x={252} y={292} width={256} height={170} fill="#9A9A9A" stroke="#000" />
        <path d="M252 292 L508 462 M508 292 L252 462" stroke="#6E6E6E" />
        <rect x={262} y={302} width={120} height={20} fill="#FFF" />
        <T x={268} y={317} s={12} f={ARIAL} fill="#000">cafe_photo1.JPG</T>
      </g>
      {/* Tiny specials table, misaligned on purpose */}
      <T x={532} y={300} s={15} f={SERIF} w={700} fill="#000">Today&apos;s Specials:</T>
      <g transform="translate(532 310)">
        {specials.map((row, r) => row.map((c, k) => (
          <g key={`${r}-${k}`}>
            <rect x={[0, 118, 192][k]} y={r * 22} width={[118, 74, 46][k]} height={22} fill={r === 0 ? p.tint : r % 2 ? '#FFFFCC' : '#FFF'} stroke="#000" strokeWidth={1} />
            <T x={[0, 118, 192][k] + 5} y={r * 22 + 15} s={11} f={ARIAL} w={r === 0 ? 700 : 400} fill="#000">{c}</T>
          </g>
        )))}
      </g>
      {/* Starburst */}
      <g transform="translate(770 312) rotate(-12)">
        <polygon points="0,-46 11,-18 42,-30 24,-4 48,14 18,18 22,48 0,26 -22,48 -18,18 -48,14 -24,-4 -42,-30 -11,-18" fill="#FF0000" />
        <T x={0} y={7} s={20} f={COMIC} w={700} fill="#FFFF00" textAnchor="middle">NEW!</T>
      </g>
      <T x={246} y={500} s={13} f={SERIF} fill="#222">For table booking please CALL between 10am-6pm only.</T>
      <T x={246} y={520} s={13} f={SERIF} fill="#222">For bulk orders, email us (please mention your phone no.)</T>
      <rect x={250} y={540} width={300} height={56} fill="#FFF" stroke={p.tint} strokeWidth={4} strokeDasharray="2 3" />
      <T x={262} y={574} s={18} f={COMIC} fill={maroon}>Sign our Guestbook :-)</T>
      {/* Right column */}
      <rect x={872} y={170} width={312} height={150} fill="#FFFFE0" stroke={p.tint} strokeWidth={5} strokeDasharray="10 3 2 3" />
      <T x={888} y={204} s={20} f={SERIF} w={700} fill="#000">Download our MENU</T>
      <rect x={888} y={222} width={170} height={36} fill="#D4D0C8" />
      <path d="M888 258 V222 H1058" fill="none" stroke="#FFF" strokeWidth={2} />
      <path d="M1058 222 V258 H888" fill="none" stroke="#404040" strokeWidth={2} />
      <T x={973} y={246} s={15} f={ARIAL} fill="#000" textAnchor="middle">Click Here!!</T>
      <T x={888} y={290} s={12} f={ARIAL} fill="#555">menu_final_v3.pdf (4.8 MB)</T>
      <rect x={872} y={340} width={312} height={64} fill={`url(#${id('stripe')})`} />
      <rect x={918} y={356} width={220} height={32} fill="#FFD400" stroke="#111" strokeWidth={2} />
      <T x={1028} y={378} s={16} f={ARIAL} w={900} fill="#111" textAnchor="middle">UNDER CONSTRUCTION</T>
      <rect x={866} y={428} width={300} height={176} fill="#FFF" stroke="#000" />
      <T x={878} y={452} s={14} f={SERIF} w={700} fill={maroon}>Customer Reviews</T>
      {[0, 1, 2, 3].map((i) => <rect key={i} x={878} y={466 + i * 30} width={260 - i * 34} height={9} fill="#CCC" />)}
      {/* Footer */}
      <line x1={14} x2={1186} y1={640} y2={640} stroke="#808080" strokeWidth={2} />
      <T x={W / 2} y={668} s={13} f={SERIF} fill="#222" textAnchor="middle">© 2014 Brew &amp; Co. Cafe. All Rights Reserved. Designed by My Cousin.</T>
      <T x={W / 2} y={690} s={12} f={ARIAL} fill="#777" textAnchor="middle">Best viewed in Internet Explorer at 1024×768 resolution</T>
      {['HTML 4.01', '1024×768', 'GUESTBOOK'].map((b, i) => (
        <g key={b}>
          <rect x={466 + i * 96} y={704} width={88} height={31} fill={['#336', '#C60', '#063'][i]} stroke="#000" />
          <T x={510 + i * 96} y={724} s={10} f={ARIAL} w={700} fill="#FFF" textAnchor="middle">{b}</T>
        </g>
      ))}
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Studio Mira — yoga                                                   */
/* ------------------------------------------------------------------ */

function MiraNew({ p, id }: SceneProps) {
  const t = p.tint
  const bg = '#F3EFE6', ink = '#26301F', sand = '#E6D6BD'
  const days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
  const classes = [['07:00', 'Hatha Flow', 'All levels · 60 min'], ['18:30', 'Yin & Breath', 'Beginners · 75 min']]
  return (
    <>
      <defs>
        <linearGradient id={id('arch')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sand} />
          <stop offset="0.55" stopColor={mix(t, sand, 0.45)} />
          <stop offset="1" stopColor={mix(t, ink, 0.25)} />
        </linearGradient>
        <clipPath id={id('archClip')}>
          <path d="M730 580 V318 A212 212 0 0 1 1154 318 V580 Z" />
        </clipPath>
      </defs>
      <rect width={W} height={H} fill={bg} />
      {/* Nav */}
      <T x={48} y={50} s={22} f={DISPLAY} w={700} fill={ink} letterSpacing={1}>STUDIO MIRA</T>
      {['CLASSES', 'SCHEDULE', 'PRICING', 'ABOUT'].map((l, i) => <T key={l} x={520 + i * 110} y={48} s={13} fill={ink} opacity={0.6} letterSpacing={2}>{l}</T>)}
      <Btn x={1012} y={24} w={140} h={38} s={12} label="BOOK A CLASS" fill={ink} ink={bg} />
      {/* Hero copy */}
      <T x={48} y={148} s={13} fill={mix(t, ink, 0.3)} letterSpacing={3}>YOGA · BREATHWORK · ALL LEVELS</T>
      <T x={44} y={244} s={88} f={DISPLAY} w={700} fill={ink} fit={560}>MOVE SLOWLY.</T>
      <T x={44} y={332} s={88} f={DISPLAY} w={700} fill={t} fit={410}>BREATHE</T>
      <T x={44} y={420} s={88} f={DISPLAY} w={700} fill={ink} fit={420}>DEEPLY.</T>
      <T x={48} y={470} s={18} fill={ink} opacity={0.7}>Small classes for every body. See the week&apos;s timetable</T>
      <T x={48} y={496} s={18} fill={ink} opacity={0.7}>and reserve your mat in under a minute.</T>
      <Btn x={48} y={522} w={190} h={52} label="VIEW SCHEDULE" fill={t} ink="#fff" />
      <Btn x={252} y={522} w={130} h={52} label="PRICING" fill="none" stroke={ink} ink={ink} />
      {/* Arch image: sun, hills and a seated figure */}
      <g clipPath={`url(#${id('archClip')})`}>
        <rect x={730} y={100} width={424} height={480} fill={`url(#${id('arch')})`} />
        <circle cx={942} cy={300} r={78} fill="#F7DDB4" />
        <path d="M700 470 C800 410 880 440 960 420 S1110 380 1180 410 V600 H700Z" fill={mix(t, '#FFFFFF', 0.25)} opacity={0.8} />
        <path d="M700 520 C820 470 920 500 1000 480 S1130 460 1180 480 V600 H700Z" fill={mix(t, ink, 0.35)} />
        <circle cx={942} cy={400} r={17} fill={ink} />
        <path d="M942 420 C922 420 912 446 914 482 H970 C972 446 962 420 942 420 Z" fill={ink} />
        <ellipse cx={942} cy={490} rx={56} ry={13} fill={ink} />
        <path d="M916 448 C896 466 890 478 904 486 M968 448 C988 466 994 478 980 486" stroke={ink} strokeWidth={8} fill="none" strokeLinecap="round" />
      </g>
      <path d="M730 580 V318 A212 212 0 0 1 1154 318 V580" fill="none" stroke={ink} strokeOpacity={0.15} />
      {/* Schedule card */}
      <rect x={48} y={608} width={1104} height={118} rx={18} fill="#FFFFFF" />
      {days.map((d, i) => (
        <g key={d}>
          <rect x={72 + i * 66} y={626} width={56} height={30} rx={15} fill={i === 0 ? t : 'none'} stroke={i === 0 ? 'none' : ink} strokeOpacity={0.2} />
          <T x={100 + i * 66} y={646} s={12} w={600} fill={i === 0 ? '#fff' : ink} textAnchor="middle" opacity={i === 0 ? 1 : 0.6}>{d}</T>
        </g>
      ))}
      <T x={1128} y={646} s={13} fill={ink} opacity={0.5} textAnchor="end">This week · 14 classes</T>
      {classes.map(([time, name, meta], i) => {
        const x = 72 + i * 548
        return (
          <g key={time}>
            <T x={x} y={700} s={20} w={600} fill={ink}>{time}</T>
            <T x={x + 78} y={692} s={17} w={600} fill={ink}>{name}</T>
            <T x={x + 78} y={712} s={13} fill={ink} opacity={0.55}>{meta}</T>
            <Btn x={x + 400} y={676} w={92} h={34} s={12} label="BOOK" fill={i ? 'none' : ink} stroke={i ? ink : undefined} ink={i ? ink : bg} />
          </g>
        )
      })}
    </>
  )
}

function MiraOld({ p, id }: SceneProps) {
  const t = p.tint
  const blue = '#3478F6'
  const bubble = (x: number, y: number, w: number, text: string, mine: boolean) => (
    <g key={text}>
      <rect x={x} y={y} width={w} height={40} rx={20} fill={mine ? blue : '#EFEFEF'} />
      <T x={x + 18} y={y + 26} s={15} f={ARIAL} fill={mine ? '#fff' : '#111'}>{text}</T>
    </g>
  )
  return (
    <>
      <defs>
        <linearGradient id={id('ring')} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#F9A13A" />
          <stop offset="0.5" stopColor="#E8457C" />
          <stop offset="1" stopColor="#8B4DE0" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill="#E9E9EB" />
      {/* Profile card */}
      <rect x={48} y={40} width={540} height={670} rx={14} fill="#FFF" />
      <circle cx={122} cy={120} r={46} fill="none" stroke={`url(#${id('ring')})`} strokeWidth={4} />
      <circle cx={122} cy={120} r={39} fill={t} />
      <T x={122} y={128} s={20} f={ARIAL} w={700} fill="#fff" textAnchor="middle">SM</T>
      <T x={192} y={102} s={20} f={ARIAL} w={700} fill="#111">studiomira.yoga</T>
      <T x={192} y={128} s={14} f={ARIAL} fill="#333">Yoga teacher · Classes Mon–Sat</T>
      <T x={192} y={148} s={14} f={ARIAL} fill="#333">DM for timings &amp; prices!! Schedule in highlights</T>
      <rect x={192} y={162} width={120} height={32} rx={8} fill="#EFEFEF" />
      <T x={252} y={183} s={14} f={ARIAL} w={700} fill="#111" textAnchor="middle">Message</T>
      {['Timings', 'Prices?', 'Reviews', 'Where'].map((l, i) => (
        <g key={l}>
          <circle cx={98 + i * 92} cy={252} r={30} fill="#FFF" stroke="#DDD" strokeWidth={2} />
          <circle cx={98 + i * 92} cy={252} r={24} fill={mix(t, '#FFFFFF', 0.2 + i * 0.15)} />
          <T x={98 + i * 92} y={302} s={12} f={ARIAL} fill="#333" textAnchor="middle">{l}</T>
        </g>
      ))}
      {/* Post grid, one of them a phone photo of a paper timetable */}
      {Array.from({ length: 6 }, (_, i) => {
        const x = 64 + (i % 3) * 172, y = 330 + Math.floor(i / 3) * 172
        return <rect key={i} x={x} y={y} width={166} height={166} fill={mix(t, i % 2 ? '#3A3A3A' : '#F1E3CC', 0.3 + (i % 3) * 0.18)} />
      })}
      <g transform="rotate(4 322 413)">
        <rect x={262} y={346} width={120} height={140} fill="#FDFCF6" />
        <T x={272} y={366} s={11} f={COMIC} fill="#333">TIME TABLE</T>
        {[0, 1, 2, 3, 4].map((r) => <rect key={r} x={272} y={378 + r * 20} width={92 - (r % 2) * 22} height={4} fill="#999" />)}
      </g>
      <T x={64} y={696} s={12} f={ARIAL} fill="#888">Prices in comments ↓   ·   Link in bio (coming soon)</T>
      {/* DM thread */}
      <rect x={612} y={40} width={540} height={670} rx={14} fill="#FFF" />
      <circle cx={652} cy={82} r={18} fill={t} />
      <T x={680} y={80} s={16} f={ARIAL} w={700} fill="#111">studiomira.yoga</T>
      <T x={680} y={98} s={12} f={ARIAL} fill="#888">Active 2d ago</T>
      <line x1={612} x2={1152} y1={122} y2={122} stroke="#EEE" />
      <T x={882} y={156} s={12} f={ARIAL} fill="#999" textAnchor="middle">MON 7:42 AM</T>
      {bubble(800, 172, 330, 'Hi! Is there a beginners class this week?', true)}
      {bubble(870, 220, 260, 'And how much is one month?', true)}
      <T x={1128} y={282} s={11} f={ARIAL} fill="#999" textAnchor="end">Seen</T>
      <T x={882} y={322} s={12} f={ARIAL} fill="#999" textAnchor="middle">WED 9:15 PM</T>
      {bubble(1036, 338, 94, 'Hello??', true)}
      <T x={882} y={412} s={12} f={ARIAL} fill="#999" textAnchor="middle">THU 11:03 AM</T>
      {bubble(634, 428, 420, 'Sorry for late reply dear! Timings in highlights', false)}
      {bubble(634, 476, 212, 'Prices pls DM :)', false)}
      {bubble(904, 540, 226, "Can't find them :(", true)}
      <rect x={632} y={646} width={500} height={44} rx={22} fill="none" stroke="#DDD" />
      <T x={656} y={674} s={15} f={ARIAL} fill="#AAA">Message…</T>
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Northline Tiles — shop                                               */
/* ------------------------------------------------------------------ */

/** Four tile designs, reused in the room render and the product grid. */
function TilePatterns({ t, id }: { t: string; id: (n: string) => string }) {
  const light = mix(t, '#FFFFFF', 0.82), mid = mix(t, '#FFFFFF', 0.35), dark = mix(t, '#0E1422', 0.35)
  const quarter = (
    <>
      <rect width="40" height="40" fill={light} />
      <path d="M0 0 A20 20 0 0 1 20 20 A20 20 0 0 1 0 40Z M40 0 A20 20 0 0 0 20 20 A20 20 0 0 0 40 40Z" fill={t} />
      <rect width="40" height="40" fill="none" stroke="#fff" strokeWidth="1" />
    </>
  )
  return (
    <>
      {/* Quarter-circle cement tile */}
      <pattern id={id('tq')} width="40" height="40" patternUnits="userSpaceOnUse">{quarter}</pattern>
      {/* Terrazzo */}
      <pattern id={id('tt')} width="60" height="60" patternUnits="userSpaceOnUse">
        <rect width="60" height="60" fill="#EDEAE4" />
        <circle cx="10" cy="12" r="3" fill={t} /><circle cx="38" cy="8" r="2" fill={dark} />
        <circle cx="48" cy="34" r="4" fill={mid} /><circle cx="20" cy="44" r="2.5" fill="#C98A5A" />
        <circle cx="30" cy="26" r="1.6" fill={dark} /><circle cx="52" cy="54" r="2" fill={t} />
      </pattern>
      {/* Hexagon */}
      <pattern id={id('th')} width="30" height="52" patternUnits="userSpaceOnUse">
        <rect width="30" height="52" fill={dark} />
        <path d="M15 0 L30 8.7 V26 L15 34.7 L0 26 V8.7Z M0 34.7 L15 43.3 V52 M30 34.7 L15 43.3" fill="none" stroke={light} strokeWidth="1.2" />
      </pattern>
      {/* Chevron */}
      <pattern id={id('tc')} width="40" height="20" patternUnits="userSpaceOnUse">
        <rect width="40" height="20" fill="#F7F5F1" />
        <path d="M0 0 L20 12 L40 0 V8 L20 20 L0 8Z" fill={mid} />
      </pattern>
      {/* Floor version of the quarter-circle tile, squashed for a perspective feel */}
      <pattern id={id('floor')} width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="scale(1.6 0.7) rotate(45)">{quarter}</pattern>
    </>
  )
}

function NorthNew({ p, id }: SceneProps) {
  const t = p.tint
  const ink = '#111826', soft = '#F1F3F7', green = '#1FAF5A'
  const items = [['tq', 'Monsoon Quarter', '20×20 · Matte', '₹96'], ['tt', 'Terrazzo Chip', '60×60 · Polished', '₹140'], ['th', 'Indigo Hex', '20×23 · Glazed', '₹118'], ['tc', 'Sand Chevron', '30×60 · Matte', '₹84']]
  return (
    <>
      <defs>
        <TilePatterns t={t} id={id} />
        <linearGradient id={id('wall')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F4F1EC" />
          <stop offset="1" stopColor="#E3DED6" />
        </linearGradient>
        <linearGradient id={id('shade')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.18" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </linearGradient>
        <clipPath id={id('room')}><rect x={640} y={96} width={512} height={300} rx={18} /></clipPath>
      </defs>
      <rect width={W} height={H} fill="#FFFFFF" />
      {/* Nav with search and cart */}
      <T x={48} y={52} s={22} f={DISPLAY} w={700} fill={ink} letterSpacing={1}>NORTHLINE</T>
      <T x={196} y={52} s={22} f={DISPLAY} w={700} fill={t} letterSpacing={1}>TILES</T>
      <rect x={380} y={26} width={420} height={40} rx={20} fill={soft} />
      <circle cx={404} cy={45} r={7} fill="none" stroke={ink} strokeOpacity={0.5} strokeWidth={2} />
      <T x={424} y={51} s={14} fill={ink} opacity={0.45}>Search 120 designs…</T>
      {['ROOMS', 'SIZES'].map((l, i) => <T key={l} x={850 + i * 96} y={51} s={13} fill={ink} opacity={0.6} letterSpacing={2}>{l}</T>)}
      <rect x={1060} y={26} width={92} height={40} rx={20} fill={ink} />
      <T x={1094} y={51} s={13} w={600} fill="#fff" textAnchor="middle">CART</T>
      <circle cx={1134} cy={46} r={11} fill={t} />
      <T x={1134} y={50} s={11} w={700} fill="#fff" textAnchor="middle">2</T>
      {/* Hero copy */}
      <T x={48} y={140} s={13} fill={t} letterSpacing={3}>120 DESIGNS · DELIVERED LOCALLY</T>
      <T x={44} y={226} s={78} f={DISPLAY} w={700} fill={ink} fit={440}>TILES FOR</T>
      <T x={44} y={304} s={78} f={DISPLAY} w={700} fill={t} fit={560}>EVERY ROOM.</T>
      <T x={48} y={348} s={17} fill={ink} opacity={0.65}>Filter by size, finish and room, then confirm stock</T>
      <T x={48} y={372} s={17} fill={ink} opacity={0.65}>and delivery with us directly on WhatsApp.</T>
      {/* Room render */}
      <g clipPath={`url(#${id('room')})`}>
        <rect x={640} y={96} width={512} height={300} fill={`url(#${id('wall')})`} />
        <polygon points="640,290 1152,290 1152,396 640,396" fill={`url(#${id('floor')})`} />
        <rect x={640} y={290} width={512} height={50} fill={`url(#${id('shade')})`} />
        {/* Vase + plant */}
        <path d="M1046 290 C1030 290 1028 248 1040 236 H1080 C1092 248 1090 290 1074 290Z" fill={mix(t, '#FFFFFF', 0.15)} />
        <path d="M1060 236 C1050 190 1030 170 1012 160 M1060 236 C1064 190 1080 168 1100 156 M1060 236 C1058 200 1060 180 1058 150" stroke="#3F7A4E" strokeWidth={5} fill="none" strokeLinecap="round" />
        {/* Window light */}
        <rect x={700} y={126} width={120} height={140} fill="#FFFFFF" opacity={0.7} />
        <path d="M760 126 V266 M700 196 H820" stroke="#E3DED6" strokeWidth={4} />
      </g>
      <rect x={660} y={116} width={232} height={30} rx={15} fill="#FFFFFF" opacity={0.92} />
      <T x={776} y={136} s={12} fill={ink} textAnchor="middle" letterSpacing={1}>SHOWN: MONSOON QUARTER</T>
      {/* CTAs */}
      <Btn x={48} y={400} w={180} h={50} label="SHOP DESIGNS" fill={ink} ink="#fff" />
      <Btn x={242} y={400} w={232} h={50} label="ORDER ON WHATSAPP" fill="none" stroke={green} ink={green} />
      {/* Filters + products */}
      {['Size: 60×60', 'Finish: Matte', 'Room: Bathroom'].map((f, i) => (
        <g key={f}>
          <rect x={48 + i * 170} y={486} width={156} height={34} rx={17} fill={i === 2 ? ink : soft} />
          <T x={126 + i * 170} y={508} s={13} fill={i === 2 ? '#fff' : ink} textAnchor="middle">{f} ▾</T>
        </g>
      ))}
      <T x={1152} y={508} s={13} fill={ink} opacity={0.5} textAnchor="end">120 results · sorted by popular</T>
      {items.map(([pat, name, meta, price], i) => {
        const x = 48 + i * 282
        return (
          <g key={name}>
            <rect x={x} y={538} width={258} height={120} rx={12} fill={`url(#${id(pat)})`} />
            <T x={x} y={684} s={16} w={600} fill={ink}>{name}</T>
            <T x={x} y={706} s={13} fill={ink} opacity={0.55}>{meta}</T>
            <T x={x + 258} y={684} s={16} w={600} fill={ink} textAnchor="end">{price}<tspan fontSize={11} opacity={0.5}>/sq ft</tspan></T>
            <rect x={x + 166} y={694} width={92} height={24} rx={12} fill={green} />
            <T x={x + 212} y={710} s={10} w={700} fill="#fff" textAnchor="middle">WHATSAPP</T>
          </g>
        )
      })}
    </>
  )
}

function NorthOld({ p, id }: SceneProps) {
  const links = ['Floor Tiles Near Me', 'Bathroom Tiles Price List', 'Cheap Wall Tiles Online', 'Tile Shop Home Delivery', 'Kitchen Tiles Design Ideas']
  return (
    <>
      <defs>
        <pattern id={id('stripe')} width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="24" height="24" fill="#FFC400" />
          <rect width="12" height="24" fill="#222" />
        </pattern>
      </defs>
      <rect width={W} height={H} fill="#FFFFFF" />
      <rect width={W} height={40} fill="#EDEDED" />
      <T x={16} y={26} s={13} f={ARIAL} fill="#666">This domain is parked free of charge · Register your domain today!</T>
      <T x={W / 2} y={118} s={44} f={ARIAL} w={700} fill="#1E4FA8" textAnchor="middle">{p.url}</T>
      <T x={W / 2} y={152} s={17} f={SERIF} fill="#444" textAnchor="middle">This domain is registered. Website coming soon.</T>
      {/* Sponsored "related searches" */}
      <rect x={160} y={190} width={560} height={420} fill="#FFFDF2" stroke="#E5DDB8" />
      <T x={184} y={226} s={16} f={ARIAL} w={700} fill="#333">Related Searches:</T>
      {links.map((l, i) => (
        <g key={l}>
          <rect x={184} y={244 + i * 70} width={512} height={56} fill={i % 2 ? '#FFF6CF' : '#FFFFFF'} stroke="#E8DFB0" />
          <T x={204} y={279 + i * 70} s={20} f={ARIAL} fill="#1A0DAB" textDecoration="underline">» {l}</T>
        </g>
      ))}
      {/* Under construction sign */}
      <g transform="rotate(-3 900 320)">
        <rect x={760} y={190} width={290} height={70} fill={`url(#${id('stripe')})`} />
        <rect x={760} y={260} width={290} height={150} fill="#FFC400" stroke="#222" strokeWidth={3} />
        <T x={905} y={312} s={26} f={ARIAL} w={900} fill="#222" textAnchor="middle">UNDER</T>
        <T x={905} y={346} s={26} f={ARIAL} w={900} fill="#222" textAnchor="middle">CONSTRUCTION</T>
        <T x={905} y={384} s={14} f={COMIC} fill="#222" textAnchor="middle">sorry for the inconvenience</T>
        <rect x={790} y={410} width={10} height={90} fill="#555" />
        <rect x={1010} y={410} width={10} height={90} fill="#555" />
      </g>
      {/* Note pinned below, the only real information */}
      <rect x={760} y={520} width={290} height={90} fill="#FFFFFF" stroke={p.tint} strokeWidth={2} strokeDasharray="5 4" />
      <T x={776} y={552} s={15} f={SERIF} w={700} fill="#222">To see our tile designs</T>
      <T x={776} y={574} s={15} f={SERIF} fill="#222">please visit the shop in person.</T>
      <T x={776} y={596} s={13} f={SERIF} fill="#777">Sorry, no catalogue online.</T>
      <line x1={160} x2={1040} y1={652} y2={652} stroke="#DDD" />
      <T x={W / 2} y={684} s={12} f={ARIAL} fill="#999" textAnchor="middle">Copyright © Domain Parking Services · Privacy Policy · The sponsored listings on this page are provided by third parties.</T>
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Generic fallback for future projects                                 */
/* ------------------------------------------------------------------ */

function GenericNew({ p, id }: SceneProps) {
  const t = p.tint, ink = '#101318'
  return (
    <>
      <defs>
        <linearGradient id={id('g')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={mix(t, '#FFFFFF', 0.4)} />
          <stop offset="1" stopColor={mix(t, ink, 0.4)} />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill="#F7F6F3" />
      <T x={48} y={50} s={22} f={DISPLAY} w={700} fill={ink}>{p.title.toUpperCase()}</T>
      <Btn x={1012} y={24} w={140} h={38} s={12} label="GET IN TOUCH" fill={ink} ink="#fff" />
      <T x={44} y={250} s={90} f={DISPLAY} w={700} fill={ink} fit={600}>{p.title.toUpperCase()}</T>
      <T x={48} y={310} s={18} fill={ink} opacity={0.65}>{p.summary.slice(0, 60)}</T>
      <Btn x={48} y={344} w={180} h={52} label="LEARN MORE" fill={t} ink="#fff" />
      <rect x={720} y={100} width={432} height={420} rx={22} fill={`url(#${id('g')})`} />
      {[0, 1, 2].map((i) => <rect key={i} x={48 + i * 376} y={580} width={352} height={130} rx={16} fill="#FFF" stroke={ink} strokeOpacity={0.08} />)}
    </>
  )
}

function GenericOld({ p }: SceneProps) {
  return (
    <>
      <rect width={W} height={H} fill="#FFFFE6" />
      <rect width={W} height={90} fill={mix(p.tint, '#000000', 0.4)} />
      <T x={W / 2} y={58} s={38} f={SERIF} w={700} fill="#FFFF66" textAnchor="middle">Welcome to {p.title}!!!</T>
      <T x={20} y={130} s={16} f={SERIF} fill="#0000EE" textDecoration="underline">Home | About | Services | Contact Us</T>
      <rect x={20} y={160} width={200} height={440} fill="#C0C0C0" />
      <rect x={250} y={160} width={520} height={300} fill="#999" />
      <T x={W / 2} y={700} s={12} f={ARIAL} fill="#777" textAnchor="middle">Best viewed in Internet Explorer at 1024×768</T>
    </>
  )
}

const SCENES: Record<string, { old: (p: SceneProps) => ReactNode; new: (p: SceneProps) => ReactNode }> = {
  'brew-and-co': { old: BrewOld, new: BrewNew },
  'studio-mira': { old: MiraOld, new: MiraNew },
  'northline-tiles': { old: NorthOld, new: NorthNew },
}

/** A generated homepage mock-up for a project. Decorative: described for screen readers via aria-label. */
export const SiteMock = memo(function SiteMock({ project, variant, className = '' }: { project: Project; variant: MockVariant; className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const id = (n: string) => `m${uid}-${n}`
  const scene = SCENES[project.slug] ?? { old: GenericOld, new: GenericNew }
  const Scene = scene[variant]
  const label = variant === 'new'
    ? `Mock-up of the rebuilt ${project.title} homepage`
    : `Mock-up of the ${project.title} starting point: ${beforeMeta(project).label.replace('Before · ', '').toLowerCase()}`
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      className={`block h-full w-full select-none ${className}`}
      role="img"
      aria-label={label}
      textRendering="geometricPrecision"
    >
      <Scene p={project} id={id} />
    </svg>
  )
})
