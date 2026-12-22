import { NextResponse, type NextRequest } from 'next/server'

const SUSPENSION_PAGE = '/account-suspended'
const STATIC_ASSET = /\.(?:avif|bmp|css|eot|gif|ico|jpe?g|js|json|map|mp3|mp4|ogg|pdf|png|svg|ttf|txt|webm|webmanifest|webp|woff2?)$/i

const ANALYTICS_PREFIX = '/Analytics/web/'
const PUBLIC_ANALYTICS_PATHS = new Set([
  '/Analytics/web/access.html',
  '/Analytics/web/Access management.html',
  '/Analytics/web/send-invite',
  '/Analytics/web/verify-invite',
  '/Analytics/web/session-status',
  '/Analytics/web/manage-access',
  '/Analytics/web/portal-session.js',
  '/Analytics/web/ga-extra.css',
])

function clearAnalyticsCookies(response: NextResponse) {
  response.cookies.set('rieng_analytics_email', '', { path: '/Analytics/web', maxAge: 0 })
  response.cookies.set('rieng_analytics_token', '', { path: '/Analytics/web', maxAge: 0 })
  return response
}

function analyticsDenied(request: NextRequest, status = 401) {
  const destination = request.headers.get('sec-fetch-dest')
  if (!destination || destination === 'document') {
    const url = new URL('/Analytics/web/access.html', request.url)
    url.searchParams.set('error', status === 403 ? 'revoked' : 'session-required')
    return clearAnalyticsCookies(NextResponse.redirect(url))
  }

  return clearAnalyticsCookies(
    new NextResponse(status === 403 ? 'Analytics access revoked.' : 'Analytics session required.', {
      status,
      headers: { 'Cache-Control': 'no-store' },
    }),
  )
}

async function protectAnalytics(request: NextRequest) {
  let decodedPath = request.nextUrl.pathname
  try {
    decodedPath = decodeURIComponent(decodedPath)
  } catch {}

  if (PUBLIC_ANALYTICS_PATHS.has(decodedPath)) return NextResponse.next()

  const email = request.cookies.get('rieng_analytics_email')?.value?.trim().toLowerCase()
  const token = request.cookies.get('rieng_analytics_token')?.value

  if (!email || !token) return analyticsDenied(request, 401)

  try {
    const upstream = await fetch('https://g-analytics-invite.johnwakaba146.workers.dev/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-analytics-site': 'rieng',
      },
      body: JSON.stringify({ email, token }),
      cache: 'no-store',
    })

    if (upstream.ok) return NextResponse.next()
    return analyticsDenied(request, upstream.status === 403 ? 403 : 401)
  } catch {
    return new NextResponse('Analytics access verification is temporarily unavailable.', {
      status: 503,
      headers: { 'Cache-Control': 'no-store' },
    })
  }
}

function protectSales(request: NextRequest) {
  const path = request.nextUrl.pathname
  if (
    path === '/sales/login' ||
    path === '/sales/artist-manager' ||
    path.startsWith('/sales/sign-up/')
  ) {
    return NextResponse.next()
  }

  if (!request.cookies.get('sales_session')) {
    return NextResponse.redirect(new URL('/sales/login', request.url))
  }

  // Each protected sales page/action performs its own database-backed auth check.
  return NextResponse.next()
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Keep the protected analytics portal and sales portal reachable while the
  // public RIENG site is on its TrueHost suspension notice.
  if (pathname.startsWith(ANALYTICS_PREFIX)) return protectAnalytics(request)
  if (pathname === '/sales' || pathname.startsWith('/sales/')) return protectSales(request)

  // Keep the suspension page, framework files and static assets available.
  const normalizedPath = pathname.replace(/\/+$/, '') || '/'
  if (
    normalizedPath === SUSPENSION_PAGE ||
    pathname.startsWith('/_next/') ||
    pathname === '/favicon.ico' ||
    STATIC_ASSET.test(pathname)
  ) {
    return NextResponse.next()
  }

  const destination = request.nextUrl.clone()
  destination.pathname = SUSPENSION_PAGE
  destination.search = ''
  return NextResponse.redirect(destination)
}

export const config = {
  // Keep .html pages in scope; exclude only Next's generated static/image assets.
  matcher: ['/((?!_next/static|_next/image).*)'],
}
