import type { Service } from '../../content'

/**
 * Per-package colour sets for the Services "flavours" section.
 *
 * The section re-themes itself by overriding the global CSS variables
 * (--bg, --fg, --accent, ...) on its own root, so every shared UI pattern
 * inside it (Pill, Accordion, Label, focus rings) follows the package colour
 * without any special casing. Base colours come from `services` in content.ts;
 * only the CTA and 3D-object colours are chosen here.
 */
export type Flavour = {
  bg: string // section background (package colour)
  fg: string // text (package ink)
  cta: string // CTA pill fill
  ctaInk: string // CTA pill label
  hover: string // CTA hover fill and focus ring (pill hover text is always white)
  object: string // glossy 3D object colour
}

const extras: Record<string, Pick<Flavour, 'cta' | 'ctaInk' | 'hover' | 'object'>> = {
  launch: { cta: '#C6FF3D', ctaInk: '#0B0D12', hover: '#0B0D12', object: '#F2F0EB' },
  upgrade: { cta: '#0B0D12', ctaInk: '#C6FF3D', hover: '#3D5AFE', object: '#0B0D12' },
  care: { cta: '#0B0D12', ctaInk: '#FF5A36', hover: '#3D5AFE', object: '#F2F0EB' },
}
const fallback = { cta: '#0B0D12', ctaInk: '#F2F0EB', hover: '#3D5AFE', object: '#F2F0EB' }

export function flavourOf(s: Service): Flavour {
  return { bg: s.color, fg: s.ink, ...(extras[s.id] ?? fallback) }
}

/** The CSS variables a flavour writes onto the section root (tweened by GSAP). */
export function flavourVars(f: Flavour) {
  return {
    '--bg': f.bg,
    '--fg': f.fg,
    '--accent': f.hover,
    '--cta': f.cta,
    '--cta-ink': f.ctaInk,
  } as Record<string, string>
}
