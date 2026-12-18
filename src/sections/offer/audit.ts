/**
 * PageSpeed Insights (Lighthouse) client for the "Check your site" section:
 * URL normalising, the API call with friendly error classification, and
 * turning the raw report into four scores plus the three biggest problems
 * written in plain English. Nothing here ever invents a score: every number
 * shown comes from the API response.
 */

export type CategoryId = 'performance' | 'accessibility' | 'best-practices' | 'seo'

export const CATEGORIES: { id: CategoryId; label: string }[] = [
  { id: 'performance', label: 'Performance' },
  { id: 'accessibility', label: 'Accessibility' },
  { id: 'best-practices', label: 'Best practices' },
  { id: 'seo', label: 'SEO' },
]

export type Problem = { id: string; text: string; category: CategoryId; detail?: string }
export type AuditResult = {
  url: string // final URL Lighthouse landed on
  scores: Record<CategoryId, number | null> // 0–100, null if the category failed to score
  problems: Problem[]
  fetchedAt: string
}

/** Kinds of failure the UI explains differently. */
export type AuditErrorKind = 'blocked' | 'network' | 'timeout' | 'unreachable' | 'busy' | 'invalid' | 'unknown'
export class AuditError extends Error {
  kind: AuditErrorKind
  constructor(kind: AuditErrorKind, message: string = kind) { super(message); this.kind = kind }
}

/** Accept "example.com", "www.example.com/path", "http://…"; return a https:// URL or null. */
export function normaliseUrl(input: string): string | null {
  let s = input.trim()
  if (!s) return null
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = `https://${s.replace(/^\/+/, '')}`
  try {
    const u = new URL(s)
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null
    // Upgrade plain http: Lighthouse follows redirects anyway, and https is what we want to test.
    u.protocol = 'https:'
    const host = u.hostname
    const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(host)
    if (!host.includes('.') || host.endsWith('.') || host === 'localhost' || isIp) return null
    return u.toString()
  } catch {
    return null
  }
}

/** True when the page runs inside an iframe (e.g. the sandboxed preview). */
function framed() {
  try { return window.self !== window.top } catch { return true }
}

/** Run Lighthouse on mobile through the public PageSpeed Insights API. */
export async function runAudit(url: string, signal?: AbortSignal): Promise<AuditResult> {
  const params = new URLSearchParams({ url, strategy: 'mobile' })
  for (const c of ['PERFORMANCE', 'ACCESSIBILITY', 'BEST_PRACTICES', 'SEO']) params.append('category', c)
  const key = import.meta.env.VITE_PAGESPEED_KEY as string | undefined
  if (key) params.set('key', key)

  // Lighthouse runs take ~10–30s; give up after 90s.
  const timeout = new AbortController()
  const timer = setTimeout(() => timeout.abort(), 90_000)
  const onAbort = () => timeout.abort()
  signal?.addEventListener('abort', onAbort)

  let res: Response
  try {
    res = await fetch(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${params}`, { signal: timeout.signal })
  } catch (e) {
    if (signal?.aborted) throw e
    if ((e as Error)?.name === 'AbortError') throw new AuditError('timeout')
    // A TypeError here means the request never left the browser: blocked by the
    // sandboxed preview (CSP), an extension, or no connection.
    throw new AuditError(framed() ? 'blocked' : 'network', String(e))
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }

  let body: PsiResponse
  try { body = await res.json() } catch { throw new AuditError('unknown', `HTTP ${res.status}`) }

  if (!res.ok) {
    const msg = body?.error?.message ?? ''
    if (res.status === 429) throw new AuditError('busy', msg)
    if (/FAILED_DOCUMENT_REQUEST|ERRORED_DOCUMENT_REQUEST|DNS|NO_FCP|unable to (process|reach)|INVALID_URL|status code/i.test(msg)) throw new AuditError('unreachable', msg)
    if (res.status === 400) throw new AuditError('invalid', msg)
    throw new AuditError('unknown', msg || `HTTP ${res.status}`)
  }
  const lh = body.lighthouseResult
  if (!lh) throw new AuditError('unknown', 'No Lighthouse result')
  if (lh.runtimeError?.code && lh.runtimeError.code !== 'NO_ERROR') throw new AuditError('unreachable', lh.runtimeError.message)
  return parseReport(lh)
}

/* ---------------- Report parsing ---------------- */

type PsiAudit = {
  id: string
  title: string
  score: number | null
  scoreDisplayMode?: string
  displayValue?: string
  numericValue?: number
  details?: { type?: string; overallSavingsMs?: number; overallSavingsBytes?: number }
  metricSavings?: Record<string, number>
}
type PsiCategory = { score: number | null; auditRefs: { id: string; weight: number; group?: string }[] }
type Lighthouse = {
  finalDisplayedUrl?: string
  finalUrl?: string
  requestedUrl?: string
  fetchTime?: string
  runtimeError?: { code?: string; message?: string }
  categories: Partial<Record<CategoryId, PsiCategory>>
  audits: Record<string, PsiAudit>
}
type PsiResponse = { lighthouseResult?: Lighthouse; error?: { message?: string } }

// Lighthouse helpers that are never "problems" a visitor can act on.
const SKIP_MODES = new Set(['informative', 'notApplicable', 'manual', 'error'])

export function parseReport(lh: Lighthouse): AuditResult {
  const scores = {} as Record<CategoryId, number | null>
  for (const { id } of CATEGORIES) {
    const s = lh.categories[id]?.score
    scores[id] = typeof s === 'number' ? Math.round(s * 100) : null
  }

  // Which category each audit counts towards, and its weight there.
  const owner = new Map<string, { category: CategoryId; weight: number }>()
  for (const { id: cat } of CATEGORIES) {
    for (const ref of lh.categories[cat]?.auditRefs ?? []) {
      const prev = owner.get(ref.id)
      if (!prev || ref.weight > prev.weight) owner.set(ref.id, { category: cat, weight: ref.weight })
    }
  }

  // Rank failing audits by impact: category weight × how badly it failed,
  // plus estimated time saved for performance opportunities.
  const ranked = Object.values(lh.audits)
    .filter((a) => typeof a.score === 'number' && a.score < 0.9 && !SKIP_MODES.has(a.scoreDisplayMode ?? '') && owner.has(a.id))
    .map((a) => {
      const { category, weight } = owner.get(a.id)!
      const savingsMs = a.details?.overallSavingsMs ?? (a.metricSavings ? Math.max(0, ...Object.entries(a.metricSavings).filter(([k]) => k !== 'CLS').map(([, v]) => v)) : 0)
      const impact = weight * (1 - (a.score ?? 0)) + savingsMs / 150 + (FRIENDLY[a.id] ? 0.5 : 0)
      return { a, category, impact, savingsMs }
    })
    .sort((x, y) => y.impact - x.impact)
    // Classic audits and newer "insights" can describe the same problem; keep the higher-ranked one.
    .filter((p, i, all) => all.findIndex((q) => textOf(q.a) === textOf(p.a)) === i)

  const picked = ranked.slice(0, 3)
  // Make sure an accessibility failure is represented when there is one: these
  // are the issues visitors feel but owners rarely notice.
  if (picked.length === 3 && !picked.some((p) => p.category === 'accessibility')) {
    const a11y = ranked.find((p) => p.category === 'accessibility')
    if (a11y) picked[2] = a11y
  }

  return {
    url: lh.finalDisplayedUrl ?? lh.finalUrl ?? lh.requestedUrl ?? '',
    scores,
    fetchedAt: lh.fetchTime ?? new Date().toISOString(),
    problems: picked.map(({ a, category, savingsMs }) => ({
      id: a.id,
      category,
      text: textOf(a),
      detail: savingsMs >= 100 ? `Could save about ${fmtMs(savingsMs)}` : a.displayValue || undefined,
    })),
  }
}

const textOf = (a: PsiAudit) => FRIENDLY[a.id] ?? `${a.title.replace(/`/g, '').replace(/\.$/, '')}.`
const fmtMs = (ms: number) => (ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${Math.round(ms / 10) * 10}ms`)

/** Plain-English versions of the Lighthouse audits that come up most often. */
export const FRIENDLY: Record<string, string> = {
  'render-blocking-resources': 'Files load before anything shows on screen, so visitors stare at a blank page first.',
  'uses-optimized-images': 'Images are heavier than they need to be and could be compressed without losing quality.',
  'modern-image-formats': 'Photos use old formats. WebP or AVIF would make them load much faster.',
  'uses-responsive-images': 'Phones download desktop-sized images, wasting data and time.',
  'offscreen-images': 'Images far down the page load straight away instead of when they are needed.',
  'unused-javascript': 'The site downloads code it never uses, which slows everything down on phones.',
  'unused-css-rules': 'The site ships styling it never uses, adding weight to every visit.',
  'unminified-javascript': 'Code is sent uncompressed. Minifying it would cut the download size.',
  'largest-contentful-paint': 'The main content takes too long to appear, so many visitors leave before it does.',
  'first-contentful-paint': 'It takes too long before anything at all appears on screen.',
  'speed-index': 'The page fills in slowly while it loads.',
  'total-blocking-time': 'The page freezes while it loads, so taps and clicks don’t respond.',
  'interactive': 'The page takes too long before it reacts to taps.',
  'cumulative-layout-shift': 'Things jump around while the page loads, so people tap the wrong thing.',
  'color-contrast': 'Some text is hard to read because it is too close in colour to its background.',
  'image-alt': 'Images have no text descriptions, so screen readers and Google can’t understand them.',
  'meta-description': 'The page has no description, so Google writes its own summary in search results.',
  'document-title': 'The page has no title, which hurts how it shows up in Google and browser tabs.',
  'link-text': 'Links say things like “click here”, which tells Google and screen readers nothing.',
  'tap-targets': 'Buttons and links are too small or too close together to tap easily on a phone.',
  'target-size': 'Buttons and links are too small or too close together to tap easily on a phone.',
  'font-display': 'Text stays invisible while custom fonts load.',
  'uses-text-compression': 'Files are sent without compression, so pages take longer to download.',
  'server-response-time': 'The server is slow to respond. Better hosting or caching would fix it.',
  'viewport': 'The site isn’t set up for phones, so it shows a shrunken desktop layout.',
  'is-on-https': 'Parts of the site aren’t secure (no HTTPS), and browsers warn visitors about it.',
  'errors-in-console': 'The page has code errors that can break features for some visitors.',
  'uses-long-cache-ttl': 'Returning visitors re-download files that could be saved in their browser.',
  'dom-size': 'The page is built from too many elements, which makes it slow on phones.',
  'button-name': 'Some buttons have no label, so screen readers announce them as just “button”.',
  'label': 'Form fields have no labels, which makes forms hard to fill in for some visitors.',
  'heading-order': 'Headings skip levels, which makes the page harder to scan for screen reader users.',
  'html-has-lang': 'The page doesn’t declare its language, which confuses screen readers and translators.',
  'crawlable-anchors': 'Some links can’t be followed by Google.',
  'http-status-code': 'The page returns an error status, so Google may not index it.',
  'third-party-summary': 'Third-party scripts (chat widgets, trackers) slow the page down.',
  'redirects': 'The page goes through several redirects before loading, adding delay.',
  'mainthread-work-breakdown': 'The phone spends too long working through the page’s code.',
  'bootup-time': 'Scripts take too long to start up on a phone.',
  // Lighthouse 12.5+ "insight" audits that replace several of the classics above.
  'render-blocking-insight': 'Files load before anything shows on screen, so visitors stare at a blank page first.',
  'image-delivery-insight': 'Images are bigger or heavier than they need to be. Resizing and modern formats would speed things up.',
  'document-latency-insight': 'The server is slow to send the page. Better hosting or caching would fix it.',
  'font-display-insight': 'Text stays invisible while custom fonts load.',
  'cls-culprits-insight': 'Things jump around while the page loads, so people tap the wrong thing.',
  'lcp-discovery-insight': 'The main image is found late, so the most important content appears slowly.',
  'lcp-phases-insight': 'The main content takes too long to appear, so many visitors leave before it does.',
  'cache-insight': 'Returning visitors re-download files that could be saved in their browser.',
  'third-parties-insight': 'Third-party scripts (chat widgets, trackers) slow the page down.',
  'legacy-javascript-insight': 'The site sends old-style code to modern phones, adding weight for no benefit.',
  'duplicated-javascript-insight': 'The same code is downloaded more than once.',
  'dom-size-insight': 'The page is built from too many elements, which makes it slow on phones.',
  'viewport-insight': 'The site isn’t fully set up for phones, so taps can feel delayed.',
  'network-dependency-tree-insight': 'Files load one after another in a long chain instead of all at once.',
  'forced-reflow-insight': 'Scripts make the browser re-measure the page over and over, causing stutter.',
}
