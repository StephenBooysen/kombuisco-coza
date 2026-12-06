// The identity providers (K03, R1 to R3): Google for the standard edition, Microsoft Entra ID for the corporate one.
// Both are OpenID Connect, so one check serves both: the ID token's RS256 signature against the provider's published
// keys (JWKS, cached), its issuer, audience and times, then the edition's own rule (Google: a verified email in an
// allowed Workspace domain, the `hd` claim; Entra: the one tenant, `tid`). The code exchange (authorisation code with
// PKCE) is done here when a client sends the code instead of the ID token: the client secret never leaves the server.
import { decode, verifyRs256, checkTimes, TokenError } from './jwt.js';

const JWKS_TTL_MS = 60 * 60 * 1000;
const REFETCH_GAP_MS = 60 * 1000;
const CODE_VERIFIER = /^[A-Za-z0-9._~-]{43,128}$/; // RFC 7636 §4.1

export class SignInRefused extends Error {
  constructor(message, { status = 403, code = 'sign-in-refused' } = {}) {
    super(message);
    this.name = 'SignInRefused';
    this.status = status;
    this.code = code;
  }
}

const GOOGLE = {
  name: 'google',
  label: 'Google',
  issuers: () => ['https://accounts.google.com', 'accounts.google.com'],
  jwksUrl: () => 'https://www.googleapis.com/oauth2/v3/certs',
  tokenUrl: () => 'https://oauth2.googleapis.com/token',
  /** Google: a verified address in one of the allowed Workspace domains (an empty list admits nobody, R1.2). */
  admit(claims, settings) {
    if (claims.email_verified !== true && claims.email_verified !== 'true') throw new SignInRefused('Google did not say this email address is verified.');
    const email = String(claims.email ?? '').toLowerCase();
    if (!email.includes('@')) throw new SignInRefused('Google did not give an email address.');
    const allowed = (settings.allowed_domains ?? []).map((d) => String(d).toLowerCase());
    const hd = String(claims.hd ?? '').toLowerCase();
    if (!allowed.length) throw new SignInRefused(`${email} cannot sign in: no Google Workspace domain is allowed yet. An Admin adds one to settings/auth.yaml (google.allowed_domains).`);
    if (!hd || !allowed.includes(hd)) {
      throw new SignInRefused(`${email} is not in an allowed Google Workspace domain${hd ? ` (${hd} is not one of them)` : ' (it is not a Workspace account)'}. Allowed: ${allowed.join(', ')}.`);
    }
    return { email, name: claims.name ?? email, subject: `google:${claims.sub}`, groups: [], appRoles: [] };
  },
};

const ENTRA = {
  name: 'entra',
  label: 'Microsoft Entra ID',
  issuers: (tenant) => [`https://login.microsoftonline.com/${tenant}/v2.0`],
  jwksUrl: (tenant) => `https://login.microsoftonline.com/${tenant}/discovery/v2.0/keys`,
  tokenUrl: (tenant) => `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`,
  /** Entra: one tenant (R2.1). Groups and app roles come along for access.yaml to map (R2.2). */
  admit(claims, settings, { tenant }) {
    if (claims.tid !== tenant) throw new SignInRefused('This account belongs to another Microsoft Entra tenant.');
    const email = String(claims.email ?? claims.preferred_username ?? '').toLowerCase();
    if (!email.includes('@')) throw new SignInRefused('Microsoft Entra ID did not give an email address.');
    return {
      email,
      name: claims.name ?? email,
      subject: `entra:${claims.oid ?? claims.sub}`,
      groups: Array.isArray(claims.groups) ? claims.groups.map(String) : [],
      appRoles: Array.isArray(claims.roles) ? claims.roles.map(String) : [],
    };
  },
};

export const PROVIDERS = Object.freeze({ google: GOOGLE, entra: ENTRA });

/**
 * @param {object} o
 * @param {Function} o.fetch        the network (tests pass a fake: these are the provider's real endpoints)
 * @param {(name: string) => string|undefined} o.secret   a secret's value by name (K03-10)
 * @param {() => number} o.now      real time in ms
 */
export function createProviders({ fetch: fetchFn = globalThis.fetch, secret, now = () => Date.now() }) {
  const jwks = new Map(); // url -> { keys, at, fetching }

  async function keysOf(url, { refresh = false } = {}) {
    const cached = jwks.get(url);
    if (cached && !refresh && now() - cached.at < JWKS_TTL_MS) return cached.keys;
    if (cached && refresh && now() - cached.at < REFETCH_GAP_MS) return cached.keys;
    let res;
    try {
      res = await fetchFn(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(10_000) });
    } catch (err) {
      throw new SignInRefused(`The identity provider's keys could not be fetched (${err.name}). Try again.`, { status: 503, code: 'provider-unavailable' });
    }
    if (!res.ok) throw new SignInRefused(`The identity provider's keys could not be fetched (HTTP ${res.status}). Try again.`, { status: 503, code: 'provider-unavailable' });
    const body = await res.json().catch(() => ({}));
    const keys = Array.isArray(body.keys) ? body.keys : [];
    jwks.set(url, { keys, at: now() });
    return keys;
  }

  async function keyFor(url, kid) {
    let key = (await keysOf(url)).find((k) => k.kid === kid);
    if (!key) key = (await keysOf(url, { refresh: true })).find((k) => k.kid === kid);
    if (!key) throw new TokenError('the token was not signed by one of the provider\'s keys');
    return key;
  }

  /** What a provider needs from auth.yaml and the environment: refused when it is not set up. */
  function setupOf(name, auth) {
    const provider = PROVIDERS[name];
    if (!provider) throw new SignInRefused(`There is no sign-in provider "${String(name).slice(0, 20)}": use google, entra or local.`, { status: 422, code: 'invalid' });
    if (name !== auth.provider) throw new SignInRefused(`This factory signs people in with ${PROVIDERS[auth.provider]?.label ?? auth.provider}, not ${provider.label} (settings/auth.yaml).`);
    const settings = auth[name] ?? {};
    const clientId = secret(settings.client_id_ref);
    if (!clientId) throw new SignInRefused(`${provider.label} sign-in is not set up: ${settings.client_id_ref ?? 'the client id'} is not in the environment.`, { status: 503, code: 'provider-unavailable' });
    const tenant = name === 'entra' ? secret(settings.tenant_id_ref) : null;
    if (name === 'entra' && !tenant) throw new SignInRefused(`Microsoft Entra ID sign-in is not set up: ${settings.tenant_id_ref ?? 'the tenant id'} is not in the environment.`, { status: 503, code: 'provider-unavailable' });
    return { provider, settings, clientId, tenant };
  }

  /** R3.1: the ID token's signature, issuer, audience, times and the edition's rule. Returns who it is. */
  async function verifyIdToken(name, idToken, auth) {
    const { provider, settings, clientId, tenant } = setupOf(name, auth);
    try {
      const { header } = decode(idToken);
      if (header.alg !== 'RS256') throw new TokenError(`an ID token must be RS256, not ${String(header.alg).slice(0, 10)}`);
      const claims = verifyRs256(idToken, await keyFor(provider.jwksUrl(tenant), header.kid));
      if (!provider.issuers(tenant).includes(claims.iss)) throw new TokenError('the token was issued by someone else');
      const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
      if (!audiences.includes(clientId)) throw new TokenError('the token is for another application');
      if (Array.isArray(claims.aud) && claims.aud.length > 1 && claims.azp !== clientId) throw new TokenError('the token is for another application');
      checkTimes(claims, now(), { skewSeconds: 60 });
      return { provider: name, ...provider.admit(claims, settings, { tenant }) };
    } catch (err) {
      if (err instanceof TokenError) throw new SignInRefused(`The ${provider.label} sign-in was not accepted: ${err.message}.`, { status: 401, code: 'sign-in-refused' });
      throw err;
    }
  }

  /** The authorisation code with PKCE (R1.1): the code, its verifier and the redirect URI, exchanged for an ID token. */
  async function exchangeCode(name, { code, code_verifier: verifier, redirect_uri: redirectUri }, auth) {
    const { provider, settings, clientId, tenant } = setupOf(name, auth);
    if (typeof code !== 'string' || !code || code.length > 4096) throw new SignInRefused('code is required: the authorisation code the provider sent back.', { status: 422, code: 'invalid' });
    if (typeof verifier !== 'string' || !CODE_VERIFIER.test(verifier)) {
      throw new SignInRefused('code_verifier is required (PKCE, RFC 7636): 43 to 128 letters, digits and -._~. A code without its verifier is refused.', { status: 422, code: 'invalid' });
    }
    if (typeof redirectUri !== 'string' || !/^(https:\/\/|http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/|[a-z][a-z0-9+.-]*:\/)/i.test(redirectUri)) {
      throw new SignInRefused('redirect_uri is required: the one the code was asked for with.', { status: 422, code: 'invalid' });
    }
    const allowed = settings.redirect_uris ?? [];
    if (allowed.length && !allowed.includes(redirectUri)) throw new SignInRefused('That redirect_uri is not one settings/auth.yaml allows.', { status: 422, code: 'invalid' });
    const form = new URLSearchParams({ grant_type: 'authorization_code', code, code_verifier: verifier, redirect_uri: redirectUri, client_id: clientId });
    const clientSecret = secret(settings.client_secret_ref);
    if (clientSecret) form.set('client_secret', clientSecret);
    let res;
    try {
      res = await fetchFn(provider.tokenUrl(tenant), { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' }, body: form.toString(), signal: AbortSignal.timeout(10_000) });
    } catch (err) {
      throw new SignInRefused(`${provider.label} could not be reached to finish the sign-in (${err.name}). Try again.`, { status: 503, code: 'provider-unavailable' });
    }
    const body = await res.json().catch(() => ({}));
    if (!res.ok || typeof body.id_token !== 'string') {
      // The provider's error code only: its description can echo what was sent.
      const reason = typeof body.error === 'string' ? body.error.replace(/[^a-z_]/gi, '').slice(0, 40) : `HTTP ${res.status}`;
      throw new SignInRefused(`${provider.label} did not accept the code (${reason}). Start the sign-in again.`, { status: 401 });
    }
    return verifyIdToken(name, body.id_token, auth);
  }

  return { verifyIdToken, exchangeCode, keysOf };
}
