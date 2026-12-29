import {
  createJwtWithExpiry,
  decodeJwtPayload,
  getTokenPurpose,
  getTokenRole,
  isJwtExpired
} from './jwt.utils';

function base64UrlEncode(value: string): string {
  return btoa(value).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function createBackendShapedJwt(expSeconds: number): string {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64UrlEncode(
    JSON.stringify({
      nameid: '1',
      email: 'test@example.com',
      name: 'Test User',
      exp: expSeconds
    })
  );
  return `${header}.${payload}.test-signature`;
}

describe('jwt.utils', () => {
  it('decodes a JWT payload', () => {
    const token = createJwtWithExpiry(4_102_444_800);
    expect(decodeJwtPayload(token)?.exp).toBe(4_102_444_800);
  });

  it('treats malformed tokens as expired', () => {
    expect(isJwtExpired('not-a-jwt')).toBeTrue();
  });

  it('detects expired tokens from exp claim', () => {
    const expiredToken = createJwtWithExpiry(Math.floor(Date.now() / 1000) - 60);
    expect(isJwtExpired(expiredToken)).toBeTrue();
  });

  it('accepts tokens with a future exp claim', () => {
    const validToken = createJwtWithExpiry(Math.floor(Date.now() / 1000) + 3600);
    expect(isJwtExpired(validToken)).toBeFalse();
  });

  it('decodes unpadded backend-shaped JWT payload (nameid, email, name, exp)', () => {
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const token = createBackendShapedJwt(exp);

    const payload = decodeJwtPayload(token);

    expect(payload).not.toBeNull();
    expect(payload?.exp).toBe(exp);
    expect(isJwtExpired(token)).toBeFalse();
  });

  it('reads Mentor/Mentee role from the JWT role claim', () => {
    const token = createJwtWithExpiry(Math.floor(Date.now() / 1000) + 3600, 'access', 'Mentee');
    expect(getTokenRole(token)).toBe('Mentee');
  });

  it('returns quiz purpose for token_use quiz', () => {
    const token = createJwtWithExpiry(Math.floor(Date.now() / 1000) + 3600, 'quiz', 'Mentor');
    expect(getTokenPurpose(token)).toBe('quiz');
  });

  it('defaults missing token_use to access when token is valid', () => {
    const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payload = base64UrlEncode(
      JSON.stringify({
        exp: Math.floor(Date.now() / 1000) + 3600
      })
    );
    const token = `${header}.${payload}.sig`;
    expect(getTokenPurpose(token)).toBe('access');
  });

  it('returns null purpose for expired tokens', () => {
    const token = createJwtWithExpiry(Math.floor(Date.now() / 1000) - 60, 'quiz', 'Mentor');
    expect(getTokenPurpose(token)).toBeNull();
  });
});
