import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// ── LSO reviewer gate ────────────────────────────────────────────────────────
// A branded, NON-PUBLIC review URL for a Law Society of Ontario reviewer, served
// at lso.nashplus.dev. This host is gated by an unguessable secret link and is
// never crawlable. The apex (nashplus.dev) and *.vercel.app behavior below are
// intentionally left exactly as they were — this gate runs for the review host
// ONLY.
const LSO_REVIEW_HOST = 'lso.nashplus.dev'
const LSO_COOKIE = 'lso_review'
const NOINDEX = 'noindex, nofollow'

// Constant-time string comparison so a valid token cannot be discovered via
// response-timing on a length/prefix match.
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

// Minimal "Access restricted" response — never leaks site content. Always
// carries the noindex header so even the gate page is uncrawlable.
function accessRestricted(): NextResponse {
  const body = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="robots" content="noindex, nofollow">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Access restricted</title>
<style>
  html,body{height:100%;margin:0}
  body{display:flex;align-items:center;justify-content:center;
    font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;
    background:#c4bdb0;color:#1f2a23}
  main{text-align:center;padding:2rem;max-width:30rem}
  .mark{font-weight:800;font-size:2rem;letter-spacing:-.03em;color:#2f5d4a}
  p{color:#3a4640;line-height:1.6}
</style></head>
<body><main>
  <div class="mark">Nash+</div>
  <h1>Access restricted</h1>
  <p>This is a private review link. If you were given an access link, please open it in full — including the access key — to continue.</p>
</main></body></html>`
  const res = new NextResponse(body, {
    status: 401,
    headers: { 'content-type': 'text/html; charset=utf-8' },
  })
  res.headers.set('X-Robots-Tag', NOINDEX)
  return res
}

export function proxy(request: NextRequest) {
  const host = request.headers.get('host') ?? ''

  // ── Review subdomain ONLY: secret-link gate + always-noindex ───────────────
  if (host === LSO_REVIEW_HOST) {
    // Fail-closed: if no token is configured in the environment, nothing on the
    // review host is reachable.
    const token = process.env.LSO_REVIEW_TOKEN ?? ''
    const keyParam = request.nextUrl.searchParams.get('key')
    const cookie = request.cookies.get(LSO_COOKIE)?.value ?? ''

    const keyValid = token !== '' && keyParam !== null && safeEqual(keyParam, token)
    const cookieValid = token !== '' && safeEqual(cookie, token)

    // (a) First visit with ?key=<token>: set an httpOnly cookie, then redirect
    // to the same URL without the param so the secret stays out of the address
    // bar, browser history, and referrer headers.
    if (keyValid) {
      const cleanUrl = new URL(request.url)
      cleanUrl.searchParams.delete('key')
      const res = NextResponse.redirect(cleanUrl)
      res.cookies.set(LSO_COOKIE, token, {
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 30, // 30 days
      })
      res.headers.set('X-Robots-Tag', NOINDEX)
      return res
    }

    // (b) Cookie already present: allow through, still noindex.
    if (cookieValid) {
      const res = NextResponse.next()
      res.headers.set('X-Robots-Tag', NOINDEX)
      return res
    }

    // No valid token/cookie → blocked. Never the site content.
    return accessRestricted()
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
