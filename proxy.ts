import { NextResponse, type NextRequest } from 'next/server'

const PAYMENT_PAGE = '/domain-payment'
const STATIC_ASSET = /\.(?:avif|bmp|css|eot|gif|ico|jpe?g|js|json|map|mp3|mp4|ogg|pdf|png|svg|ttf|txt|webm|webmanifest|webp|woff2?)$/i

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const normalizedPath = pathname.replace(/\/+$/, '') || '/'

  // Keep checkout APIs and framework/static assets working.
  if (
    normalizedPath === PAYMENT_PAGE ||
    normalizedPath === '/api/domain-payment' ||
    pathname.startsWith('/_next/') ||
    pathname === '/favicon.ico' ||
    STATIC_ASSET.test(pathname)
  ) {
    return NextResponse.next()
  }

  const destination = request.nextUrl.clone()
  destination.pathname = PAYMENT_PAGE
  destination.search = ''
  return NextResponse.redirect(destination)
}

export const config = {
  // Keep .html pages in scope; exclude only Next's generated static/image assets.
  matcher: ['/((?!_next/static|_next/image).*)'],
}
