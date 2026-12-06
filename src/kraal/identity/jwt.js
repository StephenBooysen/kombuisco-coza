// JSON Web Tokens with node:crypto only (K03): HS256 for the factory's own tokens, RS256 for the identity providers'
// ID tokens (Google, Entra), whose keys come as JWKs. Nothing else is accepted: no "none", no HS256 with a public
// key, no other algorithm, so a token cannot choose how it is checked.
import crypto from 'node:crypto';

export const b64url = (input) => Buffer.from(input).toString('base64url');
const fromB64url = (text) => Buffer.from(String(text), 'base64url');

export class TokenError extends Error {
  constructor(message, reason = 'invalid') {
    super(message);
    this.name = 'TokenError';
    this.reason = reason;
  }
}

/** The three parts, with the header and claims parsed. Throws TokenError on anything that is not a JWS. */
export function decode(token) {
  const parts = String(token ?? '').split('.');
  if (parts.length !== 3 || parts.some((p) => !/^[A-Za-z0-9_-]*$/.test(p)) || !parts[0] || !parts[1]) {
    throw new TokenError('not a signed token');
  }
  let header;
  let claims;
  try {
    header = JSON.parse(fromB64url(parts[0]).toString('utf8'));
    claims = JSON.parse(fromB64url(parts[1]).toString('utf8'));
  } catch {
    throw new TokenError('the token is not readable');
  }
  if (!header || typeof header !== 'object' || !claims || typeof claims !== 'object' || Array.isArray(claims)) {
    throw new TokenError('the token is not readable');
  }
  return { header, claims, signingInput: `${parts[0]}.${parts[1]}`, signature: fromB64url(parts[2]) };
}

export function signHs256(claims, secret, header = {}) {
  const input = `${b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT', ...header }))}.${b64url(JSON.stringify(claims))}`;
  return `${input}.${crypto.createHmac('sha256', secret).update(input).digest('base64url')}`;
}

/** The claims of a factory token signed with `secret`; checks the algorithm and the signature only. */
export function verifyHs256(token, secret) {
  const { header, claims, signingInput, signature } = decode(token);
  if (header.alg !== 'HS256') throw new TokenError(`a factory token is HS256, not ${String(header.alg).slice(0, 10)}`);
  const expected = crypto.createHmac('sha256', secret).update(signingInput).digest();
  if (signature.length !== expected.length || !crypto.timingSafeEqual(signature, expected)) throw new TokenError('the signature does not match');
  return claims;
}

/** The claims of an ID token signed by `jwk` (an RSA public key as a JWK); checks the algorithm and the signature only. */
export function verifyRs256(token, jwk) {
  const { header, claims, signingInput, signature } = decode(token);
  if (header.alg !== 'RS256') throw new TokenError(`an ID token must be RS256, not ${String(header.alg).slice(0, 10)}`);
  if (!jwk || jwk.kty !== 'RSA') throw new TokenError('no RSA key for this token');
  let key;
  try {
    key = crypto.createPublicKey({ key: jwk, format: 'jwk' });
  } catch {
    throw new TokenError('the provider\'s key is not usable');
  }
  if (!crypto.verify('RSA-SHA256', Buffer.from(signingInput), key, signature)) throw new TokenError('the signature does not match');
  return claims;
}

/**
 * The time claims: `exp` must be in the future and `iat`/`nbf` not in it, each with `skewSeconds` of leeway.
 * `nowMs` is real time, not business time: a token's life is a security limit, not a target.
 */
export function checkTimes(claims, nowMs, { skewSeconds = 60, maxAgeSeconds = null } = {}) {
  const now = Math.floor(nowMs / 1000);
  if (typeof claims.exp !== 'number') throw new TokenError('the token has no expiry');
  if (claims.exp + skewSeconds <= now) throw new TokenError('the token has expired', 'expired');
  if (typeof claims.nbf === 'number' && claims.nbf - skewSeconds > now) throw new TokenError('the token is not valid yet');
  if (typeof claims.iat === 'number' && claims.iat - skewSeconds > now) throw new TokenError('the token was issued in the future');
  if (maxAgeSeconds != null && typeof claims.iat === 'number' && now - claims.iat > maxAgeSeconds + skewSeconds) {
    throw new TokenError('the token is too old', 'expired');
  }
}
