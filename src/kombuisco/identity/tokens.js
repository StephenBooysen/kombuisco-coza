// The factory's own tokens (K03, R3.2). An access token is a short-lived HS256 JWT that carries who is calling and
// their roles (people and teammates) or scopes (services), so no call asks the identity provider again. A refresh
// token is 32 random bytes, kept only as a SHA-256 hash in the store's hidden folder (`.kombuisco/sessions/<sid>.yaml`);
// each use gives a new one, and using an old one again ends the whole session (a stolen token is noticed).
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import yaml from 'js-yaml';
import { signHs256, verifyHs256, checkTimes, TokenError } from './jwt.js';
import { resolve, STATE_DIR } from '../store/paths.js';
import { atomicWrite } from '../store/store.js';

export const ISSUER = 'kombuisco';
// A session id names a file, so it is hex: base64url could start with - or _, which the store refuses.
const SID = /^[a-f0-9]{36}$/;
const sha256 = (text) => crypto.createHash('sha256').update(text).digest('hex');
const random = (bytes = 32) => crypto.randomBytes(bytes).toString('base64url');

/**
 * @param {object} o
 * @param {string} o.root                 the factory folder (sessions live in its hidden folder)
 * @param {{ withLock: Function }} o.locks
 * @param {string} o.secret               the signing key (KOMBUISCO_TOKEN_SECRET, at least 32 characters)
 * @param {() => number} o.now            real time in ms
 * @param {() => { minutes: number, refreshDays: number }} o.lifetimes  from settings/auth.yaml, read on each issue
 */
export function createTokens({ root, locks, secret, now = () => Date.now(), lifetimes }) {
  if (typeof secret !== 'string' || secret.length < 32) throw new Error('The factory token key must be at least 32 characters.');
  const sessionPath = (sid) => `${STATE_DIR}/sessions/${sid}.yaml`;

  /** An access token for `subject`: { id, kind, name, roles?, scopes?, sid? }. */
  function issueAccess(subject) {
    const iat = Math.floor(now() / 1000);
    const { minutes } = lifetimes();
    const claims = {
      iss: ISSUER, sub: subject.id, kind: subject.kind, name: subject.name ?? subject.id,
      ...(subject.kind === 'service' ? { scopes: subject.scopes ?? [] } : { roles: subject.roles ?? [] }),
      ...(subject.sid ? { sid: subject.sid } : {}),
      iat, exp: iat + minutes * 60, jti: random(12),
    };
    return { token: signHs256(claims, secret), claims, expiresIn: minutes * 60 };
  }

  /** The claims of a token this factory issued and that is still live; TokenError otherwise. */
  function verifyAccess(token) {
    const claims = verifyHs256(token, secret);
    if (claims.iss !== ISSUER) throw new TokenError('the token was not issued by this factory');
    checkTimes(claims, now(), { skewSeconds: 5 });
    if (typeof claims.sub !== 'string' || !['person', 'teammate', 'service'].includes(claims.kind)) throw new TokenError('the token does not say who it is for');
    return claims;
  }

  async function readSession(sid) {
    try {
      return yaml.load(await fs.readFile(resolve(root, sessionPath(sid), { internal: true }), 'utf8'), { schema: yaml.CORE_SCHEMA });
    } catch (err) {
      if (err.code === 'ENOENT') return null;
      throw err;
    }
  }
  const writeSession = (sid, data) => atomicWrite(resolve(root, sessionPath(sid), { internal: true }), yaml.dump(data, { lineWidth: 120 }));

  /** A new session for a signed-in person: the refresh token (shown once) and its session id. */
  async function startSession(person) {
    const sid = crypto.randomBytes(18).toString('hex');
    const refresh = random(32);
    const at = now();
    await locks.withLock(sessionPath(sid), () => writeSession(sid, {
      sid, person: person.id, kind: person.kind ?? 'person', provider: person.provider ?? null, email: person.email ?? null, name: person.name ?? null,
      // Entra's groups and app roles as the ID token gave them: a refresh maps them through access.yaml again.
      groups: person.groups ?? [], app_roles: person.appRoles ?? [],
      hash: sha256(refresh), used: [], started_at: new Date(at).toISOString(),
      expires_at: new Date(at + lifetimes().refreshDays * 86_400_000).toISOString(), ended_at: null,
    }));
    return { sid, refreshToken: `${sid}.${refresh}` };
  }

  /**
   * The session behind a refresh token, with a new refresh token in place of the one used. A token used before ends
   * the session (`reused`); an unknown, ended or expired one is refused. Returns { session, refreshToken }.
   */
  async function rotate(refreshToken) {
    const [sid, value] = String(refreshToken ?? '').split('.');
    if (!SID.test(sid ?? '') || !value || value.length > 100) throw new TokenError('not a refresh token');
    return locks.withLock(sessionPath(sid), async () => {
      const session = await readSession(sid);
      if (!session) throw new TokenError('the session is not known');
      if (session.ended_at) throw new TokenError('the session has ended', 'ended');
      if (Date.parse(session.expires_at) <= now()) throw new TokenError('the session has expired', 'expired');
      const hash = sha256(value);
      if (hash !== session.hash) {
        if ((session.used ?? []).includes(hash)) {
          await writeSession(sid, { ...session, ended_at: new Date(now()).toISOString(), ended_why: 'a refresh token was used twice' });
          throw new TokenError('this refresh token was used before, so the session has ended', 'reused');
        }
        throw new TokenError('not this session\'s refresh token');
      }
      const next = random(32);
      const updated = { ...session, hash: sha256(next), used: [...(session.used ?? []), hash].slice(-50), refreshed_at: new Date(now()).toISOString() };
      await writeSession(sid, updated);
      return { session: updated, refreshToken: `${sid}.${next}` };
    });
  }

  /** Ends the session behind a refresh token (signing out). True when there was one to end. */
  async function endSession(refreshToken) {
    const [sid, value] = String(refreshToken ?? '').split('.');
    if (!SID.test(sid ?? '') || !value) return false;
    return locks.withLock(sessionPath(sid), async () => {
      const session = await readSession(sid);
      if (!session || session.ended_at || sha256(value) !== session.hash) return false;
      await writeSession(sid, { ...session, ended_at: new Date(now()).toISOString(), ended_why: 'signed out' });
      return true;
    });
  }

  /** Whether a session an access token names is still open (a signed-out session's tokens stop at once). */
  async function sessionOpen(sid) {
    if (!SID.test(String(sid ?? ''))) return false;
    const session = await readSession(sid);
    return Boolean(session && !session.ended_at && Date.parse(session.expires_at) > now());
  }

  return { issueAccess, verifyAccess, startSession, rotate, endSession, sessionOpen };
}

/** A key for development and tests when KOMBUISCO_TOKEN_SECRET is not set: tokens then last until the process stops. */
export const ephemeralSecret = () => random(48);
