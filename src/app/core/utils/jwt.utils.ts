export interface JwtPayload {
  exp?: number;
  token_use?: string;
  role?: string | string[];
  ['http://schemas.microsoft.com/ws/2008/06/identity/claims/role']?: string | string[];
}

const ROLE_CLAIM =
  'http://schemas.microsoft.com/ws/2008/06/identity/claims/role' as const;

export function decodeJwtPayload(token: string): JwtPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }

  try {
    const json = base64UrlDecodeToString(parts[1]);
    return JSON.parse(json) as JwtPayload;
  } catch {
    return null;
  }
}

export function isJwtExpired(token: string, nowMs: number = Date.now()): boolean {
  const payload = decodeJwtPayload(token);
  if (!payload) {
    return true;
  }
  if (payload.exp === undefined) {
    return false;
  }
  return payload.exp * 1000 <= nowMs;
}

export function getTokenPurpose(token: string): 'access' | 'quiz' | null {
  const payload = decodeJwtPayload(token);
  if (!payload || isJwtExpired(token)) {
    return null;
  }
  if (payload.token_use === 'quiz') {
    return 'quiz';
  }
  return 'access';
}

export function getTokenRole(token: string): 'Mentor' | 'Mentee' | null {
  const payload = decodeJwtPayload(token);
  if (!payload || isJwtExpired(token)) {
    return null;
  }

  const raw = payload[ROLE_CLAIM] ?? payload.role;
  const role = Array.isArray(raw) ? raw[0] : raw;
  if (role === 'Mentor' || role === 'Mentee') {
    return role;
  }
  return null;
}

function base64UrlDecodeToString(base64Url: string): string {
  let base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const padding = base64.length % 4;
  if (padding === 2) {
    base64 += '==';
  } else if (padding === 3) {
    base64 += '=';
  } else if (padding === 1) {
    throw new Error('Invalid base64url length');
  }

  return atob(base64);
}

export function createJwtWithExpiry(
  expSeconds: number,
  tokenUse: 'access' | 'quiz' = 'access',
  role?: 'Mentor' | 'Mentee'
): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body: Record<string, unknown> = { exp: expSeconds, token_use: tokenUse };
  if (role) {
    body[ROLE_CLAIM] = role;
  }
  const payload = btoa(JSON.stringify(body));
  return `${header}.${payload}.test-signature`;
}
