import { Decode } from '../../ui/Text'

/**
 * HUD callout pinned to a point of the browser mock: an accent dot, a 1px leader line
 * and a label that decodes in like a terminal when `on` turns true.
 * x / y are percentages of the browser box.
 */
export function Callout({ x, y, dir, text, on }: { x: number; y: number; dir: 'up' | 'down' | 'right' | 'left'; text: string; on: boolean }) {
  const vertical = dir === 'up' || dir === 'down'
  const len = 44
  const line = vertical
    ? { width: 1, height: len, left: 0, [dir === 'up' ? 'bottom' : 'top']: 0 }
    : { height: 1, width: len, top: 0, [dir === 'left' ? 'right' : 'left']: 0 }
  // Vertical callouts near the right edge hang their label leftwards so it stays on screen.
  const label = vertical
    ? { [x > 70 ? 'right' : 'left']: -6, [dir === 'up' ? 'bottom' : 'top']: len + 6 }
    : { top: -11, [dir === 'left' ? 'right' : 'left']: len + 8 }
  return (
    <div
      className="pointer-events-none absolute transition-opacity duration-[600ms] ease-expo"
      style={{ left: `${x}%`, top: `${y}%`, opacity: on ? 1 : 0 }}
      aria-hidden={!on}
    >
      <span className="absolute -left-[4px] -top-[4px] block h-[9px] w-[9px] rounded-full border border-accent bg-bg" />
      <span
        className="absolute block bg-accent transition-transform duration-[600ms] ease-expo"
        style={{ ...line, transform: on ? 'scale(1)' : vertical ? 'scaleY(0)' : 'scaleX(0)', transformOrigin: dir === 'up' ? 'bottom' : dir === 'down' ? 'top' : dir === 'left' ? 'right' : 'left' }}
      />
      <span className="absolute whitespace-nowrap border border-line bg-bg px-2 py-1 backdrop-blur-sm" style={label}>
        <Decode text={text} play={on} className="text-signal" />
      </span>
    </div>
  )
}
