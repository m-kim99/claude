import { createHash, timingSafeEqual } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE, SESSION_MAX_AGE_SEC, createSessionToken, getAuthConfig } from '@/lib/auth';

const FAILURE_DELAY_MS = 500;

function sha256(value: string) {
  return createHash('sha256').update(value).digest();
}

export async function POST(req: NextRequest) {
  const config = getAuthConfig();
  if (!config) {
    console.error('[login] APP_PASSWORD(12자 이상) 또는 SESSION_SECRET(32자 이상) 설정이 필요합니다.');
    return NextResponse.json({ error: 'Server auth is not configured' }, { status: 500 });
  }

  const body = await req.json().catch(() => null);
  const password: unknown = body?.password;
  if (typeof password !== 'string' || password === '') {
    return NextResponse.json({ error: 'Password required' }, { status: 400 });
  }

  if (!timingSafeEqual(sha256(password), sha256(config.password))) {
    await new Promise((resolve) => setTimeout(resolve, FAILURE_DELAY_MS));
    return NextResponse.json({ error: 'Invalid password' }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, await createSessionToken(config.secret), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE_SEC,
  });
  return res;
}
