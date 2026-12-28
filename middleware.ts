import { NextRequest, NextResponse } from 'next/server';
import { isAuthenticated } from '@/lib/auth';

// 보조 방어선. 데이터를 다루는 라우트는 핸들러 안에서도 isAuthenticated를 확인한다.
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === '/api/login') return NextResponse.next();

  const authenticated = await isAuthenticated(req);

  if (pathname === '/login') {
    return authenticated ? NextResponse.redirect(new URL('/', req.url)) : NextResponse.next();
  }
  if (authenticated) return NextResponse.next();
  if (pathname.startsWith('/api/')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return NextResponse.redirect(new URL('/login', req.url));
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
