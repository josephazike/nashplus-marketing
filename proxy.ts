import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// ── LSO reviewer gate ────────────────────────────────────────────────────────
// A branded, NON-PUBLIC review URL for a Law Society of Ontario reviewer, served
// at lso.nashplus.dev. The host is gated by HTTP Basic Auth (the browser's native
// username/password dialog) and is never crawlable. The apex (nashplus.dev) and
// *.vercel.app behavior below are intentionally left exactly as they were — this
// gate runs for the review host ONLY.
const LSO_REVIEW_HOST = 'lso.nashplus.dev'
const NOINDEX = 'noindex, nofollow'
const REALM = 'Nash+ Review'

// Constant-time string comparison so a valid credential cannot be discovered via
// response-timing on a length/prefix match.
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

// 401 that triggers the browser's native login dialog (and re-prompts on a wrong
// credential). Always carries the noindex header so even the prompt is uncrawlable.
function authRequired(): NextResponse {
  const res = new NextResponse('Authentication required.', {
    status: 401,
    headers: {
      'WWW-Authenticate': `Basic realm="${REALM}", charset="UTF-8"`,
      'content-type': 'text/plain; charset=utf-8',
    },
  })
  res.headers.set('X-Robots-Tag', NOINDEX)
  return res
}

export function proxy(request: NextRequest) {
  const host = request.headers.get('host') ?? ''

  // ── Review subdomain ONLY: HTTP Basic Auth + always-noindex ────────────────
  if (host === LSO_REVIEW_HOST) {
    // Fail-closed: if either credential is unconfigured, nothing on the review
    // host is reachable.
    const expectedUser = process.env.LSO_REVIEW_USER ?? ''
    const expectedPass = process.env.LSO_REVIEW_PASS ?? ''
    if (expectedUser === '' || expectedPass === '') return authRequired()

    // Parse "Authorization: Basic <base64(user:pass)>".
    const header = request.headers.get('authorization') ?? ''
    if (!header.startsWith('Basic ')) return authRequired()

    let decoded = ''
    try {
      decoded = atob(header.slice(6).trim())
    } catch {
      return authRequired()
    }
    const sep = decoded.indexOf(':')
    if (sep === -1) return authRequired()
    const user = decoded.slice(0, sep)
    const pass = decoded.slice(sep + 1)

    // Constant-time compare both fields; require both to match.
    const ok = safeEqual(user, expectedUser) && safeEqual(pass, expectedPass)
    if (!ok) return authRequired()

    // Authenticated → allow through, still noindex.
    const res = NextResponse.next()
    res.headers.set('X-Robots-Tag', NOINDEX)
    return res
  }

  // ── Apex + everything else — UNCHANGED ─────────────────────────────────────
  const response = NextResponse.next()
  if (host.endsWith('.vercel.app')) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow')
  }
  return response
}

export const config = {
  matcher: '/((?!_next/static|_next/image|favicon.ico).*)',
}
