import type { NextRequest } from 'next/server';

// middleware(Edge)와 라우트 핸들러(Node) 양쪽에서 쓰므로 Web Crypto만 사용

export const SESSION_COOKIE = 'chat_session';
export const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 30;

const MIN_PASSWORD_LENGTH = 12;
const MIN_SECRET_LENGTH = 32;

// 환경변수가 없거나 너무 짧으면 null → 호출부는 항상 인증 실패로 처리 (열어 두지 않음)
export function getAuthConfig(): { password: string; secret: string } | null {
  const password = process.env.APP_PASSWORD ?? '';
  const secret = process.env.SESSION_SECRET ?? '';
  if (password.length < MIN_PASSWORD_LENGTH || secret.length < MIN_SECRET_LENGTH) return null;
  return { password, secret };
}

const encoder = new TextEncoder();

function importKey(secret: string) {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

function toHex(buffer: ArrayBuffer) {
  return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex: string) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

// 토큰 형식: `${만료시각 ms}.${HMAC-SHA256 hex}`
export async function createSessionToken(secret: string) {
  const exp = String(Date.now() + SESSION_MAX_AGE_SEC * 1000);
  const signature = await crypto.subtle.sign('HMAC', await importKey(secret), encoder.encode(exp));
  return `${exp}.${toHex(signature)}`;
}

export async function verifySessionToken(token: string | undefined, secret: string) {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [exp, signature] = parts;
  if (!/^\d+$/.test(exp) || Number(exp) <= Date.now()) return false;
  if (!/^[0-9a-f]{64}$/.test(signature)) return false;
  return crypto.subtle.verify('HMAC', await importKey(secret), fromHex(signature), encoder.encode(exp));
}

export async function isAuthenticated(req: NextRequest) {
  const config = getAuthConfig();
  if (!config) return false;
  return verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value, config.secret);
}
