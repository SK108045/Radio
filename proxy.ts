import { NextResponse, type NextRequest } from 'next/server'

const SUSPENSION_PAGE = '/account-suspended'
const STATIC_ASSET = /\.(?:avif|bmp|css|eot|gif|ico|jpe?g|js|json|map|mp3|mp4|ogg|pdf|png|svg|ttf|txt|webm|webmanifest|webp|woff2?)$/i

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const normalizedPath = pathname.replace(/\/+$/, '') || '/'

  // Keep the suspension page, framework files and static assets available.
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
