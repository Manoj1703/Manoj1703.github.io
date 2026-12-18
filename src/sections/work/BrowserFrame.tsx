import type { ReactNode } from 'react'

/**
 * Thin-line browser chrome used around every project mock-up: three dots,
 * an address bar in HUD mono and a 16:10 viewport for the content.
 * All chrome colours come from theme variables so it re-themes with the site.
 */
export function BrowserFrame({ url, children, className = '', viewportClassName = '', urlSlot }: {
  url: string
  children: ReactNode
  className?: string
  viewportClassName?: string
  /** Optional node rendered in place of the plain URL text (e.g. a live-swapping URL). */
  urlSlot?: ReactNode
}) {
  return (
    <div className={`overflow-hidden rounded-[14px] border border-line bg-card ${className}`}>
      <div className="flex h-9 items-center gap-3 border-b border-line px-3 md:h-10 md:px-4">
        <span className="flex shrink-0 gap-1.5" aria-hidden>
          <i className="block h-2 w-2 rounded-full border border-line bg-line" />
          <i className="block h-2 w-2 rounded-full border border-line" />
          <i className="block h-2 w-2 rounded-full border border-line" />
        </span>
        <span className="hud flex h-6 min-w-0 flex-1 items-center gap-2 truncate rounded-full border border-line px-3 text-[10px] normal-case text-muted md:text-[11px]">
          <svg width="9" height="10" viewBox="0 0 9 10" fill="none" aria-hidden className="shrink-0 opacity-70">
            <rect x="0.5" y="4.5" width="8" height="5" stroke="currentColor" />
            <path d="M2 4.5V3a2.5 2.5 0 0 1 5 0v1.5" stroke="currentColor" />
          </svg>
          <span className="truncate">{urlSlot ?? url}</span>
        </span>
        <span className="hud hidden shrink-0 text-[10px] text-muted sm:inline" aria-hidden>16:10</span>
      </div>
      <div className={`relative aspect-[16/10] w-full overflow-hidden ${viewportClassName}`}>{children}</div>
    </div>
  )
}
