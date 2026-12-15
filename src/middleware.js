import { NextResponse } from 'next/server';
import { apiMiddleware } from '@/middlewares/apiMiddleware';
import { userMiddleware } from '@/middlewares/userMiddleware';

/**
 * Main Central Next.js Middleware Dispatcher
 */
export async function middleware(request) {
  const { pathname } = request.nextUrl;

  // 1. Skip static assets & internal Next.js files
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/images') ||
    pathname.startsWith('/models') ||
    pathname.startsWith('/favicon.ico')
  ) {
    return NextResponse.next();
  }

  // 2. Admin pages: Let App Router layout.js handle client-side authentication guard
  if (pathname.startsWith('/admin')) {
    return NextResponse.next();
  }

  // 3. Dispatch API requests to apiMiddleware
  if (pathname.startsWith('/api/')) {
    return await apiMiddleware(request);
  }

  // 4. Coming Soon gate: controlled via COMING_SOON=true, with optional PREVIEW_SECRET bypass
  const comingSoon = process.env.COMING_SOON === 'true';
  const previewSecret = process.env.PREVIEW_SECRET || '';
  const previewParam = request.nextUrl.searchParams.get('preview');

  if (previewParam === 'exit') {
    const cleanUrl = request.nextUrl.clone();
    cleanUrl.searchParams.delete('preview');
    const res = NextResponse.redirect(cleanUrl);
    res.cookies.delete('iconic_preview');
    return res;
  }

  if (previewSecret && previewParam === previewSecret) {
    const cleanUrl = request.nextUrl.clone();
    cleanUrl.searchParams.delete('preview');
    const res = NextResponse.redirect(cleanUrl);
    res.cookies.set('iconic_preview', previewSecret, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60,
    });
    return res;
  }

  const hasPreviewCookie = previewSecret && request.cookies.get('iconic_preview')?.value === previewSecret;

  if (comingSoon && !hasPreviewCookie) {
    if (pathname !== '/coming-soon') {
      const url = request.nextUrl.clone();
      url.pathname = '/coming-soon';
      url.search = '';
      return NextResponse.redirect(url, 307);
    }
    return NextResponse.next();
  }

  if (!comingSoon && pathname === '/coming-soon') {
    const url = request.nextUrl.clone();
    url.pathname = '/';
    url.search = '';
    return NextResponse.redirect(url, 307);
  }

  // 5. Dispatch Customer / User requests to userMiddleware
  return await userMiddleware(request);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
