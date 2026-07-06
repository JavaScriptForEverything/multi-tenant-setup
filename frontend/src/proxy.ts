import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtDecode } from 'jwt-decode';

const protectedPaths = [
  '/profile', '/checkout', '/orders', '/wishlist', '/coupon', '/dashboard'
];

const alwaysPublicPatterns = [
  /^\/product\/.*/, /^\/category\/.*/, /^\/brand\/.*/,
  /^\/api\/.*/, /^\/_next\/.*/
];

// The modern export naming convention handles routing lifecycles seamlessly
export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();
  const { pathname } = url;
  const hostname = request.headers.get('host') || '';

  // 1. Instant structural bypass for static files and standard API points
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||       
    pathname.startsWith('/static') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  if (alwaysPublicPatterns.some(pattern => pattern.test(pathname))) {
    return NextResponse.next();
  }

  // // 2. Resolve Multi-Tenant Context
  // const mainDomains = ['nmart.com', 'localhost:3000'];
  // const isMainDomain = mainDomains.some(domain => hostname === domain);
  // const tenant = isMainDomain ? null : hostname.split('.')[0];

	// 2. Resolve Multi-Tenant Context (Dynamic approach for Next.js)
  const baseDomain = process.env.NEXT_PUBLIC_BASE_URL ? new URL(process.env.NEXT_PUBLIC_BASE_URL).host : 'nmart.com'; 	// Fallback just in case
  const isMainDomain = hostname === baseDomain || hostname.startsWith('www.' + baseDomain);
  let tenant: string | null = null;

  if(!isMainDomain) {
    const parts = hostname.split('.');

    if (parts[0] !== 'www') {
      tenant = parts[0];
    }
  }


  // 3. Extract & Cleanse Admin Tokens from Storefront Requests
  let accessToken = request.cookies.get('accessToken')?.value;
  let hasValidToken = false;

  if (accessToken) {
    try {
      const decoded = jwtDecode<{ userType: string }>(accessToken);

      // If userType is 'User', it means an Admin/Staff member is viewing the client storefront.
      // We block this token here so the client storefront behaves like a clean guest session.
      if (decoded.userType === 'User') {
        accessToken = undefined;
        hasValidToken = false;
      } else {
        hasValidToken = true;
      }
    } catch (e) {
      hasValidToken = false;
    }
  }

  // 4. Client Path Access Protections
  const isProtectedPath = protectedPaths.some(path => 
    pathname === path || pathname.startsWith(`${path}/`)
  );

  if (isProtectedPath && !hasValidToken) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  const isAuthPage = pathname === '/login' || pathname === '/register';
  if (isAuthPage && hasValidToken) {
    const redirectUrl = request.nextUrl.searchParams.get('redirect') || '/';
    return NextResponse.redirect(new URL(redirectUrl, request.url));
  }

  // 5. Setup Request Headers
  const requestHeaders = new Headers(request.headers);
  if (hasValidToken && accessToken) {
    requestHeaders.set('authorization', `Bearer ${accessToken}`);
  }
  
  if (tenant) {
    requestHeaders.set('x-tenant-slug', tenant);
  }

  // 6. Execute Dynamic Subdomain Directory Rewriting
  if (tenant) {
    url.pathname = `/${tenant}${pathname}`;
    const response = NextResponse.rewrite(url, {
      request: { headers: requestHeaders }
    });

    // Strip client-side state access if token is an admin account type
    if (!accessToken && request.cookies.has('accessToken')) {
      response.cookies.delete('accessToken');
    }
    return response;
  }

  return NextResponse.next({
    request: { headers: requestHeaders },
  });
}

// Keep the standard configuration block down below
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)',
  ],
};
