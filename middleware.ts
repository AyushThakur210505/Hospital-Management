import { auth } from '@/lib/auth';
import { NextResponse } from 'next/server';

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const user = req.auth?.user as any;
  const role = user?.role;

  // Public routes
  const publicRoutes = ['/', '/login', '/signup', '/api/auth', '/api/hospitals'];
  const isPublic = publicRoutes.some((r) => pathname.startsWith(r));
  if (isPublic) return NextResponse.next();

  // Not authenticated
  if (!req.auth) {
    return NextResponse.redirect(new URL('/login', req.url));
  }

  // Role-based route protection
  if (pathname.startsWith('/patient') && role !== 'PATIENT') {
    return NextResponse.redirect(new URL('/login', req.url));
  }
  if (pathname.startsWith('/admin') && role !== 'HOSPITAL_ADMIN') {
    if (role === 'PATIENT') return NextResponse.redirect(new URL('/patient/dashboard', req.url));
    return NextResponse.redirect(new URL('/login', req.url));
  }
  if (pathname.startsWith('/superadmin') && role !== 'SUPER_ADMIN') {
    if (role === 'PATIENT') return NextResponse.redirect(new URL('/patient/dashboard', req.url));
    if (role === 'HOSPITAL_ADMIN') return NextResponse.redirect(new URL('/admin/dashboard', req.url));
    return NextResponse.redirect(new URL('/login', req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|images).*)'],
};
