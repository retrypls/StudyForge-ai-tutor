import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

function isAllowedOrigin(request: NextRequest): boolean {
  const origin = request.headers.get('origin')
  if (!origin) return true

  let originUrl: URL
  try {
    originUrl = new URL(origin)
  } catch {
    return false
  }

  const originHost = originUrl.host.toLowerCase()
  const originHostname = originUrl.hostname.toLowerCase()

  const hostCandidates = [
    request.headers.get('host'),
    request.headers.get('x-forwarded-host'),
  ]
    .flatMap((value) => (value ? value.split(',') : []))
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean)

  for (const host of hostCandidates) {
    if (
      host === originHost ||
      host.replace(/:\d+$/, '') === originHostname
    ) {
      return true
    }
  }

  if (
    originHostname === 'localhost' ||
    originHostname === '127.0.0.1' ||
    originHostname === '[::1]'
  ) {
    return true
  }

  if (
    originHostname.endsWith('.e2b.app') ||
    originHostname.endsWith('.e2b.dev') ||
    originHostname.endsWith('.ideavo.app') ||
    originHostname.endsWith('.ideavo.dev')
  ) {
    return true
  }

  const baseUrl = process.env.BETTER_AUTH_URL
  if (baseUrl) {
    try {
      if (new URL(baseUrl).host.toLowerCase() === originHost) return true
    } catch {
      // Ignore a malformed base URL and fall through to rejecting.
    }
  }

  return false
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (
    pathname.startsWith('/api/') &&
    !pathname.startsWith('/api/auth/') &&
    MUTATING_METHODS.has(request.method) &&
    !isAllowedOrigin(request)
  ) {
    return NextResponse.json({ error: 'Request blocked.' }, { status: 403 })
  }

  // Skip middleware for API routes, static files, and Next.js internals
  if (
    pathname.startsWith('/api/') ||
    pathname.startsWith('/_next/') ||
    pathname.includes('.')
  ) {
    return NextResponse.next()
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/api/:path*',
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
}
