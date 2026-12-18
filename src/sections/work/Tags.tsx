import type { ReactNode } from 'react'

/** Thin-bordered HUD tag, e.g. "Concept · Upgrade" or a URL. */
export function HudTag({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <span className={`hud inline-flex min-h-[28px] items-center gap-2 rounded-full border border-line px-3 text-[11px] text-muted ${className}`}>
      {children}
    </span>
  )
}

/** The mandatory "Concept project" marker: concept work must never read as real client work. */
export function ConceptTag({ className = '' }: { className?: string }) {
  return (
    <HudTag className={`!border-warm !text-warm ${className}`}>
      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-warm" />
      Concept project
    </HudTag>
  )
}

/** Zero-padded index, e.g. 1 → "01". */
export const pad = (n: number) => String(n).padStart(2, '0')
