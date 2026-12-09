import { NextResponse, type NextRequest } from 'next/server'

const PAYMENT_PAGE = '/domain-payment'

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const normalizedPath = pathname.replace(/\/+$/, '') || '/'

  // Keep the TrueHost checkout and its Swifta status/initiation API available.
  if (
    normalizedPath === PAYMENT_PAGE ||
    normalizedPath === '/api/domain-payment' ||
    pathname.startsWith('/_next/')
  ) {
    return NextResponse.next()
  }

  const destination = request.nextUrl.clone()
  destination.pathname = PAYMENT_PAGE
  destination.search = ''
  return NextResponse.redirect(destination)
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)'],
}
