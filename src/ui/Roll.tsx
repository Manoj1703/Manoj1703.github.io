/** Rolling letters (Lusion): each letter has a stacked copy that rolls up on hover of a `.roll-host` parent. */
export function Roll({ text, className = '' }: { text: string; className?: string }) {
  return (
    <span className={`roll ${className}`} aria-label={text}>
      {[...text].map((ch, i) => (
        <span key={i} aria-hidden className="ch" data-ch={ch} style={{ '--i': i } as React.CSSProperties}>
          {ch}
        </span>
      ))}
    </span>
  )
}

/** Link or button using rolling letters. */
export function RollLink({ href, children, className = '', onClick, external }: {
  href?: string; children: string; className?: string; onClick?: () => void; external?: boolean
}) {
  const ext = external ? { target: '_blank', rel: 'noreferrer' } : {}
  return href ? (
    <a href={href} className={`roll-host ${className}`} onClick={onClick} {...ext}><Roll text={children} /></a>
  ) : (
    <button type="button" className={`roll-host ${className}`} onClick={onClick}><Roll text={children} /></button>
  )
}
