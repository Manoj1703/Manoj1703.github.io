import { useEffect, useState } from 'react'

/** "11:42 PM IST" in the given IANA time zone. */
function format(tz: string) {
  try {
    const parts = new Intl.DateTimeFormat('en-IN', {
      hour: 'numeric', minute: '2-digit', hour12: true, timeZone: tz, timeZoneName: 'short',
    }).formatToParts(new Date())
    const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
    return `${get('hour')}:${get('minute')} ${get('dayPeriod').toUpperCase()} ${get('timeZoneName')}`.trim()
  } catch {
    return ''
  }
}

/** Live clock for a time zone, updated every second (re-renders only when the minute changes). */
export function useLocalTime(tz: string) {
  const [time, setTime] = useState(() => format(tz))
  useEffect(() => {
    const id = setInterval(() => setTime(format(tz)), 1000)
    return () => clearInterval(id)
  }, [tz])
  return time
}

export function LocalTime({ tz, who, className = '' }: { tz: string; who: string; className?: string }) {
  const time = useLocalTime(tz)
  if (!time) return null
  return (
    <p className={`hud flex items-center gap-2 ${className}`}>
      <span className="pulse h-2 w-2 shrink-0 rounded-full bg-signal" aria-hidden />
      <span>{who}’s time: <time className="text-fg">{time}</time></span>
    </p>
  )
}
