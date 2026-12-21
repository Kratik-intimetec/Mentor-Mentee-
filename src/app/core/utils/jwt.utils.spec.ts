import { createJwtWithExpiry, decodeJwtPayload, isJwtExpired } from './jwt.utils';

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
});